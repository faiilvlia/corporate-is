from decimal import Decimal
from django.test import TestCase
from django.urls import reverse
from accounts.models import User
from catalog.models import Category, Manufacturer, Product
from .models import Order

ORDER_PAYLOAD = {
    "full_name": "Иван Смирнов",
    "phone": "+7 913 999-88-77",
    "address": "г. Новосибирск, ул. Ленина, 10",
    "comment": "Срочная доставка",
}


class OrderTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(name="Тормоза", slug="brakes")
        cls.mf = Manufacturer.objects.create(name="Brembo", country="Италия")
        cls.product = Product.objects.create(
            category=cls.category,
            manufacturer=cls.mf,
            sku="BP-1",
            name="Тормозной диск",
            slug="bp-1",
            price=Decimal("4000.00"),
            stock=5,
        )
        cls.buyer = User.objects.create_user("buyer_test", password="pass123")
        cls.stranger = User.objects.create_user("stranger_test", password="pass123")

    def add_to_cart(self, quantity):
        return self.client.post(
            reverse("cart:add", args=[self.product.pk]), {"quantity": quantity}
        )

    def test_cart_quantity_limited_by_stock(self):
        """В корзину нельзя положить больше доступного остатка."""
        self.add_to_cart(4)
        self.add_to_cart(4)
        self.assertEqual(self.client.session["cart"], {str(self.product.pk): 5})

    def test_checkout_requires_login(self):
        """Оформление заказа требует обязательной авторизации."""
        self.add_to_cart(1)
        response = self.client.get(reverse("orders:checkout"))
        self.assertRedirects(response, f"{reverse('login')}?next={reverse('orders:checkout')}")

    def test_checkout_atomic_and_stock_decrease(self):
        """Заказ создаётся в транзакции, остаток уменьшается, корзина очищается."""
        self.client.force_login(self.buyer)
        self.add_to_cart(2)
        response = self.client.post(reverse("orders:checkout"), ORDER_PAYLOAD)

        order = Order.objects.get(user=self.buyer)
        self.assertRedirects(response, order.get_absolute_url())
        self.assertEqual(order.total_price, Decimal("8000.00"))

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)
        self.assertEqual(self.client.session["cart"], {})

    def test_order_price_snapshot(self):
        """В позиции заказа фиксируется цена на момент покупки."""
        self.client.force_login(self.buyer)
        self.add_to_cart(1)
        self.client.post(reverse("orders:checkout"), ORDER_PAYLOAD)

        # Меняем цену товара в каталоге
        Product.objects.filter(pk=self.product.pk).update(price=Decimal("9990.00"))

        order = Order.objects.get(user=self.buyer)
        self.assertEqual(order.items.get().price, Decimal("4000.00"))

    def test_out_of_stock_rollback(self):
        """При нехватке товара транзакция откатывается: заказ не сохраняется."""
        self.client.force_login(self.buyer)
        self.add_to_cart(4)

        # Искусственно уменьшаем остаток до 2
        Product.objects.filter(pk=self.product.pk).update(stock=2)

        response = self.client.post(reverse("orders:checkout"), ORDER_PAYLOAD)
        self.assertRedirects(response, reverse("cart:detail"))
        self.assertFalse(Order.objects.exists())

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 2)

    def test_cancel_order_returns_stock(self):
        """Отмена заказа возвращает количество деталей на склад."""
        self.client.force_login(self.buyer)
        self.add_to_cart(2)
        self.client.post(reverse("orders:checkout"), ORDER_PAYLOAD)

        order = Order.objects.get(user=self.buyer)
        self.client.post(reverse("orders:cancel", args=[order.pk]))

        order.refresh_from_db()
        self.product.refresh_from_db()
        self.assertEqual(order.status, Order.Status.CANCELLED)
        self.assertEqual(self.product.stock, 5)

    def test_access_permissions_foreign_order(self):
        """Права доступа: чужой заказ недоступен другому пользователю (404)."""
        order = Order.objects.create(user=self.buyer, **ORDER_PAYLOAD)
        self.client.force_login(self.stranger)
        response = self.client.get(order.get_absolute_url())
        self.assertEqual(response.status_code, 404)
