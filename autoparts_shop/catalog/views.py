import uuid
from django.contrib import messages
from django.core.paginator import Paginator
from django.db.models import Avg, Count, Q
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from .context_processors import user_garage
from .models import CarBrand, CarModel, Category, Garage, Manufacturer, Product

PRODUCTS_PER_PAGE = 8

SORT_OPTIONS = {
    "name": ("name", "По названию (А-Я)"),
    "cheap": ("price", "Сначала дешёвые"),
    "expensive": ("-price", "Сначала дорогие"),
    "rating": ("-avg_rating", "По рейтингу отзывов"),
    "new": ("-created_at", "Сначала новинки"),
}


def product_list(request, category_slug=None):
    category = None
    categories_list = Category.objects.all()
    brands = CarBrand.objects.all().prefetch_related("models")
    manufacturers = Manufacturer.objects.all()

    # Аннотируем средний рейтинг и количество одобренных отзывов
    products = Product.objects.filter(is_active=True).select_related(
        "category", "manufacturer"
    ).annotate(
        avg_rating=Avg("reviews__rating", filter=Q(reviews__is_approved=True)),
        reviews_count=Count("reviews", filter=Q(reviews__is_approved=True)),
    )

    if category_slug:
        category = get_object_or_404(Category, slug=category_slug)
        products = products.filter(category=category)

    # Поиск по sku, названию, oem и описанию
    query = request.GET.get("q", "").strip()
    if query:
        products = products.filter(search_index__contains=query.lower())

    # Фильтр по производителю
    manufacturer_id = request.GET.get("manufacturer")
    if manufacturer_id:
        products = products.filter(manufacturer_id=manufacturer_id)

    # Фильтр по марке / модели автомобиля
    brand_id = request.GET.get("brand")
    model_id = request.GET.get("model")
    year = request.GET.get("year")

    if model_id:
        products = products.filter(compatible_models__id=model_id)
        if year and year.isdigit():
            y = int(year)
            products = products.filter(
                compatible_models__year_from__lte=y,
                compatible_models__year_to__gte=y,
            )
    elif brand_id:
        products = products.filter(compatible_models__brand_id=brand_id)

    # Фильтр "По моему гаражу" (поддерживает и авторизованных, и гостей)
    garage_filter = request.GET.get("garage")
    active_garage_car = None
    if garage_filter:
        garage_info = user_garage(request)
        cars_list = garage_info["my_garage_cars"]
        if garage_filter == "active":
            active_garage_car = garage_info["selected_garage_car"]
        else:
            for c in cars_list:
                if str(c.id) == str(garage_filter):
                    active_garage_car = c
                    break

        if active_garage_car:
            products = products.filter(
                compatible_models__id=active_garage_car.car_model_id,
                compatible_models__year_from__lte=active_garage_car.year,
                compatible_models__year_to__gte=active_garage_car.year,
            )

    # Сортировка
    sort = request.GET.get("sort", "name")
    if sort not in SORT_OPTIONS:
        sort = "name"
    products = products.order_by(SORT_OPTIONS[sort][0])

    # Пагинация с многоточием (elided page range)
    paginator = Paginator(products.distinct(), PRODUCTS_PER_PAGE)
    page_number = request.GET.get("page")
    page = paginator.get_page(page_number)
    page_numbers = paginator.get_elided_page_range(page.number, on_each_side=1, on_ends=1)

    home_categories = Category.objects.filter(home_order__gt=0).order_by("home_order")[:5]

    context = {
        "category": category,
        "categories": categories_list,
        "home_categories": home_categories,
        "brands": brands,
        "manufacturers": manufacturers,
        "page": page,
        "page_numbers": page_numbers,
        "ellipsis": Paginator.ELLIPSIS,
        "query": query,
        "sort": sort,
        "sort_options": SORT_OPTIONS,
        "selected_brand": brand_id,
        "selected_model": model_id,
        "selected_year": year,
        "active_garage_car": active_garage_car,
    }
    return render(request, "catalog/product_list.html", context)


def product_detail(request, slug):
    product = get_object_or_404(
        Product.objects.select_related("category", "manufacturer").prefetch_related(
            "compatible_models__brand"
        ).annotate(
            avg_rating=Avg("reviews__rating", filter=Q(reviews__is_approved=True)),
            reviews_count=Count("reviews", filter=Q(reviews__is_approved=True)),
        ),
        slug=slug,
        is_active=True,
    )

    # Одобренные отзывы для этого товара
    approved_reviews = product.reviews.filter(is_approved=True).select_related("author")

    # Проверка совместимости с гаражом (пользователя или гостя)
    garage_info = user_garage(request)
    my_garage_cars = garage_info["my_garage_cars"]
    is_compatible_with_garage = True
    if my_garage_cars:
        is_compatible_with_garage = False
        for car in my_garage_cars:
            if product.compatible_models.filter(
                id=car.car_model_id,
                year_from__lte=car.year,
                year_to__gte=car.year,
            ).exists():
                is_compatible_with_garage = True
                break

    # Проверка: может ли текущий пользователь оставить отзыв (только если есть выполненный заказ)
    can_review = False
    has_reviewed = False
    if request.user.is_authenticated:
        has_reviewed = product.reviews.filter(author=request.user).exists()
        if not has_reviewed:
            from orders.models import Order
            can_review = Order.objects.filter(
                user=request.user,
                status=Order.Status.DONE,
                items__product=product,
            ).exists()

    context = {
        "product": product,
        "reviews": approved_reviews,
        "is_compatible_with_garage": is_compatible_with_garage,
        "has_garage_cars": bool(my_garage_cars),
        "can_review": can_review,
        "has_reviewed": has_reviewed,
    }
    return render(request, "catalog/product_detail.html", context)


@require_POST
def garage_add(request):
    """Добавление автомобиля в гараж (поддерживает как авторизованных пользователей, так и гостей)."""
    model_id = request.POST.get("car_model")
    year = request.POST.get("year")
    if model_id and year and year.isdigit():
        model = get_object_or_404(CarModel, id=model_id)
        y = int(year)
        if model.year_from <= y <= model.year_to:
            if request.user.is_authenticated:
                garage_car, created = Garage.objects.get_or_create(
                    user=request.user,
                    car_model=model,
                    year=y,
                )
                car_id = str(garage_car.id)
                car_label = str(garage_car)
            else:
                session_garage = request.session.get("session_garage", [])
                existing = next(
                    (c for c in session_garage if c.get("car_model_id") == model.id and c.get("year") == y),
                    None,
                )
                if not existing:
                    car_id = str(uuid.uuid4())[:8]
                    session_garage.append({
                        "id": car_id,
                        "car_model_id": model.id,
                        "year": y,
                    })
                    request.session["session_garage"] = session_garage
                    request.session.modified = True
                else:
                    car_id = str(existing["id"])
                car_label = f"{model.brand.name} {model.name} ({y})"

            request.session["selected_garage_car_id"] = car_id
            messages.success(request, f"Автомобиль {car_label} добавлен в ваш гараж!")
        else:
            messages.error(request, f"Год выпуска должен быть в диапазоне {model.year_from}–{model.year_to}.")
    else:
        messages.error(request, "Выберите корректную модель и год выпуска.")
    return redirect(request.META.get("HTTP_REFERER", "catalog:product_list"))


@require_POST
def garage_select(request, car_id):
    """Выбор текущего авто из гаража для фильтрации каталога в один клик."""
    car_id_str = str(car_id)
    request.session["selected_garage_car_id"] = car_id_str
    messages.info(request, "Активный автомобиль обновлён.")
    return redirect(f"/catalog/?garage={car_id_str}")


@require_POST
def garage_remove(request, car_id):
    """Удаление авто из гаража (БД или сессия)."""
    car_id_str = str(car_id)
    name = "Автомобиль"
    if request.user.is_authenticated:
        car = request.user.garage_cars.filter(id=car_id).first()
        if car:
            name = str(car)
            car.delete()
            messages.warning(request, f"{name} удалён из гаража.")
    else:
        session_garage = request.session.get("session_garage", [])
        before_len = len(session_garage)
        session_garage = [c for c in session_garage if str(c.get("id")) != car_id_str]
        request.session["session_garage"] = session_garage
        request.session.modified = True
        if len(session_garage) < before_len:
            messages.warning(request, "Автомобиль удалён из гаража.")

    if str(request.session.get("selected_garage_car_id")) == car_id_str:
        request.session.pop("selected_garage_car_id", None)
    return redirect(request.META.get("HTTP_REFERER", "catalog:product_list"))
