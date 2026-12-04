from django.db import transaction
from django.db.models import F
from catalog.models import Product
from .models import Order, OrderItem


class OutOfStockError(Exception):
    """Товара на складе меньше, чем требуется в заказе."""


@transaction.atomic
def place_order(user, order_form, cart_lines):
    """Создаёт заказ и списывает остатки в единой транзакции."""
    product_ids = [line.product.pk for line in cart_lines]
    products = Product.objects.select_for_update().in_bulk(product_ids)

    order = order_form.save(commit=False)
    order.user = user
    order.save()

    for line in cart_lines:
        product = products[line.product.pk]
        if product.stock < line.quantity:
            raise OutOfStockError(
                f"Запчасти «{product.name}» на складе всего {product.stock} шт., а в заказе {line.quantity}."
            )
        OrderItem.objects.create(
            order=order, product=product, price=product.price, quantity=line.quantity
        )
        Product.objects.filter(pk=product.pk).update(stock=F("stock") - line.quantity)

    return order


@transaction.atomic
def cancel_order(order):
    """Отменяет заказ и возвращает остатки на склад."""
    for item in order.items.all():
        Product.objects.filter(pk=item.product_id).update(stock=F("stock") + item.quantity)
    order.status = Order.Status.CANCELLED
    order.save(update_fields=["status", "updated_at"])
