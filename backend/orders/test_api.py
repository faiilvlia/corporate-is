from decimal import Decimal
from rest_framework.test import APITestCase
from accounts.models import User
from catalog.models import Category, Manufacturer, Product
from reviews.models import Review
from .models import Order

ORDER_DATA = {
    "full_name": "Анна Смирнова",
    "phone": "+7 913 000-00-00",
    "address": "Новосибирск",
}


class ShopApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(name="Тормозная система", slug="brakes")
        mf = Manufacturer.objects.create(name="Brembo", country="Италия")
        cls.product = Product.objects.create(
            category=category,
            manufacturer=mf,
            sku="BP-TEST-1",
            name="Колодки тормозные",
            slug="bp-test-1",
            description="Передние керамические колодки",
            price=Decimal("10000"),
            stock=5,
        )
        cls.product2 = Product.objects.create(
            category=category,
            manufacturer=mf,
            sku="BD-TEST-2",
            name="Диск тормозной",
            slug="bd-test-2",
            description="Вентилируемый диск",
            price=Decimal("4500"),
            stock=3,
        )
        Product.objects.create(
            category=category,
            manufacturer=mf,
            sku="HIDDEN-1",
            name="Скрытая деталь",
            slug="hidden-1",
            price=Decimal("100"),
            is_active=False,
        )
        cls.buyer = User.objects.create_user("anna", password="test-pass-123")
        cls.other = User.objects.create_user("boris", password="test-pass-123")

    def order(self, quantity):
        data = {
            **ORDER_DATA,
            "items": [{"product_id": self.product.pk, "quantity": quantity}],
        }
        return self.client.post("/api/orders/", data, format="json")

    def test_catalog_is_public_and_hides_inactive(self):
        response = self.client.get("/api/catalog/products/")
        self.assertEqual(response.status_code, 200)
        titles = [p["title"] for p in response.data["results"]]
        self.assertEqual(titles, ["Диск тормозной", "Колодки тормозные"])
        self.assertEqual(response.data["count"], 2)
        self.assertEqual(response.data["results"][1]["price"], 10000)

    def test_catalog_search_and_pagination(self):
        response = self.client.get("/api/catalog/products/?search=керамические&page_size=1")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["sku"], "BP-TEST-1")

    def test_cookie_token_refresh_and_me(self):
        response = self.client.post(
            "/api/auth/token/", {"username": "anna", "password": "test-pass-123"}
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertNotIn("refresh", response.data)
        self.assertIn("veloce_refresh", response.cookies)
        self.assertTrue(response.cookies["veloce_refresh"]["httponly"])

        # Refresh token from HttpOnly cookie
        refresh_resp = self.client.post("/api/auth/token/refresh/")
        self.assertEqual(refresh_resp.status_code, 200)
        self.assertIn("access", refresh_resp.data)

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {refresh_resp.data['access']}"
        )
        me_resp = self.client.get("/api/auth/me/")
        self.assertEqual(me_resp.status_code, 200)
        self.assertEqual(me_resp.data["username"], "anna")

        # Update profile via PATCH /api/auth/me/
        patch_resp = self.client.patch(
            "/api/auth/me/",
            {"first_name": "Анна", "last_name": "Смирнова", "phone": "+7 900 111-22-33"},
            format="json",
        )
        self.assertEqual(patch_resp.status_code, 200)
        self.assertEqual(patch_resp.data["first_name"], "Анна")

        logout_resp = self.client.post("/api/auth/logout/")
        self.assertEqual(logout_resp.status_code, 200)

    def test_register_validates_password(self):
        response = self.client.post(
            "/api/auth/register/", {"username": "ivan", "password": "123"}
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_orders_require_authentication(self):
        self.assertEqual(self.order(1).status_code, 401)

    def test_order_uses_price_from_database_and_decreases_stock(self):
        self.client.force_authenticate(self.buyer)
        data = {
            **ORDER_DATA,
            "items": [{"product_id": self.product.pk, "quantity": 2, "price": 1}],
        }
        response = self.client.post("/api/orders/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["total_price"], 20000)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)

    def test_out_of_stock_returns_400_and_creates_nothing(self):
        self.client.force_authenticate(self.buyer)
        response = self.order(6)
        self.assertEqual(response.status_code, 400)
        self.assertIn("detail", response.data)
        self.assertFalse(Order.objects.exists())

    def test_user_sees_only_own_orders(self):
        self.client.force_authenticate(self.buyer)
        order_id = self.order(1).data["id"]
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get("/api/orders/").data, [])
        self.assertEqual(self.client.get(f"/api/orders/{order_id}/").status_code, 404)

    def test_cancel_order_returns_stock_and_forbids_non_new(self):
        self.client.force_authenticate(self.buyer)
        order_id = self.order(2).data["id"]
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)

        cancel_resp = self.client.post(f"/api/orders/{order_id}/cancel/")
        self.assertEqual(cancel_resp.status_code, 200)
        self.assertEqual(cancel_resp.data["status"], Order.Status.CANCELLED)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)

        # Second cancel must fail with 400
        second_resp = self.client.post(f"/api/orders/{order_id}/cancel/")
        self.assertEqual(second_resp.status_code, 400)

    def test_product_reviews_api_and_unique_per_user(self):
        url = f"/api/catalog/products/{self.product.pk}/reviews/"
        self.assertEqual(self.client.get(url).status_code, 200)
        self.assertEqual(self.client.post(url, {"rating": 5, "text": "Отлично"}).status_code, 401)

        self.client.force_authenticate(self.buyer)
        create_resp = self.client.post(
            url, {"rating": 5, "text": "Отличные колодки"}, format="json"
        )
        self.assertEqual(create_resp.status_code, 201)
        self.assertEqual(Review.objects.filter(product=self.product).count(), 1)

        # Duplicate review by same user returns 400
        dup_resp = self.client.post(
            url, {"rating": 4, "text": "Повторный отзыв"}, format="json"
        )
        self.assertEqual(dup_resp.status_code, 400)

        # Rating is updated on product endpoint
        prod_resp = self.client.get(f"/api/catalog/products/{self.product.pk}/")
        self.assertEqual(prod_resp.data["avg_rating"], 5.0)
        self.assertEqual(prod_resp.data["reviews_count"], 1)
