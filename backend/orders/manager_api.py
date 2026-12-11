from django.db.models import Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from accounts.permissions import IsManager
from .models import Order
from .serializers import OrderSerializer, OrderStatusUpdateSerializer
from .services import InvalidStatusTransitionError, change_order_status


@extend_schema_view(
    list=extend_schema(
        tags=["Рабочее место персонала"],
        summary="Список всех заказов для менеджера",
        parameters=[
            OpenApiParameter("status", OpenApiTypes.STR, description="Фильтр по статусу (new, confirmed, shipped, done, cancelled)"),
            OpenApiParameter("search", OpenApiTypes.STR, description="Поиск по номеру заказа, имени или логину"),
        ],
    ),
    retrieve=extend_schema(tags=["Рабочее место персонала"], summary="Детали заказа (менеджер)"),
)
class ManagerOrderViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = OrderSerializer
    permission_classes = [IsManager]
    lookup_value_regex = r"\d+"

    def get_queryset(self):
        qs = Order.objects.select_related("user").prefetch_related("items__product")
        order_status = self.request.query_params.get("status", "").strip()
        if order_status:
            qs = qs.filter(status=order_status)

        search = self.request.query_params.get("search", "").strip()
        if search:
            q = Q(full_name__icontains=search) | Q(user__username__icontains=search)
            if search.isdigit():
                q |= Q(pk=int(search))
            qs = qs.filter(q)
        return qs

    @extend_schema(
        tags=["Рабочее место персонала"],
        summary="Смена статуса заказа (только допустимые переходы)",
        request=OrderStatusUpdateSerializer,
        responses={200: OrderSerializer},
    )
    @action(detail=True, methods=["post", "patch"], url_path="status")
    def set_status(self, request, pk=None):
        order = self.get_object()
        serializer = OrderStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            updated_order = change_order_status(order, serializer.validated_data["status"])
        except InvalidStatusTransitionError as error:
            return Response({"detail": str(error)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            OrderSerializer(updated_order, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )
