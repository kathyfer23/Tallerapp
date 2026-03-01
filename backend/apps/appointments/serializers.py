from rest_framework import serializers
from .models import Appointment
from apps.customers.serializers import CustomerSerializer
from apps.vehicles.serializers import VehicleSerializer


class AppointmentSerializer(serializers.ModelSerializer):
    customer_detail = CustomerSerializer(source="customer", read_only=True)
    vehicle_detail = VehicleSerializer(source="vehicle", read_only=True)

    class Meta:
        model = Appointment
        fields = [
            "id", "customer", "customer_detail", "vehicle", "vehicle_detail",
            "reason", "starts_at", "ends_at", "status", "created_at",
        ]
        read_only_fields = ["id", "created_at"]
