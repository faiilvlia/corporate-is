from django.conf import settings
from .models import CarBrand, CarModel, Category, Garage


def categories(request):
    """Список категорий автозапчастей для верхнего меню."""
    return {"nav_categories": Category.objects.all()}


class SessionGarageCar:
    """Виртуальный объект автомобиля в гараже гостя с тем же интерфейсом, что и модель Garage."""
    def __init__(self, id, car_model, year):
        self.id = str(id)
        self.car_model = car_model
        self.car_model_id = car_model.id if car_model else None
        self.year = int(year)

    def __str__(self):
        if self.car_model:
            return f"{self.car_model.brand.name} {self.car_model.name} ({self.year})"
        return f"Автомобиль ({self.year})"


def user_garage(request):
    """Список автомобилей в гараже (авторизованного пользователя или в сессии гостя) и активный авто."""
    selected_car_id = request.session.get("selected_garage_car_id")
    selected_car_id_str = str(selected_car_id) if selected_car_id is not None else None

    if request.user.is_authenticated:
        # Если в сессии гостя были добавлены авто до авторизации — переносим их в базу
        guest_cars = request.session.pop("session_garage", [])
        for gc in guest_cars:
            try:
                Garage.objects.get_or_create(
                    user=request.user,
                    car_model_id=gc.get("car_model_id"),
                    year=gc.get("year"),
                )
            except Exception:
                pass

        garage_cars = list(request.user.garage_cars.select_related("car_model__brand"))
        selected_car = None
        if selected_car_id_str:
            for c in garage_cars:
                if str(c.id) == selected_car_id_str:
                    selected_car = c
                    break
        return {
            "my_garage_cars": garage_cars,
            "selected_garage_car": selected_car,
            "garage_brands": CarBrand.objects.prefetch_related("models").all(),
        }

    # Для неавторизованного гостя — извлекаем из сессии
    raw_list = request.session.get("session_garage", [])
    model_ids = [item.get("car_model_id") for item in raw_list if item.get("car_model_id")]
    models_dict = {
        m.id: m for m in CarModel.objects.filter(id__in=model_ids).select_related("brand")
    }

    session_cars = []
    selected_car = None
    for item in raw_list:
        m_id = item.get("car_model_id")
        m_obj = models_dict.get(m_id)
        c_item = SessionGarageCar(item.get("id"), m_obj, item.get("year", 2020))
        session_cars.append(c_item)
        if selected_car_id_str and str(c_item.id) == selected_car_id_str:
            selected_car = c_item

    return {
        "my_garage_cars": session_cars,
        "selected_garage_car": selected_car,
        "garage_brands": CarBrand.objects.prefetch_related("models").all(),
    }


def demo_mode(request):
    """Флаг показа демо-профилей (только для защиты/демо)."""
    return {"DEMO_MODE": getattr(settings, "DEMO_MODE", False)}
