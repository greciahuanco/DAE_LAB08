from decimal import Decimal

from django.db import transaction
from django.db.models import F
from rest_framework import serializers

from accounts.serializers import UserIdentitySerializer
from catalog.models import Product

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    line_total = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "product", "product_name", "quantity", "unit_price", "line_total"]
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    user = UserIdentitySerializer(read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ["id", "user", "created_at", "status", "items", "total"]
        read_only_fields = fields

    def get_total(self, order) -> Decimal:
        return sum((item.line_total for item in order.items.all()), start=0)


class RequestedOrderItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    items = RequestedOrderItemSerializer(many=True, allow_empty=False)

    def validate_items(self, items):
        product_ids = [item["product_id"] for item in items]
        if len(product_ids) != len(set(product_ids)):
            raise serializers.ValidationError("No repitas un producto; ajusta su cantidad en una sola línea.")
        return items

    @transaction.atomic
    def create(self, validated_data):
        user = self.context["request"].user
        order = Order.objects.create(user=user)
        requested_items = sorted(validated_data["items"], key=lambda item: item["product_id"])
        for requested in requested_items:
            product_id = requested["product_id"]
            quantity = requested["quantity"]
            try:
                product = Product.objects.select_for_update().get(pk=product_id)
            except Product.DoesNotExist as error:
                raise serializers.ValidationError(
                    {"items": f"El producto {product_id} ya no está disponible."}
                ) from error
            if product.stock < quantity:
                raise serializers.ValidationError(
                    {"items": f"Stock insuficiente para {product.name}. Disponible: {product.stock}."}
                )
            updated = Product.objects.filter(pk=product_id, stock__gte=quantity).update(
                stock=F("stock") - quantity
            )
            if updated != 1:
                current_stock = Product.objects.get(pk=product_id).stock
                raise serializers.ValidationError(
                    {"items": f"Stock insuficiente para {product.name}. Disponible: {current_stock}."}
                )
            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=quantity,
                unit_price=product.price,
            )
        return order
