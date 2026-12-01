from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    def get_permissions(self):
        permission_class = AllowAny if self.action in ["list", "retrieve"] else IsAuthenticated
        return [permission_class()]


class ProductViewSet(viewsets.ModelViewSet):
    pagination_class = None
    queryset = Product.objects.select_related("category").all()
    serializer_class = ProductSerializer

    def get_permissions(self):
        permission_class = AllowAny if self.action in ["list", "retrieve"] else IsAuthenticated
        return [permission_class()]
