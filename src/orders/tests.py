from django.contrib.auth import get_user_model
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from catalog.models import Category, Product

from .models import Order


class OrderSecurityTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.owner = user_model.objects.create_user(username="propietaria", password="prueba-segura-123")
        self.other = user_model.objects.create_user(username="otra", password="prueba-segura-123")
        category = Category.objects.create(name="Accesorios")
        self.product = Product.objects.create(
            category=category,
            name="Cuaderno",
            description="",
            price="18.00",
            stock=5,
            image="products/test.png",
        )

    def authorize(self, user):
        token = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_orders_require_jwt(self):
        self.assertEqual(self.client.get("/api/orders/").status_code, 401)
        self.assertEqual(self.client.post("/api/orders/", {"items": []}, format="json").status_code, 401)

    def test_authenticated_user_can_list_orders(self):
        self.authorize(self.owner)
        self.assertEqual(self.client.get("/api/orders/").status_code, 200)

    def test_legacy_permanent_token_is_not_accepted_for_orders(self):
        token, _ = Token.objects.get_or_create(user=self.owner)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
        self.assertEqual(self.client.get("/api/orders/").status_code, 401)

    def test_order_owner_filter_prevents_idor(self):
        order = Order.objects.create(user=self.other)
        self.authorize(self.owner)
        self.assertEqual(self.client.get(f"/api/orders/{order.pk}/").status_code, 404)

    def test_server_calculates_total_from_database_prices(self):
        self.authorize(self.owner)
        response = self.client.post(
            "/api/orders/",
            {"items": [{"product_id": self.product.pk, "quantity": 2}], "total": "0.01"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(str(response.data["total"]), "36.00")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)
