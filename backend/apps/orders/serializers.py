from rest_framework import serializers
from .models import Order, OrderService, OrderPart, OrderAttachment, Quotation, QuotationPart, QuotationLabor
from apps.customers.serializers import CustomerSerializer
from apps.vehicles.serializers import VehicleSerializer
from apps.accounts.serializers import UserSerializer
from apps.parts.serializers import PartSerializer


class OrderServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderService
        fields = ["id", "description", "price"]
        read_only_fields = ["id"]


class OrderPartSerializer(serializers.ModelSerializer):
    part_detail = PartSerializer(source="part", read_only=True)

    class Meta:
        model = OrderPart
        fields = ["id", "order", "part", "part_detail", "part_name", "quantity", "unit_price"]
        read_only_fields = ["id"]


class OrderAttachmentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = OrderAttachment
        fields = ["id", "file", "filename", "file_url"]
        read_only_fields = ["id"]

    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return None


class OrderSerializer(serializers.ModelSerializer):
    customer_detail = CustomerSerializer(source="customer", read_only=True)
    vehicle_detail = VehicleSerializer(source="vehicle", read_only=True)
    assigned_mechanic_detail = UserSerializer(source="assigned_mechanic", read_only=True)
    services = OrderServiceSerializer(many=True, read_only=True)
    order_parts = OrderPartSerializer(many=True, read_only=True)
    attachments = OrderAttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "customer", "customer_detail", "vehicle", "vehicle_detail",
            "assigned_mechanic", "assigned_mechanic_detail",
            "problem_description", "diagnosis", "status",
            "expected_date", "delivered_at", "created_at",
            "quotation_sent_at", "quotation_approved_at", "quotation_valid_until",
            "services", "order_parts", "attachments",
        ]
        read_only_fields = ["id", "created_at"]


class OrderWriteSerializer(serializers.ModelSerializer):
    services = OrderServiceSerializer(many=True, required=False)

    class Meta:
        model = Order
        fields = [
            "customer", "vehicle", "assigned_mechanic",
            "problem_description", "diagnosis", "status",
            "expected_date", "services",
        ]

    def create(self, validated_data):
        services_data = validated_data.pop("services", [])
        order = Order.objects.create(**validated_data)
        for s in services_data:
            OrderService.objects.create(order=order, **s)
        return order

    def update(self, instance, validated_data):
        services_data = validated_data.pop("services", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if services_data is not None:
            instance.services.all().delete()
            for s in services_data:
                OrderService.objects.create(order=instance, **s)
        return instance


class OrderPartWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderPart
        fields = ["id", "part", "quantity", "unit_price"]
        read_only_fields = ["id"]
        extra_kwargs = {"part": {"required": False}, "unit_price": {"required": False}}

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("La cantidad debe ser al menos 1.")
        return value


# --- Módulo Cotización ---

class QuotationPartSerializer(serializers.ModelSerializer):
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = QuotationPart
        fields = ["id", "quantity", "description", "unit_price", "subtotal"]
        read_only_fields = ["id"]

    def get_subtotal(self, obj):
        return obj.quantity * obj.unit_price


class QuotationLaborSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuotationLabor
        fields = ["id", "quantity", "description", "price"]


class QuotationSerializer(serializers.ModelSerializer):
    parts = QuotationPartSerializer(many=True, read_only=True)
    labor = QuotationLaborSerializer(many=True, read_only=True)

    class Meta:
        model = Quotation
        fields = ["id", "order", "valid_until", "created_at", "updated_at", "parts", "labor"]
        read_only_fields = ["id", "order", "created_at", "updated_at"]


class QuotationPartWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuotationPart
        fields = ["id", "quantity", "description", "unit_price"]

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("La cantidad debe ser al menos 1.")
        return value


class QuotationLaborWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuotationLabor
        fields = ["id", "quantity", "description", "price"]
