from django.db.models import Avg, Count, Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import filters, mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter
from reviews.models import Review
from .models import CarBrand, CarModel, Category, Garage, Manufacturer, Product
from .serializers import (
    CarBrandSerializer,
    CarModelSerializer,
    CategorySerializer,
    GarageSerializer,
    ManufacturerSerializer,
    ProductSerializer,
    ReviewSerializer,
)


class ProductPagination(PageNumberPagination):
    page_size = 8
    page_size_query_param = "page_size"
    max_page_size = 50


class ReviewPagination(PageNumberPagination):
    page_size = 5
    page_size_query_param = "page_size"
    max_page_size = 50


@extend_schema_view(
    list=extend_schema(tags=["Каталог"], summary="Список категорий запчастей"),
    retrieve=extend_schema(tags=["Каталог"], summary="Детали категории"),
)
class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]


@extend_schema_view(
    list=extend_schema(tags=["Каталог"], summary="Список производителей"),
    retrieve=extend_schema(tags=["Каталог"], summary="Детали производителя"),
)
class ManufacturerViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Manufacturer.objects.all()
    serializer_class = ManufacturerSerializer
    permission_classes = [permissions.AllowAny]


@extend_schema_view(
    list=extend_schema(tags=["Каталог"], summary="Список марок автомобилей"),
    retrieve=extend_schema(tags=["Каталог"], summary="Детали марки автомобиля"),
)
class CarBrandViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = CarBrand.objects.all()
    serializer_class = CarBrandSerializer
    permission_classes = [permissions.AllowAny]


@extend_schema_view(
    list=extend_schema(
        tags=["Каталог"],
        summary="Список моделей автомобилей",
        parameters=[
            OpenApiParameter("brand", OpenApiTypes.STR, description="Фильтр по названию марки"),
        ],
    ),
    retrieve=extend_schema(tags=["Каталог"], summary="Детали модели автомобиля"),
)
class CarModelViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CarModelSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = CarModel.objects.select_related("brand")
        brand = self.request.query_params.get("brand", "").strip()
        if brand:
            qs = qs.filter(brand__name__iexact=brand)
        return qs


@extend_schema_view(
    list=extend_schema(
        tags=["Каталог"],
        summary="Каталог запчастей с пагинацией, поиском и фильтрами Д11",
        parameters=[
            OpenApiParameter("search", OpenApiTypes.STR, description="Поиск без учёта регистра (в т.ч. кириллица)"),
            OpenApiParameter("category", OpenApiTypes.STR, description="Slug или название категории"),
            OpenApiParameter("manufacturer", OpenApiTypes.STR, description="Название производителя"),
            OpenApiParameter("brand", OpenApiTypes.STR, description="Марка автомобиля совместимости"),
            OpenApiParameter("model", OpenApiTypes.STR, description="Модель авто (Brand_Model или название модели)"),
            OpenApiParameter("year", OpenApiTypes.INT, description="Год выпуска автомобиля"),
            OpenApiParameter("in_stock", OpenApiTypes.BOOL, description="Только в наличии (1 / true)"),
            OpenApiParameter("garage", OpenApiTypes.BOOL, description="Фильтр по автомобилям из гаража пользователя (1 / true)"),
            OpenApiParameter("ordering", OpenApiTypes.STR, description="Сортировка: price, -price, name, -name, avg_rating, -avg_rating, created_at, -created_at"),
        ],
    ),
    retrieve=extend_schema(tags=["Каталог"], summary="Карточка запчасти"),
)
class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ProductSerializer
    pagination_class = ProductPagination
    filter_backends = [filters.OrderingFilter]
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

        search = self.request.query_params.get("search", "").strip()
        if search:
            # Используем search_index в нижнем регистре, чтобы поиск по кириллице в SQLite не зависел от регистра
            for term in search.lower().split():
                qs = qs.filter(search_index__contains=term)

        category = self.request.query_params.get("category", "").strip()
        if category:
            qs = qs.filter(Q(category__slug=category) | Q(category__name=category))

        manufacturer = self.request.query_params.get("manufacturer", "").strip()
        if manufacturer:
            qs = qs.filter(manufacturer__name=manufacturer)

        in_stock = self.request.query_params.get("in_stock", "").strip()
        if in_stock in ("1", "true", "True"):
            qs = qs.filter(stock__gt=0)

        brand = self.request.query_params.get("brand", "").strip()
        if brand:
            qs = qs.filter(compatible_models__brand__name__iexact=brand)

        car_model = self.request.query_params.get("model", "").strip()
        if car_model:
            if "_" in car_model:
                brand_name, model_name = car_model.split("_", 1)
                qs = qs.filter(
                    compatible_models__brand__name=brand_name,
                    compatible_models__name=model_name,
                )
            else:
                qs = qs.filter(compatible_models__name__iexact=car_model)

        year_raw = self.request.query_params.get("year", "").strip()
        if year_raw.isdigit():
            year = int(year_raw)
            qs = qs.filter(
                compatible_models__year_from__lte=year,
                compatible_models__year_to__gte=year,
            )

        garage_flag = self.request.query_params.get("garage", "").strip()
        if garage_flag in ("1", "true", "True") and self.request.user.is_authenticated:
            user_cars = list(self.request.user.garage_cars.all())
            if user_cars:
                car_q = Q()
                for car in user_cars:
                    car_q |= Q(
                        compatible_models__id=car.car_model_id,
                        compatible_models__year_from__lte=car.year,
                        compatible_models__year_to__gte=car.year,
                    )
                qs = qs.filter(car_q)
            else:
                qs = qs.none()

        return qs.distinct()

    @extend_schema(
        tags=["Отзывы"],
        summary="Отзывы о запчасти",
        description="GET возвращает одобренные отзывы постранично; POST отправляет отзыв на премодерацию (только для покупателя с выполненным заказом).",
    )
    @action(detail=True, methods=["get", "post"], url_path="reviews")
    def reviews(self, request, pk=None):
        product = self.get_object()
        if request.method == "GET":
            approved = product.reviews.filter(is_approved=True).select_related("author")
            paginator = ReviewPagination()
            page = paginator.paginate_queryset(approved, request, view=self)
            serializer = ReviewSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)

        from orders.models import Order

        has_purchased = Order.objects.filter(
            user=request.user,
            status=Order.Status.DONE,
            items__product=product,
        ).exists()
        if not has_purchased:
            return Response(
                {
                    "detail": "Оставить отзыв можно только на товар, полученный в выполненном заказе."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        if Review.objects.filter(product=product, author=request.user).exists():
            return Response(
                {"detail": "Вы уже оставили отзыв на этот товар."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(product=product, author=request.user, is_approved=False)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema_view(
    list=extend_schema(tags=["Гараж"], summary="Список автомобилей в гараже пользователя"),
    create=extend_schema(tags=["Гараж"], summary="Добавить автомобиль в гараж"),
    destroy=extend_schema(tags=["Гараж"], summary="Удалить автомобиль из гаража"),
)
class GarageViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = GarageSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_value_regex = r"\d+"

    def get_queryset(self):
        return Garage.objects.filter(user=self.request.user).select_related(
            "car_model__brand"
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


router = DefaultRouter()
router.register("categories", CategoryViewSet)
router.register("manufacturers", ManufacturerViewSet)
router.register("car-brands", CarBrandViewSet, basename="car-brand")
router.register("car-models", CarModelViewSet, basename="car-model")
router.register("products", ProductViewSet, basename="product")
urlpatterns = router.urls

garage_router = DefaultRouter()
garage_router.register("", GarageViewSet, basename="garage")
garage_urlpatterns = garage_router.urls
