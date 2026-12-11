from rest_framework.permissions import BasePermission


def is_manager_user(user) -> bool:
    """Проверяет, относится ли пользователь к персоналу (суперпользователь или группа «Менеджеры»)."""
    return bool(
        user
        and user.is_authenticated
        and (user.is_superuser or user.groups.filter(name="Менеджеры").exists())
    )


class IsManager(BasePermission):
    """Доступ только для группы «Менеджеры» и администраторов."""

    message = "Доступ разрешён только сотрудникам (менеджерам и администраторам)."

    def has_permission(self, request, view):
        return is_manager_user(request.user)
