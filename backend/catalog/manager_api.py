from django.db.models import Avg, Count, Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from accounts.permissions import IsManager
from reviews.models import Review
from .models import Product
from .serializers import (
    ManagerProductWriteSerializer,
    ManagerReviewSerializer,
    ProductSerializer,
)


@extend_schema_view(
    list=extend_schema(
        tags=["Рабочее место персонала"],
        summary="Список товаров для менеджера (включая скрытые)",
        parameters=[
            OpenApiParameter("search", OpenApiTypes.STR, description="Поиск по названию, артикулу, OEM или бренду"),
        ],
    ),
    retrieve=extend_schema(tags=["Рабочее место персонала"], summary="Карточка товара (менеджер)"),
    create=extend_schema(tags=["Рабочее место персонала"], summary="Добавление запчасти (с загрузкой фото)"),
    update=extend_schema(tags=["Рабочее место персонала"], summary="Полное редактирование запчасти"),
    partial_update=extend_schema(tags=["Рабочее место персонала"], summary="Частичное редактирование запчасти / фото"),
    destroy=extend_schema(tags=["Рабочее место персонала"], summary="Удаление запчасти"),
)
class ManagerProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsManager]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    lookup_value_regex = r"\d+"

    def get_queryset(self):
        qs = (
            Product.objects.all()
            .select_related("category", "manufacturer")
            .prefetch_related("compatible_models__brand")
            .annotate(
                avg_rating=Avg("reviews__rating", filter=Q(reviews__is_approved=True)),
                reviews_count=Count("reviews", filter=Q(reviews__is_approved=True)),
            )
            .order_by("-id")
        )
        search = self.request.query_params.get("search", "").strip()
        if search:
            for term in search.lower().split():
                qs = qs.filter(search_index__contains=term)
        return qs

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return ManagerProductWriteSerializer
        return ProductSerializer


@extend_schema_view(
    list=extend_schema(
        tags=["Рабочее место персонала"],
        summary="Очередь отзывов на модерацию (М1)",
        parameters=[
            OpenApiParameter("is_approved", OpenApiTypes.STR, description="Фильтр: false (по умолчанию), true или all"),
        ],
    ),
    retrieve=extend_schema(tags=["Рабочее место персонала"], summary="Детали отзыва"),
)
class ManagerReviewViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = ManagerReviewSerializer
    permission_classes = [IsManager]
    lookup_value_regex = r"\d+"

    def get_queryset(self):
        qs = Review.objects.select_related("product", "author").order_by("-created_at")
        flag = self.request.query_params.get("is_approved", "false").strip().lower()
        if flag == "false":
            qs = qs.filter(is_approved=False)
        elif flag == "true":
            qs = qs.filter(is_approved=True)
        return qs

    @extend_schema(
        tags=["Рабочее место персонала"],
        summary="Одобрить отзыв",
        request=None,
        responses={200: ManagerReviewSerializer},
    )
    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        review = self.get_object()
        review.is_approved = True
        review.save(update_fields=["is_approved"])
        return Response(self.get_serializer(review).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Рабочее место персонала"],
        summary="Отклонить (удалить) отзыв",
        request=None,
    )
    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        review = self.get_object()
        review_id = review.pk
        review.delete()
        return Response(
            {"detail": "Отзыв отклонён и удалён.", "id": review_id},
            status=status.HTTP_200_OK,
        )
