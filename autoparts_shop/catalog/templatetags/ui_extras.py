from django import template

register = template.Library()


@register.filter
def render_field(bf):
    """Стилизация полей форм Django с добавлением классов ошибок и ARIA-атрибутов."""
    attrs = {}
    base = bf.field.widget.attrs.get("class", "")
    if bf.errors:
        attrs["class"] = (base + " is-invalid").strip()
        attrs["aria-invalid"] = "true"
        attrs["aria-describedby"] = f"{bf.auto_id}_error"
    elif "form-control" not in base and "form-select" not in base and "form-check-input" not in base:
        # Если базовый класс не был задан
        attrs["class"] = (base + " form-control").strip()
    return bf.as_widget(attrs=attrs)
