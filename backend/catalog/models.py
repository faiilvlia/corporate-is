from decimal import Decimal
from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.urls import reverse


ACCENT_RGB = {
    "emerald": "20,107,66",
    "ruby": "164,11,64",
    "sapphire": "36,75,138",
    "topaz": "212,155,39",
    "diamond": "91,109,130",
}


class Category(models.Model):
    name = models.CharField("Название категории", max_length=120, unique=True)
    slug = models.SlugField("Адрес (slug)", max_length=120, unique=True)
    description = models.TextField("Описание", blank=True)
    accent = models.CharField(
        "Цветовой акцент",
        max_length=10,
        blank=True,
        choices=[(k, k) for k in ACCENT_RGB],
    )
    hero_image = models.CharField(
        "Изображение для промо",
        max_length=120,
        blank=True,
        help_text="static-путь, напр. img/hero/part-engine.webp",
    )
    home_order = models.PositiveSmallIntegerField(
        "Порядок на главной",
        default=0,
        help_text="0 = не показывать на главной",
    )

    class Meta:
        verbose_name = "категория запчастей"
        verbose_name_plural = "категории запчастей"
        ordering = ["name"]

    def __str__(self):
        return self.name

    def get_absolute_url(self):
        return reverse("catalog:product_list_by_category", args=[self.slug])

    @property
    def accent_rgb(self) -> str:
        return ACCENT_RGB.get(self.accent, ACCENT_RGB["diamond"])


class Manufacturer(models.Model):
    name = models.CharField("Производитель", max_length=120, unique=True)
    country = models.CharField("Страна производства", max_length=100, blank=True)

    class Meta:
        verbose_name = "производитель запчастей"
        verbose_name_plural = "производители запчастей"
        ordering = ["name"]

    def __str__(self):
        return self.name


class CarBrand(models.Model):
    name = models.CharField("Марка авто", max_length=100, unique=True)

    class Meta:
        verbose_name = "марка автомобиля"
        verbose_name_plural = "марки автомобилей"
        ordering = ["name"]

    def __str__(self):
        return self.name


class CarModel(models.Model):
    brand = models.ForeignKey(
        CarBrand,
        verbose_name="Марка",
        on_delete=models.CASCADE,
        related_name="models",
    )
    name = models.CharField("Модель авто", max_length=100)
    year_from = models.PositiveIntegerField("Год начала выпуска", default=2000)
    year_to = models.PositiveIntegerField("Год окончания выпуска", default=2026)

    class Meta:
        verbose_name = "модель автомобиля"
        verbose_name_plural = "модели автомобилей"
        ordering = ["brand__name", "name"]
        unique_together = ("brand", "name", "year_from", "year_to")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(year_to__gte=models.F("year_from")),
                name="carmodel_year_valid",
            )
        ]

    def __str__(self):
        return f"{self.brand.name} {self.name} ({self.year_from}–{self.year_to})"


class Product(models.Model):
    category = models.ForeignKey(
        Category,
        verbose_name="Категория",
        on_delete=models.PROTECT,
        related_name="products",
    )
    manufacturer = models.ForeignKey(
        Manufacturer,
        verbose_name="Производитель",
        on_delete=models.PROTECT,
        related_name="products",
    )
    sku = models.CharField("Артикул / Код детали", max_length=60, unique=True)
    oem_number = models.CharField("OEM-номер", max_length=60, blank=True)
    name = models.CharField("Название запчасти", max_length=220)
    slug = models.SlugField("Адрес (slug)", max_length=220, unique=True)
    description = models.TextField("Характеристики и описание", blank=True)
    price = models.DecimalField(
        "Цена, ₽",
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    stock = models.PositiveIntegerField("Остаток на складе", default=0)
    image = models.ImageField("Фото детали", upload_to="products/", blank=True)
    is_active = models.BooleanField("Показывать в каталоге", default=True)
    compatible_models = models.ManyToManyField(
        CarModel,
        verbose_name="Совместимые автомобили",
        related_name="parts",
        blank=True,
    )
    search_index = models.TextField(editable=False, blank=True)
    created_at = models.DateTimeField("Добавлен", auto_now_add=True)
    updated_at = models.DateTimeField("Изменён", auto_now=True)

    class Meta:
        verbose_name = "автозапчасть"
        verbose_name_plural = "автозапчасти"
        ordering = ["name"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(price__gt=0),
                name="product_price_positive",
            ),
        ]

    def __str__(self):
        return f"{self.name} [{self.sku}]"

    def save(self, *args, **kwargs):
        self.search_index = f"{self.name} {self.sku} {self.oem_number} {self.description} {self.manufacturer.name if self.manufacturer_id else ''}".lower()
        super().save(*args, **kwargs)

    def get_absolute_url(self):
        return reverse("catalog:product_detail", args=[self.slug])

    @property
    def in_stock(self):
        return self.stock > 0

    def is_compatible_with_garage(self, user):
        """Проверяет, подходит ли запчасть хотя бы к одной машине из гаража пользователя."""
        if not user or not user.is_authenticated:
            return True
        user_cars = user.garage_cars.all()
        if not user_cars.exists():
            return True
        for car in user_cars:
            if self.compatible_models.filter(
                id=car.car_model_id,
                year_from__lte=car.year,
                year_to__gte=car.year,
            ).exists():
                return True
        return False


class Garage(models.Model):
    """Гараж покупателя: сохранённые автомобили (правило Д11)."""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="Покупатель",
        on_delete=models.CASCADE,
        related_name="garage_cars",
    )
    car_model = models.ForeignKey(
        CarModel,
        verbose_name="Автомобиль",
        on_delete=models.CASCADE,
        related_name="in_garages",
    )
    year = models.PositiveIntegerField("Год выпуска авто")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "автомобиль в гараже"
        verbose_name_plural = "гараж покупателей"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "car_model", "year"],
                name="unique_user_car",
            )
        ]

    def __str__(self):
        return f"{self.car_model.brand.name} {self.car_model.name} ({self.year})"
