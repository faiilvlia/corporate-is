from django.db.models import Avg, Count, Q
from rest_framework import filters, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter
from reviews.models import Review
from .models import Category, Manufacturer, Product
from .serializers import (
    CategorySerializer,
    ManufacturerSerializer,
    ProductSerializer,
    ReviewSerializer,
)


class ProductPagination(PageNumberPagination):
    page_size = 8
    page_size_query_param = "page_size"
    max_page_size = 50


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]


class ManufacturerViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Manufacturer.objects.all()
    serializer_class = ManufacturerSerializer
    permission_classes = [permissions.AllowAny]


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ProductSerializer
    pagination_class = ProductPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description", "sku", "oem_number", "manufacturer__name"]
    ordering_fields = ["price", "name", "avg_rating", "created_at"]
    ordering = ["name"]

    def get_permissions(self):
        if self.action == "reviews" and self.request.method == "POST":
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get_queryset(self):
        qs = (
            Product.objects.filter(is_active=True)
            .select_related("category", "manufacturer")
            .prefetch_related("compatible_models__brand")
            .annotate(
                avg_rating=Avg("reviews__rating", filter=Q(reviews__is_approved=True)),
                reviews_count=Count("reviews", filter=Q(reviews__is_approved=True)),
            )
        )

        category = self.request.query_params.get("category", "").strip()
        if category:
            qs = qs.filter(Q(category__slug=category) | Q(category__name=category))

        manufacturer = self.request.query_params.get("manufacturer", "").strip()
        if manufacturer:
            qs = qs.filter(manufacturer__name=manufacturer)

        in_stock = self.request.query_params.get("in_stock", "").strip()
        if in_stock in ("1", "true", "True"):
            qs = qs.filter(stock__gt=0)

        car_model = self.request.query_params.get("model", "").strip()
        if car_model and "_" in car_model:
            brand_name, model_name = car_model.split("_", 1)
            qs = qs.filter(
                compatible_models__brand__name=brand_name,
                compatible_models__name=model_name,
            ).distinct()

        return qs

    @action(detail=True, methods=["get", "post"], url_path="reviews")
    def reviews(self, request, pk=None):
        product = self.get_object()
        if request.method == "GET":
            approved = product.reviews.filter(is_approved=True).select_related("author")
            serializer = ReviewSerializer(approved, many=True)
            return Response(serializer.data)

        if Review.objects.filter(product=product, author=request.user).exists():
            return Response(
                {"detail": "Вы уже оставили отзыв на этот товар."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(product=product, author=request.user, is_approved=True)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


router = DefaultRouter()
router.register("categories", CategoryViewSet)
router.register("manufacturers", ManufacturerViewSet)
router.register("products", ProductViewSet, basename="product")
urlpatterns = router.urls
