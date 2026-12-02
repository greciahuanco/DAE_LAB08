from datetime import timedelta

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken


class JwtSessionTests(APITestCase):
    def setUp(self):
        self.password = "prueba-segura-123"
        self.user = get_user_model().objects.create_user(
            username="cliente",
            password=self.password,
            is_staff=False,
        )

    def login(self):
        return self.client.post(
            "/api/auth/token/",
            {"username": self.user.username, "password": self.password},
            format="json",
        )

    def test_login_returns_short_lived_access_refresh_and_identity(self):
        response = self.login()
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["username"], "cliente")
        token = AccessToken(response.data["access"])
        lifetime = token["exp"] - token["iat"]
        self.assertLessEqual(lifetime, api_settings.ACCESS_TOKEN_LIFETIME.total_seconds())
        self.assertGreater(lifetime, 0)

    def test_refresh_rotates_and_blacklists_the_previous_refresh_token(self):
        refresh = self.login().data["refresh"]
        response = self.client.post("/api/auth/token/refresh/", {"refresh": refresh}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertNotEqual(response.data["refresh"], refresh)
        old_refresh = self.client.post("/api/auth/token/refresh/", {"refresh": refresh}, format="json")
        self.assertEqual(old_refresh.status_code, 401)

    def test_logout_blacklists_refresh_token(self):
        refresh = self.login().data["refresh"]
        response = self.client.post("/api/auth/logout/", {"refresh": refresh}, format="json")
        self.assertEqual(response.status_code, 200)
        reuse = self.client.post("/api/auth/token/refresh/", {"refresh": refresh}, format="json")
        self.assertEqual(reuse.status_code, 401)

    def test_wrong_credentials_do_not_issue_tokens(self):
        response = self.client.post(
            "/api/auth/token/",
            {"username": self.user.username, "password": "incorrecta"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)
        self.assertNotIn("access", response.data)

    def test_expired_access_token_is_rejected_and_refresh_is_available(self):
        refresh = RefreshToken.for_user(self.user)
        access = refresh.access_token
        access.set_exp(lifetime=timedelta(seconds=-1))
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        rejected = self.client.get("/api/orders/")
        self.assertEqual(rejected.status_code, 401)
        renewed = self.client.post(
            "/api/auth/token/refresh/",
            {"refresh": str(refresh)},
            format="json",
        )
        self.assertEqual(renewed.status_code, 200)
        self.assertIn("access", renewed.data)
