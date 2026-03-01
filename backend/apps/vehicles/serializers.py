from rest_framework import serializers
from .models import Vehicle


class VehicleSerializer(serializers.ModelSerializer):
    customer_detail = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Vehicle
        fields = [
            "id", "customer", "customer_detail",
            "brand", "model", "year", "plate", "vin", "mileage", "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_customer_detail(self, obj):
        if not obj.customer:
            return None
        c = obj.customer
        return {"id": str(c.id), "name": c.name, "phone": c.phone, "email": c.email}
