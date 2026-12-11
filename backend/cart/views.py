from django.contrib import messages
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST
from catalog.context_processors import user_garage
from catalog.models import Product
from .cart import Cart
from .forms import CartAddForm


@require_POST
def cart_add(request, product_id):
    product = get_object_or_404(Product, pk=product_id, is_active=True)
    is_ajax = request.headers.get("x-requested-with") == "XMLHttpRequest"
    form = CartAddForm(request.POST)
    if not form.is_valid():
        if is_ajax:
            return JsonResponse({"ok": False, "message": "Укажите количество от 1 до 99."}, status=400)
        messages.error(request, "Укажите количество от 1 до 99.")
        return redirect(product)

    cart = Cart(request)
    quantity = form.cleaned_data["quantity"]
    replace = form.cleaned_data["replace"]
    requested = quantity if replace else cart.get_quantity(product) + quantity
    in_cart = cart.add(product, quantity, replace=replace)
    cart_count = len(cart)

    if in_cart == 0:
        msg = f"Запчасти «{product.name}» нет в наличии."
        if is_ajax:
            return JsonResponse({"ok": False, "message": msg}, status=400)
        messages.error(request, msg)
    elif in_cart < requested:
        msg = f"На складе доступно только {product.stock} шт. детали «{product.name}»."
        if is_ajax:
            return JsonResponse({"ok": True, "cart_count": cart_count, "message": msg})
        messages.warning(request, msg)
    else:
        msg = f"«{product.name}» добавлен в корзину ({in_cart} шт.)."
        if is_ajax:
            return JsonResponse({"ok": True, "cart_count": cart_count, "message": msg})
        messages.success(request, msg)
    return redirect("cart:detail")


@require_POST
def cart_remove(request, product_id):
    product = get_object_or_404(Product, pk=product_id)
    Cart(request).remove(product)
    messages.info(request, f"«{product.name}» удалён из корзины.")
    return redirect("cart:detail")


def cart_detail(request):
    cart = Cart(request)
    lines = cart.lines()

    # Проверка совместимости с гаражом для предупреждения
    garage_info = user_garage(request)
    my_garage_cars = garage_info["my_garage_cars"]
    incompatible_parts = []
    if my_garage_cars:
        for line in lines:
            compatible = False
            for car in my_garage_cars:
                if line.product.compatible_models.filter(
                    id=car.car_model_id,
                    year_from__lte=car.year,
                    year_to__gte=car.year,
                ).exists():
                    compatible = True
                    break
            if not compatible:
                incompatible_parts.append(line.product)

    context = {
        "lines": lines,
        "total": sum(line.total for line in lines),
        "incompatible_parts": incompatible_parts,
    }
    return render(request, "cart/detail.html", context)
