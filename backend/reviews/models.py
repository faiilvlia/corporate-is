from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from catalog.models import Product


class Review(models.Model):
    product = models.ForeignKey(
        Product,
        verbose_name="Запчасть",
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="Автор отзыва",
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    rating = models.PositiveSmallIntegerField(
        "Оценка",
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        choices=[(i, f"{i} звёзд") for i in range(1, 6)],
        default=5,
    )
    text = models.TextField("Текст отзыва")
    is_approved = models.BooleanField("Одобрен менеджером", default=False)
    created_at = models.DateTimeField("Дата отзыва", auto_now_add=True)

    class Meta:
        verbose_name = "отзыв о товаре"
        verbose_name_plural = "отзывы о товарах"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "author"],
                name="unique_product_user_review",
            )
        ]

    def __str__(self):
        return f"Отзыв от {self.author.username} на {self.product.name} ({self.rating}/5)"
