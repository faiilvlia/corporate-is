from decimal import Decimal
from django.utils.text import slugify
from rest_framework import serializers
from reviews.models import Review
from .models import CarBrand, CarModel, Category, Garage, Manufacturer, Product


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "accent", "accent_rgb"]


class ManufacturerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Manufacturer
        fields = ["id", "name", "country"]


class CarBrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = CarBrand
        fields = ["id", "name"]


class CarModelSerializer(serializers.ModelSerializer):
    brand_name = serializers.CharField(source="brand.name", read_only=True)
    car_key = serializers.SerializerMethodField()

    class Meta:
        model = CarModel
        fields = ["id", "brand", "brand_name", "name", "year_from", "year_to", "car_key"]

    def get_car_key(self, obj) -> str:
        return f"{obj.brand.name}_{obj.name}"


class GarageSerializer(serializers.ModelSerializer):
    car_model_id = serializers.PrimaryKeyRelatedField(
        queryset=CarModel.objects.select_related("brand"),
        source="car_model",
    )
    brand = serializers.CharField(source="car_model.brand.name", read_only=True)
    model = serializers.CharField(source="car_model.name", read_only=True)
    car_key = serializers.SerializerMethodField()
    year_from = serializers.IntegerField(source="car_model.year_from", read_only=True)
    year_to = serializers.IntegerField(source="car_model.year_to", read_only=True)

    class Meta:
        model = Garage
        fields = [
            "id",
            "car_model_id",
            "brand",
            "model",
            "year",
            "year_from",
            "year_to",
            "car_key",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_car_key(self, obj) -> str:
        return f"{obj.car_model.brand.name}_{obj.car_model.name}"

    def validate(self, attrs):
        car_model = attrs["car_model"]
        year = attrs["year"]
        if not (car_model.year_from <= year <= car_model.year_to):
            raise serializers.ValidationError(
                {
                    "year": (
                        f"Для {car_model.brand.name} {car_model.name} допустимы годы выпуска "
                        f"с {car_model.year_from} по {car_model.year_to}."
                    )
                }
            )
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            if Garage.objects.filter(
                user=request.user, car_model=car_model, year=year
            ).exists():
                raise serializers.ValidationError(
                    {"detail": "Этот автомобиль уже добавлен в ваш гараж."}
                )
        return attrs


class ReviewSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(source="author.username", read_only=True)

    class Meta:
        model = Review
        fields = ["id", "author_username", "rating", "text", "created_at"]
        read_only_fields = ["id", "author_username", "created_at"]


class ProductSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source="name")
    category = serializers.CharField(source="category.name")
    category_slug = serializers.CharField(source="category.slug")
    category_id = serializers.IntegerField(source="category.id", read_only=True)
    manufacturer = serializers.CharField(source="manufacturer.name")
    manufacturer_id = serializers.IntegerField(source="manufacturer.id", read_only=True)
    avg_rating = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()
    can_review = serializers.SerializerMethodField()
    compat = serializers.SerializerMethodField()
    compatible_model_ids = serializers.PrimaryKeyRelatedField(
        source="compatible_models",
        many=True,
        read_only=True,
    )

    class Meta:
        model = Product
        fields = [
            "id",
            "title",
            "slug",
            "sku",
            "oem_number",
            "category",
            "category_slug",
            "category_id",
            "manufacturer",
            "manufacturer_id",
            "description",
            "price",
            "stock",
            "image",
            "is_active",
            "avg_rating",
            "reviews_count",
            "can_review",
            "compat",
            "compatible_model_ids",
        ]

    def get_avg_rating(self, obj) -> float | None:
        val = getattr(obj, "avg_rating", None)
        if val is None:
            return None
        return round(float(val), 1)

    def get_reviews_count(self, obj) -> int:
        val = getattr(obj, "reviews_count", None)
        if val is not None:
            return int(val)
        return obj.reviews.filter(is_approved=True).count()

    def get_can_review(self, obj) -> bool:
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        from orders.models import Order

        has_done_order = Order.objects.filter(
            user=request.user,
            status=Order.Status.DONE,
            items__product=obj,
        ).exists()
        if not has_done_order:
            return False
        return not Review.objects.filter(product=obj, author=request.user).exists()

    def get_compat(self, obj) -> list[str]:
        return [f"{m.brand.name}_{m.name}" for m in obj.compatible_models.all()]


class ManagerProductWriteSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source="name", max_length=220)
    slug = serializers.SlugField(max_length=220, required=False, allow_blank=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source="category"
    )
    manufacturer_id = serializers.PrimaryKeyRelatedField(
        queryset=Manufacturer.objects.all(), source="manufacturer"
    )
    compatible_model_ids = serializers.PrimaryKeyRelatedField(
        queryset=CarModel.objects.all(),
        source="compatible_models",
        many=True,
        required=False,
    )
    price = serializers.DecimalField(
        max_digits=10, decimal_places=2, min_value=Decimal("0.01")
    )
    stock = serializers.IntegerField(min_value=0)
    image = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "title",
            "slug",
            "sku",
            "oem_number",
            "category_id",
            "manufacturer_id",
            "description",
            "price",
            "stock",
            "image",
            "is_active",
            "compatible_model_ids",
        ]

    def _build_unique_slug(self, base_value, instance=None):
        base = slugify(base_value) or "part"
        candidate = base
        idx = 1
        qs = Product.objects.all()
        if instance is not None:
            qs = qs.exclude(pk=instance.pk)
        while qs.filter(slug=candidate).exists():
            idx += 1
            candidate = f"{base}-{idx}"
        return candidate

    def create(self, validated_data):
        compat = validated_data.pop("compatible_models", [])
        if not validated_data.get("slug"):
            validated_data["slug"] = self._build_unique_slug(
                validated_data.get("sku") or validated_data.get("name", "")
            )
        product = Product.objects.create(**validated_data)
        if compat:
            product.compatible_models.set(compat)
        return product

    def update(self, instance, validated_data):
        compat = validated_data.pop("compatible_models", None)
        if "slug" in validated_data and not validated_data["slug"]:
            validated_data["slug"] = self._build_unique_slug(
                validated_data.get("sku", instance.sku), instance=instance
            )
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if compat is not None:
            instance.compatible_models.set(compat)
        return instance

    def to_representation(self, instance):
        return ProductSerializer(instance, context=self.context).data


class ManagerReviewSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(source="author.username", read_only=True)
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_title = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id",
            "product_id",
            "product_title",
            "product_sku",
            "author_username",
            "rating",
            "text",
            "is_approved",
            "created_at",
        ]

