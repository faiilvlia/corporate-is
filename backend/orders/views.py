from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST
from cart.cart import Cart
from .forms import OrderForm
from .services import OutOfStockError, cancel_order, place_order


@login_required
def checkout(request):
    cart = Cart(request)
    lines = cart.lines()
    if not lines:
        messages.info(request, "Ваша корзина пуста.")
        return redirect("cart:detail")

    # Предупреждение о несовместимости с гаражом (Бизнес-правило Д11)
    incompatible = []
    if request.user.garage_cars.exists():
        for line in lines:
            if not line.product.is_compatible_with_garage(request.user):
                incompatible.append(line.product.name)

    if request.method == "POST":
        form = OrderForm(request.POST)
        if form.is_valid():
            try:
                order = place_order(request.user, form.cleaned_data, lines)
            except OutOfStockError as error:
                messages.error(request, str(error))
                return redirect("cart:detail")

            cart.clear()
            messages.success(request, f"Заказ №{order.pk} успешно оформлен! Спасибо за покупку.")
            return redirect(order)
    else:
        user = request.user
        full_name = f"{user.first_name} {user.last_name}".strip() or user.username
        form = OrderForm(initial={"full_name": full_name, "phone": getattr(user, "phone", "")})

    context = {
        "form": form,
        "lines": lines,
        "total": sum(line.total for line in lines),
        "incompatible_parts": incompatible,
    }
    return render(request, "orders/checkout.html", context)


@login_required
def order_list(request):
    orders = request.user.orders.prefetch_related("items__product")
    return render(request, "orders/order_list.html", {"orders": orders})


@login_required
def order_detail(request, pk):
    order = get_object_or_404(
        request.user.orders.prefetch_related("items__product__manufacturer"), pk=pk
    )
    return render(request, "orders/order_detail.html", {"order": order})


@login_required
@require_POST
def order_cancel(request, pk):
    order = get_object_or_404(request.user.orders, pk=pk)
    if order.can_be_cancelled:
        cancel_order(order)
        messages.success(request, f"Заказ №{order.pk} отменён, товары возвращены на склад.")
    else:
        messages.error(
            request, f"Заказ в статусе «{order.get_status_display()}» отменить нельзя."
        )
    return redirect(order)
