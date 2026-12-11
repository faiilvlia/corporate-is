from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter
from .serializers import OrderSerializer
from .services import cancel_order


@extend_schema_view(
    list=extend_schema(tags=["Заказы"], summary="Список заказов текущего покупателя"),
    retrieve=extend_schema(tags=["Заказы"], summary="Детали заказа текущего покупателя"),
    create=extend_schema(
        tags=["Заказы"],
        summary="Оформление заказа в транзакции",
        description="Списывает остатки со склада, фиксирует цены и проверяет совместимость с гаражом (Д11).",
    ),
)
class OrderViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = OrderSerializer
    lookup_value_regex = r"\d+"

    def get_queryset(self):
        return self.request.user.orders.prefetch_related("items__product")

    @extend_schema(
        tags=["Заказы"],
        summary="Отмена заказа покупателем",
        description="Отменяет заказ в статусе «Новый» и возвращает остатки на склад.",
    )
    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if not order.can_be_cancelled:
            return Response(
                {
                    "detail": f"Заказ в статусе «{order.get_status_display()}» отменить нельзя."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        cancel_order(order)
        order.refresh_from_db()
        return Response(self.get_serializer(order).data)


router = DefaultRouter()
router.register("orders", OrderViewSet, basename="order")
urlpatterns = router.urls
