from rest_framework import viewsets
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.permissions import AllowAny, IsAdminUser

from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    authentication_classes = [JWTAuthentication]
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    def get_permissions(self):
        permission_class = AllowAny if self.action in ["list", "retrieve"] else IsAdminUser
        return [permission_class()]


class ProductViewSet(viewsets.ModelViewSet):
    authentication_classes = [JWTAuthentication]
    pagination_class = None
    queryset = Product.objects.select_related("category").all()
    serializer_class = ProductSerializer

    def get_permissions(self):
        permission_class = AllowAny if self.action in ["list", "retrieve"] else IsAdminUser
        return [permission_class()]
