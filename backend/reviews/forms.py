from django import forms
from config.forms import BootstrapFormMixin
from .models import Review


class ReviewForm(BootstrapFormMixin, forms.ModelForm):
    class Meta:
        model = Review
        fields = ["rating", "text"]
        widgets = {
            "text": forms.Textarea(attrs={"rows": 4, "placeholder": "Поделитесь впечатлением о качестве запчасти..."}),
        }
