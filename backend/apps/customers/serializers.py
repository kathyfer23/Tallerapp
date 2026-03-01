from rest_framework import serializers
from .models import Customer
from apps.vehicles.serializers import VehicleSerializer


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ["id", "name", "phone", "email", "address", "notes", "created_at"]
        read_only_fields = ["id", "created_at"]


class CustomerDetailSerializer(CustomerSerializer):
    vehicles = VehicleSerializer(many=True, read_only=True)
    last_orders = serializers.SerializerMethodField()

    class Meta(CustomerSerializer.Meta):
        fields = CustomerSerializer.Meta.fields + ["vehicles", "last_orders"]

    def get_last_orders(self, obj):
        from apps.orders.models import Order
        from apps.orders.serializers import OrderSerializer
        orders = Order.objects.filter(customer=obj).select_related("vehicle", "assigned_mechanic").order_by("-created_at")[:10]
        return OrderSerializer(orders, many=True).data
