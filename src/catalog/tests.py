from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Category, Product


class CatalogSecurityTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Prueba")
        self.product = Product.objects.create(
            category=self.category,
            name="Producto protegido",
            description="Producto de prueba",
            price="12.50",
            stock=3,
            image="products/test.png",
        )
        user_model = get_user_model()
        self.customer = user_model.objects.create_user(username="cliente", password="prueba-segura-123")
        self.staff = user_model.objects.create_user(username="staff", password="prueba-segura-123", is_staff=True)

    def authorize(self, user):
        token = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_catalog_reads_are_public(self):
        self.assertEqual(self.client.get("/api/catalog/products/").status_code, 200)
        self.assertEqual(self.client.get("/api/catalog/categories/").status_code, 200)

    def test_catalog_writes_require_staff(self):
        self.authorize(self.customer)
        url = f"/api/catalog/products/{self.product.pk}/"
        self.assertEqual(self.client.patch(url, {"name": "Modificado"}).status_code, 403)
        self.assertEqual(self.client.delete(url).status_code, 403)
        self.assertEqual(self.client.post("/api/catalog/categories/", {"name": "Nueva"}).status_code, 403)
        self.product.refresh_from_db()
        self.assertEqual(self.product.name, "Producto protegido")

    def test_anonymous_user_cannot_write_catalog(self):
        self.assertEqual(
            self.client.patch(f"/api/catalog/products/{self.product.pk}/", {"name": "Modificado"}).status_code,
            401,
        )

    def test_staff_can_modify_catalog(self):
        self.authorize(self.staff)
        response = self.client.patch(
            f"/api/catalog/products/{self.product.pk}/",
            {"name": "Actualizado"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.product.refresh_from_db()
        self.assertEqual(self.product.name, "Actualizado")
