import io
import shutil
import tempfile
from decimal import Decimal
from django.contrib.auth.models import Group
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase
from accounts.models import User
from catalog.models import CarBrand, CarModel, Category, Garage, Manufacturer, Product
from reviews.models import Review
from .models import Order, OrderItem

ORDER_DATA = {
    "full_name": "Анна Смирнова",
    "phone": "+7 913 000-00-00",
    "address": "Новосибирск",
}


def make_test_image_file(name="part.png"):
    buf = io.BytesIO()
    Image.new("RGB", (32, 32), color=(180, 40, 40)).save(buf, format="PNG")
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type="image/png")


class ShopApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(name="Тормозная система", slug="brakes")
        cls.mf = Manufacturer.objects.create(name="Brembo", country="Италия")
        cls.brand_toyota = CarBrand.objects.create(name="Toyota")
        cls.model_camry = CarModel.objects.create(
            brand=cls.brand_toyota, name="Camry", year_from=2015, year_to=2022
        )
        cls.model_bmw = CarModel.objects.create(
            brand=CarBrand.objects.create(name="BMW"),
            name="3 Series",
            year_from=2012,
            year_to=2023,
        )

        cls.product = Product.objects.create(
            category=cls.category,
            manufacturer=cls.mf,
            sku="BP-TEST-1",
            name="Колодки тормозные",
            slug="bp-test-1",
            description="Передние керамические колодки",
            price=Decimal("10000"),
            stock=5,
        )
        cls.product.compatible_models.add(cls.model_camry)

        cls.product2 = Product.objects.create(
            category=cls.category,
            manufacturer=cls.mf,
            sku="BD-TEST-2",
            name="Диск тормозной",
            slug="bd-test-2",
            description="Вентилируемый диск",
            price=Decimal("4500"),
            stock=3,
        )
        cls.product2.compatible_models.add(cls.model_bmw)

        Product.objects.create(
            category=cls.category,
            manufacturer=cls.mf,
            sku="HIDDEN-1",
            name="Скрытая деталь",
            slug="hidden-1",
            price=Decimal("100"),
            is_active=False,
        )

        cls.buyer = User.objects.create_user("anna", password="test-pass-123")
        cls.other = User.objects.create_user("boris", password="test-pass-123")

        manager_group, _ = Group.objects.get_or_create(name="Менеджеры")
        cls.manager = User.objects.create_user(
            "manager_test", password="test-pass-123", is_staff=True
        )
        cls.manager.groups.add(manager_group)

    def order(self, quantity, product=None, extra=None):
        target = product or self.product
        data = {
            **ORDER_DATA,
            "items": [{"product_id": target.pk, "quantity": quantity}],
            **(extra or {}),
        }
        return self.client.post("/api/orders/", data, format="json")

    def test_catalog_is_public_and_hides_inactive(self):
        response = self.client.get("/api/catalog/products/")
        self.assertEqual(response.status_code, 200)
        titles = [p["title"] for p in response.data["results"]]
        self.assertEqual(titles, ["Диск тормозной", "Колодки тормозные"])
        self.assertEqual(response.data["count"], 2)
        self.assertEqual(response.data["results"][1]["price"], 10000)

    def test_catalog_cyrillic_case_insensitive_search_and_d11_filters(self):
        # Верхний регистр кириллицы + фильтр по марке и году Д11
        resp_upper = self.client.get(
            "/api/catalog/products/?search=КЕРАМИЧЕСКИЕ&page_size=1"
        )
        self.assertEqual(resp_upper.status_code, 200)
        self.assertEqual(resp_upper.data["count"], 1)
        self.assertEqual(resp_upper.data["results"][0]["sku"], "BP-TEST-1")

        resp_brand = self.client.get(
            "/api/catalog/products/?brand=Toyota&year=2018"
        )
        self.assertEqual(resp_brand.status_code, 200)
        self.assertEqual(resp_brand.data["count"], 1)
        self.assertEqual(resp_brand.data["results"][0]["sku"], "BP-TEST-1")

    def test_cookie_token_refresh_and_me_with_role(self):
        response = self.client.post(
            "/api/auth/token/", {"username": "anna", "password": "test-pass-123"}
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertNotIn("refresh", response.data)
        self.assertIn("veloce_refresh", response.cookies)
        self.assertTrue(response.cookies["veloce_refresh"]["httponly"])

        refresh_resp = self.client.post("/api/auth/token/refresh/")
        self.assertEqual(refresh_resp.status_code, 200)
        self.assertIn("access", refresh_resp.data)

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {refresh_resp.data['access']}"
        )
        me_resp = self.client.get("/api/auth/me/")
        self.assertEqual(me_resp.status_code, 200)
        self.assertEqual(me_resp.data["username"], "anna")
        self.assertFalse(me_resp.data["is_manager"])
        self.assertEqual(me_resp.data["role"], "customer")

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

        second_resp = self.client.post(f"/api/orders/{order_id}/cancel/")
        self.assertEqual(second_resp.status_code, 400)

    def test_d11_garage_validation_and_incompatible_order_rule(self):
        self.client.force_authenticate(self.buyer)

        # Недопустимый год выпуска автомобиля для Camry (2015–2022)
        bad_year_resp = self.client.post(
            "/api/garage/",
            {"car_model_id": self.model_camry.pk, "year": 1995},
            format="json",
        )
        self.assertEqual(bad_year_resp.status_code, 400)
        self.assertIn("year", bad_year_resp.data)

        # Добавляем валидный автомобиль в гараж
        ok_garage = self.client.post(
            "/api/garage/",
            {"car_model_id": self.model_camry.pk, "year": 2018},
            format="json",
        )
        self.assertEqual(ok_garage.status_code, 201)
        garage_id = ok_garage.data["id"]

        # Чужой пользователь не может удалить автомобиль из гаража anna -> 404
        self.client.force_authenticate(self.other)
        self.assertEqual(
            self.client.delete(f"/api/garage/{garage_id}/").status_code, 404
        )

        # Попытка заказать диск от BMW (несовместимый с Camry) без подтверждения -> 400
        self.client.force_authenticate(self.buyer)
        blocked_resp = self.order(1, product=self.product2)
        self.assertEqual(blocked_resp.status_code, 400)
        self.assertIn("incompatible_product_ids", blocked_resp.data)

        # С явным подтверждением confirm_incompatible=True -> 201
        confirmed_resp = self.order(
            1, product=self.product2, extra={"confirm_incompatible": True}
        )
        self.assertEqual(confirmed_resp.status_code, 201)

    def test_m1_review_requires_done_order_and_premoderation(self):
        url = f"/api/catalog/products/{self.product.pk}/reviews/"
        self.assertEqual(self.client.get(url).status_code, 200)
        self.assertEqual(
            self.client.post(url, {"rating": 5, "text": "Отлично"}).status_code, 401
        )

        # Покупатель без выполненного заказа: can_review=False, POST -> 403
        self.client.force_authenticate(self.buyer)
        prod_before = self.client.get(f"/api/catalog/products/{self.product.pk}/")
        self.assertFalse(prod_before.data["can_review"])
        forbidden_resp = self.client.post(
            url, {"rating": 5, "text": "Не покупал, но пишу"}, format="json"
        )
        self.assertEqual(forbidden_resp.status_code, 403)

        # Создаём выполненный заказ с этим товаром
        done_order = Order.objects.create(
            user=self.buyer, status=Order.Status.DONE, **ORDER_DATA
        )
        OrderItem.objects.create(
            order=done_order, product=self.product, price=self.product.price, quantity=1
        )

        prod_after_done = self.client.get(f"/api/catalog/products/{self.product.pk}/")
        self.assertTrue(prod_after_done.data["can_review"])

        # Отзыв сохраняется с is_approved=False (премодерация)
        create_resp = self.client.post(
            url, {"rating": 5, "text": "Отличные колодки"}, format="json"
        )
        self.assertEqual(create_resp.status_code, 201)
        review = Review.objects.get(product=self.product, author=self.buyer)
        self.assertFalse(review.is_approved)

        # На витрине ещё не виден до одобрения менеджером
        public_reviews = self.client.get(url)
        self.assertEqual(public_reviews.data["count"], 0)

        # Повторный отзыв -> 400
        dup_resp = self.client.post(
            url, {"rating": 4, "text": "Повторный отзыв"}, format="json"
        )
        self.assertEqual(dup_resp.status_code, 400)

    def test_manager_endpoints_require_manager_role(self):
        endpoints = [
            ("get", "/api/manager/orders/"),
            ("get", "/api/manager/products/"),
            ("get", "/api/manager/reviews/"),
        ]
        # Аноним -> 401
        for method, url in endpoints:
            self.assertEqual(getattr(self.client, method)(url).status_code, 401)

        # Обычный покупатель -> 403
        self.client.force_authenticate(self.buyer)
        for method, url in endpoints:
            self.assertEqual(getattr(self.client, method)(url).status_code, 403)

        # Менеджер -> 200 и is_manager=True в /api/auth/me/
        self.client.force_authenticate(self.manager)
        me_resp = self.client.get("/api/auth/me/")
        self.assertTrue(me_resp.data["is_manager"])
        for method, url in endpoints:
            self.assertEqual(getattr(self.client, method)(url).status_code, 200)

    def test_manager_order_status_transitions_and_cancel_restores_stock(self):
        self.client.force_authenticate(self.buyer)
        order_id = self.order(2).data["id"]
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)

        self.client.force_authenticate(self.manager)

        # Недопустимый переход: new -> done -> 400
        bad_resp = self.client.post(
            f"/api/manager/orders/{order_id}/status/",
            {"status": Order.Status.DONE},
            format="json",
        )
        self.assertEqual(bad_resp.status_code, 400)
        self.assertIn("detail", bad_resp.data)

        # Допустимый переход: new -> confirmed
        confirm_resp = self.client.post(
            f"/api/manager/orders/{order_id}/status/",
            {"status": Order.Status.CONFIRMED},
            format="json",
        )
        self.assertEqual(confirm_resp.status_code, 200)
        self.assertEqual(confirm_resp.data["status"], Order.Status.CONFIRMED)
        self.assertEqual(
            confirm_resp.data["allowed_transitions"],
            [Order.Status.SHIPPED, Order.Status.CANCELLED],
        )

        # Отмена подтверждённого заказа менеджером -> возвращает остатки
        cancel_resp = self.client.post(
            f"/api/manager/orders/{order_id}/status/",
            {"status": Order.Status.CANCELLED},
            format="json",
        )
        self.assertEqual(cancel_resp.status_code, 200)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)

        # После отмены переходы больше недоступны
        after_cancel = self.client.post(
            f"/api/manager/orders/{order_id}/status/",
            {"status": Order.Status.CONFIRMED},
            format="json",
        )
        self.assertEqual(after_cancel.status_code, 400)

    def test_manager_review_moderation_approve_and_reject(self):
        r_approve = Review.objects.create(
            product=self.product,
            author=self.buyer,
            rating=5,
            text="Супер колодки",
            is_approved=False,
        )
        r_reject = Review.objects.create(
            product=self.product2,
            author=self.other,
            rating=1,
            text="Спам отзыв",
            is_approved=False,
        )

        self.client.force_authenticate(self.manager)
        queue = self.client.get("/api/manager/reviews/?is_approved=false")
        self.assertEqual(queue.status_code, 200)
        self.assertEqual(len(queue.data), 2)

        # Одобряем первый отзыв
        app_resp = self.client.post(f"/api/manager/reviews/{r_approve.pk}/approve/")
        self.assertEqual(app_resp.status_code, 200)
        self.assertTrue(app_resp.data["is_approved"])

        # Отклоняем второй отзыв
        rej_resp = self.client.post(f"/api/manager/reviews/{r_reject.pk}/reject/")
        self.assertEqual(rej_resp.status_code, 200)
        self.assertFalse(Review.objects.filter(pk=r_reject.pk).exists())

        # На витрине появился одобренный отзыв и обновился рейтинг
        prod_resp = self.client.get(f"/api/catalog/products/{self.product.pk}/")
        self.assertEqual(prod_resp.data["avg_rating"], 5.0)
        self.assertEqual(prod_resp.data["reviews_count"], 1)

        reviews_resp = self.client.get(
            f"/api/catalog/products/{self.product.pk}/reviews/"
        )
        self.assertEqual(reviews_resp.data["count"], 1)

    def test_manager_product_crud_with_multipart_image(self):
        temp_media = tempfile.mkdtemp()
        try:
            with override_settings(MEDIA_ROOT=temp_media):
                self.client.force_authenticate(self.manager)
                payload = {
                    "title": "Суппорт Brembo новый",
                    "sku": "NEW-SUP-1",
                    "oem_number": "OEM-777",
                    "category_id": self.category.pk,
                    "manufacturer_id": self.mf.pk,
                    "description": "Описание суппорта",
                    "price": "12500.00",
                    "stock": "7",
                    "is_active": "true",
                    "compatible_model_ids": [self.model_camry.pk],
                    "image": make_test_image_file("sup.png"),
                }
                create_resp = self.client.post(
                    "/api/manager/products/", payload, format="multipart"
                )
                self.assertEqual(create_resp.status_code, 201)
                new_id = create_resp.data["id"]
                self.assertTrue(create_resp.data["image"])
                self.assertEqual(create_resp.data["compat"], ["Toyota_Camry"])

                # Скрытие товара через PATCH -> исчезает с публичной витрины
                patch_resp = self.client.patch(
                    f"/api/manager/products/{new_id}/",
                    {"is_active": False, "stock": 10},
                    format="json",
                )
                self.assertEqual(patch_resp.status_code, 200)
                self.assertFalse(patch_resp.data["is_active"])
                self.assertEqual(
                    self.client.get(f"/api/catalog/products/{new_id}/").status_code,
                    404,
                )
        finally:
            shutil.rmtree(temp_media, ignore_errors=True)

    def test_openapi_schema_and_swagger_ui_available(self):
        schema_resp = self.client.get("/api/schema/")
        self.assertEqual(schema_resp.status_code, 200)
        docs_resp = self.client.get("/api/docs/")
        self.assertEqual(docs_resp.status_code, 200)
