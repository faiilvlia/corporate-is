from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from .models import User
from .permissions import is_manager_user


class UserSerializer(serializers.ModelSerializer):
    is_manager = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "phone",
            "is_manager",
            "role",
        ]
        read_only_fields = ["id", "username", "is_manager", "role"]

    def get_is_manager(self, obj) -> bool:
        return is_manager_user(obj)

    def get_role(self, obj) -> str:
        return "manager" if is_manager_user(obj) else "customer"


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "phone", "password"]

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as error:
            raise serializers.ValidationError(list(error.messages))
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)
