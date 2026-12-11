from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404, redirect
from django.views.decorators.http import require_POST
from catalog.models import Product
from orders.models import Order
from .forms import ReviewForm
from .models import Review


@login_required
@require_POST
def add_review(request, product_id):
    product = get_object_or_404(Product, pk=product_id, is_active=True)

    # Правило М1: Оставить отзыв может только покупатель с выполненным заказом с этим товаром
    has_purchased = Order.objects.filter(
        user=request.user,
        status=Order.Status.DONE,
        items__product=product,
    ).exists()

    if not has_purchased:
        messages.error(
            request, "Вы можете оставить отзыв только на товар, полученный в выполненном заказе."
        )
        return redirect(product)

    # Правило М1: Один отзыв на товар от одного покупателя
    if Review.objects.filter(product=product, author=request.user).exists():
        messages.warning(request, "Вы уже оставили отзыв на эту запчасть.")
        return redirect(product)

    form = ReviewForm(request.POST)
    if form.is_valid():
        review = form.save(commit=False)
        review.product = product
        review.author = request.user
        review.is_approved = False  # Премодерация менеджером
        review.save()
        messages.success(
            request, "Спасибо за отзыв! Он появится на сайте после проверки менеджером."
        )
    else:
        messages.error(request, "Пожалуйста, проверьте правильность заполнения отзыва.")

    return redirect(product)
