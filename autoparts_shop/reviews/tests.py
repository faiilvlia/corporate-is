from decimal import Decimal
from django.db import IntegrityError
from django.test import TestCase
from django.urls import reverse
from accounts.models import User
from catalog.models import Category, Manufacturer, Product
from orders.models import Order, OrderItem
from .models import Review


class ReviewTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(name="Фильтры", slug="filters")
        cls.mf = Manufacturer.objects.create(name="Mann", country="Германия")
        cls.product = Product.objects.create(
            category=cls.category,
            manufacturer=cls.mf,
            sku="MF-01",
            name="Масляный фильтр",
            slug="mf-01",
            price=Decimal("700.00"),
            stock=15,
        )
        cls.buyer = User.objects.create_user("buyer_user", password="password123")
        cls.buyer_without_order = User.objects.create_user("other_user", password="password123")

        # Создаём выполненный заказ для buyer
        cls.order = Order.objects.create(
            user=cls.buyer,
            status=Order.Status.DONE,
            full_name="Иван Покупатель",
            phone="+7 999 111-22-33",
            address="Новосибирск",
        )
        OrderItem.objects.create(
            order=cls.order,
            product=cls.product,
            price=cls.product.price,
            quantity=1,
        )

    def test_review_requires_completed_order(self):
        """Правило М1: покупатель без выполненного заказа не может оставить отзыв."""
        self.client.force_login(self.buyer_without_order)
        response = self.client.post(
            reverse("reviews:add", args=[self.product.pk]),
            {"rating": 5, "text": "Хорошая деталь, но я её не покупал."},
        )
        self.assertRedirects(response, self.product.get_absolute_url())
        self.assertFalse(Review.objects.filter(author=self.buyer_without_order).exists())

    def test_review_submission_with_completed_order(self):
        """Правило М1: покупатель с выполненным заказом может отправить отзыв на модерацию."""
        self.client.force_login(self.buyer)
        response = self.client.post(
            reverse("reviews:add", args=[self.product.pk]),
            {"rating": 5, "text": "Отличный оригинальный фильтр, подошёл идеально!"},
        )
        self.assertRedirects(response, self.product.get_absolute_url())

        review = Review.objects.get(product=self.product, author=self.buyer)
        self.assertEqual(review.rating, 5)
        # Отзыв требует одобрения менеджером
        self.assertFalse(review.is_approved)

    def test_review_unique_per_user_and_product(self):
        """Правило М1: ровно один отзыв на товар от одного покупателя (UniqueConstraint)."""
        Review.objects.create(
            product=self.product, author=self.buyer, rating=5, text="Первый отзыв"
        )
        with self.assertRaises(IntegrityError):
            Review.objects.create(
                product=self.product, author=self.buyer, rating=4, text="Второй отзыв"
            )

    def test_review_premoderation_and_rating_calculation(self):
        """Правило М1: отзыв появляется на странице и влияет на рейтинг только после одобрения."""
        review = Review.objects.create(
            product=self.product, author=self.buyer, rating=5, text="Качественно!", is_approved=False
        )

        # До одобрения отзыв не виден в карточке
        response = self.client.get(self.product.get_absolute_url())
        self.assertNotContains(response, "Качественно!")

        # Одобряем отзыв
        review.is_approved = True
        review.save()

        response = self.client.get(self.product.get_absolute_url())
        self.assertContains(response, "Качественно!")
        self.assertEqual(response.context["product"].avg_rating, 5.0)
