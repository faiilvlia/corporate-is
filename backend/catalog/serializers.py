from rest_framework import serializers
from reviews.models import Review
from .models import Category, Manufacturer, Product


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "accent", "accent_rgb"]


class ManufacturerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Manufacturer
        fields = ["id", "name", "country"]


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
    manufacturer = serializers.CharField(source="manufacturer.name")
    avg_rating = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()
    compat = serializers.SerializerMethodField()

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
            "manufacturer",
            "description",
            "price",
            "stock",
            "image",
            "avg_rating",
            "reviews_count",
            "compat",
        ]

    def get_avg_rating(self, obj):
        val = getattr(obj, "avg_rating", None)
        if val is None:
            return None
        return round(float(val), 1)

    def get_reviews_count(self, obj):
        val = getattr(obj, "reviews_count", None)
        if val is not None:
            return int(val)
        return obj.reviews.filter(is_approved=True).count()

    def get_compat(self, obj):
        return [f"{m.brand.name}_{m.name}" for m in obj.compatible_models.all()]
