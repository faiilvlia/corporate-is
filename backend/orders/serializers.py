from rest_framework import serializers
from cart.cart import CartLine
from catalog.models import Product
from .models import Order, OrderItem
from .services import OutOfStockError, place_order


class OrderItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField()
    title = serializers.CharField(source="product.name", read_only=True)
    sku = serializers.CharField(source="product.sku", read_only=True)
    quantity = serializers.IntegerField(min_value=1, max_value=99)

    class Meta:
        model = OrderItem
        fields = ["product_id", "title", "sku", "price", "quantity"]
        read_only_fields = ["price"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)
    confirm_incompatible = serializers.BooleanField(
        write_only=True, required=False, default=False
    )
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    allowed_transitions = serializers.ListField(
        child=serializers.CharField(), read_only=True
    )
    username = serializers.CharField(source="user.username", read_only=True)
    total_price = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True
    )

    class Meta:
        model = Order
        fields = [
            "id",
            "username",
            "status",
            "status_display",
            "allowed_transitions",
            "can_be_cancelled",
            "full_name",
            "phone",
            "address",
            "comment",
            "created_at",
            "items",
            "total_price",
            "confirm_incompatible",
        ]
        read_only_fields = [
            "username",
            "status",
            "allowed_transitions",
            "created_at",
            "can_be_cancelled",
        ]

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError("Корзина пуста.")
        ids = [item["product_id"] for item in items]
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError("Товар повторяется в заказе.")
        products = Product.objects.filter(is_active=True).in_bulk(ids)
        missing = sorted(set(ids) - set(products))
        if missing:
            raise serializers.ValidationError(f"Товаров с id {missing} нет в каталоге.")
        return [CartLine(products[item["product_id"]], item["quantity"]) for item in items]

    def create(self, validated_data):
        cart_lines = validated_data.pop("items")
        confirm_incompatible = validated_data.pop("confirm_incompatible", False)
        user = self.context["request"].user

        if user.garage_cars.exists() and not confirm_incompatible:
            incompatible = [
                line.product
                for line in cart_lines
                if not line.product.is_compatible_with_garage(user)
            ]
            if incompatible:
                names = ", ".join(p.name for p in incompatible)
                raise serializers.ValidationError(
                    {
                        "detail": (
                            f"Запчасти ({names}) несовместимы с автомобилями из вашего гаража. "
                            "Подтвердите оформление заказа с учётом предупреждения."
                        ),
                        "incompatible_product_ids": [p.pk for p in incompatible],
                    }
                )

        try:
            return place_order(user, validated_data, cart_lines)
        except OutOfStockError as error:
            raise serializers.ValidationError({"detail": str(error)})


class OrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
