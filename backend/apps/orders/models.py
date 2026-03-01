import uuid
from django.db import models
from django.conf import settings
from apps.customers.models import Customer
from apps.vehicles.models import Vehicle


class Order(models.Model):
    class Status(models.TextChoices):
        INGRESADO = "ingresado", "Ingresado"
        DIAGNOSTICO = "diagnostico", "En diagnóstico"
        ESPERANDO_APROBACION = "esperando_aprobacion", "Esperando aprobación"
        REPARACION = "reparacion", "En reparación"
        LISTO = "listo", "Listo"
        ENTREGADO = "entregado", "Entregado"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="orders")
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE, related_name="orders")
    assigned_mechanic = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_orders",
    )
    problem_description = models.CharField(max_length=500)
    diagnosis = models.TextField(blank=True)
    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.INGRESADO,
    )
    expected_date = models.DateField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    quotation_sent_at = models.DateTimeField(null=True, blank=True)
    quotation_approved_at = models.DateTimeField(null=True, blank=True)
    quotation_valid_until = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Orden {str(self.id)[:8]} - {self.vehicle.plate}"


class OrderService(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="services")
    description = models.CharField(max_length=300)
    price = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    def __str__(self):
        return self.description


class OrderPart(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="order_parts")
    part = models.ForeignKey(
        "parts.Part",
        on_delete=models.PROTECT,
        related_name="order_parts",
        null=True,
        blank=True,
    )
    part_name = models.CharField(max_length=200, help_text="Nombre por si se borra el repuesto")
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    @property
    def subtotal(self):
        return self.quantity * self.unit_price


class OrderAttachment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="attachments")
    file = models.FileField(upload_to="orders/%Y/%m/")
    filename = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return self.filename or str(self.file)


class Quotation(models.Model):
    """Cotización asociada a una orden. El usuario la crea y edita (repuestos + mano de obra)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.OneToOneField(
        Order,
        on_delete=models.CASCADE,
        related_name="quotation",
    )
    valid_until = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Cotización orden {str(self.order_id)[:8]}"


class QuotationPart(models.Model):
    """Línea de repuesto en la cotización (Cantidad, Descripción, Precio)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    quotation = models.ForeignKey(
        Quotation,
        on_delete=models.CASCADE,
        related_name="parts",
    )
    quantity = models.PositiveIntegerField(default=1)
    description = models.CharField(max_length=300)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    @property
    def subtotal(self):
        return self.quantity * self.unit_price


class QuotationLabor(models.Model):
    """Línea de mano de obra en la cotización (Cantidad, Descripción, Precio total línea)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    quotation = models.ForeignKey(
        Quotation,
        on_delete=models.CASCADE,
        related_name="labor",
    )
    quantity = models.PositiveIntegerField(default=1)
    description = models.CharField(max_length=300)
    price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
