from django.conf import settings
from django.db import models
from django.urls import reverse
from catalog.models import Product


class Order(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "Новый"
        CONFIRMED = "confirmed", "Подтверждён"
        SHIPPED = "shipped", "Передан в доставку"
        DONE = "done", "Выполнен"
        CANCELLED = "cancelled", "Отменён"

    ALLOWED_TRANSITIONS = {
        Status.NEW: [Status.CONFIRMED, Status.CANCELLED],
        Status.CONFIRMED: [Status.SHIPPED, Status.CANCELLED],
        Status.SHIPPED: [Status.DONE],
        Status.DONE: [],
        Status.CANCELLED: [],
    }

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="Покупатель",
        on_delete=models.PROTECT,
        related_name="orders",
    )
    status = models.CharField(
        "Статус", max_length=20, choices=Status.choices, default=Status.NEW
    )
    full_name = models.CharField("Получатель", max_length=150)
    phone = models.CharField("Телефон", max_length=30)
    address = models.CharField("Адрес доставки", max_length=300)
    comment = models.TextField("Комментарий к заказу", blank=True)
    created_at = models.DateTimeField("Оформлен", auto_now_add=True)
    updated_at = models.DateTimeField("Изменён", auto_now=True)

    class Meta:
        verbose_name = "заказ"
        verbose_name_plural = "заказы"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Заказ №{self.pk}"

    def get_absolute_url(self):
        return reverse("orders:detail", args=[self.pk])

    @property
    def total_price(self):
        return sum(item.total for item in self.items.all())

    @property
    def can_be_cancelled(self) -> bool:
        return self.status == self.Status.NEW

    @property
    def allowed_transitions(self) -> list[str]:
        return list(self.ALLOWED_TRANSITIONS.get(self.status, []))


class OrderItem(models.Model):
    order = models.ForeignKey(
        Order, verbose_name="Заказ", on_delete=models.CASCADE, related_name="items"
    )
    product = models.ForeignKey(
        Product, verbose_name="Запчасть", on_delete=models.PROTECT, related_name="order_items"
    )
    price = models.DecimalField("Цена на момент заказа", max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField("Количество")

    class Meta:
        verbose_name = "позиция заказа"
        verbose_name_plural = "позиции заказа"

    def __str__(self):
        return f"{self.product.name} × {self.quantity}"

    @property
    def total(self):
        return self.price * self.quantity
