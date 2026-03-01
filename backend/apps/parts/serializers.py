from rest_framework import serializers
from .models import Part
from apps.suppliers.serializers import SupplierSerializer


class PartSerializer(serializers.ModelSerializer):
    supplier_detail = SupplierSerializer(source="supplier", read_only=True)
    is_low_stock = serializers.ReadOnlyField()

    class Meta:
        model = Part
        fields = [
            "id", "name", "code", "stock", "min_stock",
            "purchase_price", "sale_price", "supplier", "supplier_detail",
            "is_low_stock", "created_at",
        ]
        read_only_fields = ["id", "created_at"]
