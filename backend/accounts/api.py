from django.conf import settings
from django.urls import path
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiExample, extend_schema, extend_schema_view
from rest_framework import generics, permissions, serializers as drf_serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .serializers import RegisterSerializer, UserSerializer

REFRESH_COOKIE_NAME = "veloce_refresh"
REFRESH_COOKIE_PATH = "/api/auth/"
REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60


def set_refresh_cookie(response, refresh_token):
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=REFRESH_COOKIE_MAX_AGE,
        httponly=True,
        samesite="Lax",
        secure=not settings.DEBUG,
        path=REFRESH_COOKIE_PATH,
    )


def is_mobile_client(request) -> bool:
    return request.headers.get("X-Client-Type", "").strip().lower() == "mobile"


@extend_schema(
    tags=["Аутентификация"],
    summary="Вход по логину и паролю (JWT)",
    description=(
        "Возвращает access-токен в теле ответа и устанавливает refresh-токен в HttpOnly cookie. "
        "Для мобильных клиентов (заголовок X-Client-Type: mobile) также возвращает refresh в JSON."
    ),
    examples=[
        OpenApiExample(
            "Вход покупателя",
            value={"username": "buyer", "password": "buyer123"},
            request_only=True,
        )
    ],
)
class CookieTokenObtainPairView(TokenObtainPairView):
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == status.HTTP_200_OK and "refresh" in response.data:
            if is_mobile_client(request):
                set_refresh_cookie(response, response.data["refresh"])
            else:
                refresh_token = response.data.pop("refresh")
                set_refresh_cookie(response, refresh_token)
        return response


@extend_schema(
    tags=["Аутентификация"],
    summary="Обновление access-токена",
    description=(
        "Обновляет access-токен по HttpOnly cookie или переданному refresh-токену. "
        "Для мобильных клиентов (X-Client-Type: mobile) возвращает обновлённый refresh в JSON."
    ),
)
class CookieTokenRefreshView(TokenRefreshView):
    def post(self, request, *args, **kwargs):
        refresh_token = request.COOKIES.get(REFRESH_COOKIE_NAME) or request.data.get("refresh")
        if not refresh_token:
            return Response(
                {"detail": "Refresh token отсутствует."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = self.get_serializer(data={"refresh": refresh_token})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as error:
            raise InvalidToken(error.args[0])

        data = dict(serializer.validated_data)
        rotated_refresh = data.pop("refresh", None)
        if rotated_refresh and is_mobile_client(request):
            data["refresh"] = rotated_refresh
        response = Response(data, status=status.HTTP_200_OK)
        if rotated_refresh:
            set_refresh_cookie(response, rotated_refresh)
        return response


class LogoutResponseSerializer(drf_serializers.Serializer):
    detail = drf_serializers.CharField()


@extend_schema(
    tags=["Аутентификация"],
    summary="Выход из системы",
    description="Удаляет HttpOnly cookie с refresh-токеном.",
    request=None,
    responses={200: LogoutResponseSerializer},
)
class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    serializer_class = LogoutResponseSerializer

    def post(self, request):
        response = Response({"detail": "Выход выполнен."}, status=status.HTTP_200_OK)
        response.delete_cookie(REFRESH_COOKIE_NAME, path=REFRESH_COOKIE_PATH)
        return response


@extend_schema(
    tags=["Аутентификация"],
    summary="Регистрация покупателя",
    description="Создаёт нового пользователя с ролью покупателя и проверяет сложность пароля.",
)
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


@extend_schema_view(
    get=extend_schema(
        tags=["Аутентификация"],
        summary="Текущий пользователь и его роль",
        description="Возвращает данные профиля, включая флаг is_manager и role.",
    ),
    patch=extend_schema(
        tags=["Аутентификация"],
        summary="Частичное обновление профиля",
    ),
    put=extend_schema(
        tags=["Аутентификация"],
        summary="Обновление профиля",
    ),
)
class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


urlpatterns = [
    path("register/", RegisterView.as_view(), name="api_register"),
    path("token/", CookieTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", CookieTokenRefreshView.as_view(), name="token_refresh"),
    path("logout/", LogoutView.as_view(), name="api_logout"),
    path("me/", MeView.as_view(), name="api_me"),
]
