from django.contrib import admin
from .models import CarBrand, CarModel, Category, Garage, Manufacturer, Product


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Manufacturer)
class ManufacturerAdmin(admin.ModelAdmin):
    list_display = ("name", "country")
    search_fields = ("name", "country")


@admin.register(CarBrand)
class CarBrandAdmin(admin.ModelAdmin):
    list_display = ("name",)
    search_fields = ("name",)


@admin.register(CarModel)
class CarModelAdmin(admin.ModelAdmin):
    list_display = ("brand", "name", "year_from", "year_to")
    list_filter = ("brand",)
    search_fields = ("name", "brand__name")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("sku", "name", "category", "manufacturer", "price", "stock", "is_active")
    list_editable = ("price", "stock", "is_active")
    list_filter = ("is_active", "category", "manufacturer")
    search_fields = ("name", "sku", "description")
    prepopulated_fields = {"slug": ("name",)}
    filter_horizontal = ("compatible_models",)
    list_select_related = ("category", "manufacturer")


@admin.register(Garage)
class GarageAdmin(admin.ModelAdmin):
    list_display = ("user", "car_model", "year", "created_at")
    list_filter = ("year", "car_model__brand")
    search_fields = ("user__username", "car_model__name")
