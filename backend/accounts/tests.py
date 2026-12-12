from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class MobileJwtAuthTests(APITestCase):
    def setUp(self):
        self.username = "mobile_buyer"
        self.password = "StrongPass123!"
        self.user = User.objects.create_user(
            username=self.username,
            password=self.password,
            email="mobile@example.com",
        )
        self.token_url = reverse("token_obtain_pair")
        self.refresh_url = reverse("token_refresh")

    def test_web_login_hides_refresh_from_json(self):
        response = self.client.post(
            self.token_url,
            {"username": self.username, "password": self.password},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertNotIn("refresh", response.data)
        self.assertIn("veloce_refresh", response.cookies)

    def test_mobile_login_and_refresh_return_tokens_in_json(self):
        login_response = self.client.post(
            self.token_url,
            {"username": self.username, "password": self.password},
            format="json",
            HTTP_X_CLIENT_TYPE="mobile",
        )
        self.assertEqual(login_response.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_response.data)
        self.assertIn("refresh", login_response.data)

        refresh_response = self.client.post(
            self.refresh_url,
            {"refresh": login_response.data["refresh"]},
            format="json",
            HTTP_X_CLIENT_TYPE="mobile",
        )
        self.assertEqual(refresh_response.status_code, status.HTTP_200_OK)
        self.assertIn("access", refresh_response.data)
