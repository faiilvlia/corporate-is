from django.db import transaction
from django.db.models import F
from catalog.models import Product
from .models import Order, OrderItem


class OutOfStockError(Exception):
    """Товара на складе меньше, чем требуется в заказе."""


class InvalidStatusTransitionError(Exception):
    """Недопустимый переход статуса заказа."""


@transaction.atomic
def place_order(user, order_data, cart_lines):
    """Создаёт заказ и списывает остатки в единой транзакции."""
    product_ids = [line.product.pk for line in cart_lines]
    products = Product.objects.select_for_update().in_bulk(product_ids)

    order = Order.objects.create(user=user, **order_data)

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


@transaction.atomic
def change_order_status(order, new_status):
    """Переводит заказ в новый статус с проверкой допустимых переходов и возвратом остатков при отмене."""
    locked_order = Order.objects.select_for_update().prefetch_related("items").get(pk=order.pk)
    allowed = Order.ALLOWED_TRANSITIONS.get(locked_order.status, [])
    if new_status not in allowed:
        status_labels = dict(Order.Status.choices)
        current_label = status_labels.get(locked_order.status, locked_order.status)
        target_label = status_labels.get(new_status, new_status)
        raise InvalidStatusTransitionError(
            f"Переход статуса заказа из «{current_label}» в «{target_label}» недопустим."
        )

    if new_status == Order.Status.CANCELLED:
        for item in locked_order.items.all():
            Product.objects.filter(pk=item.product_id).update(
                stock=F("stock") + item.quantity
            )

    locked_order.status = new_status
    locked_order.save(update_fields=["status", "updated_at"])
    return locked_order
