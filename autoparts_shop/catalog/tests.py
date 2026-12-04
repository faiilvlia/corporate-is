from decimal import Decimal
from django.db import IntegrityError
from django.test import TestCase
from django.urls import reverse
from accounts.models import User
from .models import CarBrand, CarModel, Category, Garage, Manufacturer, Product


class CatalogTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.cat_brakes = Category.objects.create(name="Тормоза", slug="brakes")
        cls.cat_filters = Category.objects.create(name="Фильтры", slug="filters")

        cls.mf_brembo = Manufacturer.objects.create(name="Brembo", country="Италия")
        cls.brand_toyota = CarBrand.objects.create(name="Toyota")
        cls.model_camry = CarModel.objects.create(
            brand=cls.brand_toyota, name="Camry", year_from=2015, year_to=2022
        )

        cls.part_pads = Product.objects.create(
            category=cls.cat_brakes,
            manufacturer=cls.mf_brembo,
            sku="P-100",
            name="Колодки тормозные передние",
            slug="p-100",
            price=Decimal("2500.00"),
            stock=10,
        )
        cls.part_pads.compatible_models.add(cls.model_camry)

        cls.part_filter = Product.objects.create(
            category=cls.cat_filters,
            manufacturer=cls.mf_brembo,
            sku="F-200",
            name="Фильтр масляный",
            slug="f-200",
            price=Decimal("800.00"),
            stock=0,
        )

        cls.part_hidden = Product.objects.create(
            category=cls.cat_brakes,
            manufacturer=cls.mf_brembo,
            sku="H-999",
            name="Скрытая деталь",
            slug="h-999",
            price=Decimal("100.00"),
            is_active=False,
        )

        cls.buyer = User.objects.create_user(username="testbuyer", password="testpass123")

    def test_inactive_product_is_hidden(self):
        """Неактивный товар не виден в каталоге и отдаёт 404 по прямому URL."""
        response = self.client.get(reverse("catalog:product_list"))
        self.assertContains(response, self.part_pads.name)
        self.assertNotContains(response, self.part_hidden.name)

        resp_detail = self.client.get(self.part_hidden.get_absolute_url())
        self.assertEqual(resp_detail.status_code, 404)

    def test_category_filter(self):
        """Фильтрация деталей по выбранной категории."""
        response = self.client.get(self.cat_filters.get_absolute_url())
        self.assertContains(response, self.part_filter.name)
        self.assertNotContains(response, self.part_pads.name)

    def test_search_case_insensitive(self):
        """Поиск деталей без учёта регистра символов (включая кириллицу)."""
        response = self.client.get(reverse("catalog:product_list"), {"q": "КОЛОДКИ"})
        self.assertContains(response, self.part_pads.name)
        self.assertNotContains(response, self.part_filter.name)

    def test_price_must_be_positive_constraint(self):
        """Ограничение базы данных: цена детали обязана быть строго больше нуля."""
        with self.assertRaises(IntegrityError):
            Product.objects.create(
                category=self.cat_brakes,
                manufacturer=self.mf_brembo,
                sku="FREE-01",
                name="Бесплатная деталь",
                slug="free-01",
                price=Decimal("0.00"),
            )

    def test_carmodel_year_constraint(self):
        """Ограничение базы данных: год окончания выпуска авто >= года начала."""
        with self.assertRaises(IntegrityError):
            CarModel.objects.create(
                brand=self.brand_toyota,
                name="InvalidModel",
                year_from=2020,
                year_to=2010,
            )

    def test_domain_garage_compatibility_rule(self):
        """Бизнес-правило Д11: проверка совместимости запчасти с гаражом покупателя."""
        # У покупателя в гараже Toyota Camry 2018 (в диапазоне 2015-2022)
        Garage.objects.create(user=self.buyer, car_model=self.model_camry, year=2018)
        self.assertTrue(self.part_pads.is_compatible_with_garage(self.buyer))
        self.assertFalse(self.part_filter.is_compatible_with_garage(self.buyer))

    def test_garage_filter_in_catalog(self):
        """Фильтрация каталога по автомобилю из гаража."""
        garage_car = Garage.objects.create(user=self.buyer, car_model=self.model_camry, year=2018)
        self.client.force_login(self.buyer)

        response = self.client.get(reverse("catalog:product_list"), {"garage": garage_car.id})
        self.assertContains(response, self.part_pads.name)
        self.assertNotContains(response, self.part_filter.name)
