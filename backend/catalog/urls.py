from django.urls import path
from . import views

app_name = "catalog"

urlpatterns = [
    path("", views.product_list, name="product_list"),
    path("category/<slug:category_slug>/", views.product_list, name="product_list_by_category"),
    path("product/<slug:slug>/", views.product_detail, name="product_detail"),
    path("garage/add/", views.garage_add, name="garage_add"),
    path("garage/select/<int:car_id>/", views.garage_select, name="garage_select"),
    path("garage/remove/<int:car_id>/", views.garage_remove, name="garage_remove"),
]
