from django.utils import timezone
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Order, OrderService, OrderPart, OrderAttachment, Quotation, QuotationPart, QuotationLabor
from .pdf_cotizacion import build_cotizacion_pdf
from .serializers import (
    OrderSerializer,
    OrderServiceSerializer,
    OrderPartSerializer,
    OrderPartWriteSerializer,
    OrderAttachmentSerializer,
    QuotationSerializer,
    QuotationPartSerializer,
    QuotationPartWriteSerializer,
    QuotationLaborSerializer,
    QuotationLaborWriteSerializer,
)
from apps.parts.models import Part


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.select_related(
        "customer", "vehicle", "assigned_mechanic"
    ).prefetch_related("services", "order_parts", "attachments").all()
    serializer_class = OrderSerializer

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            from .serializers import OrderWriteSerializer
            return OrderWriteSerializer
        return OrderSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        vehicle_id = self.request.query_params.get("vehicle")
        if vehicle_id:
            qs = qs.filter(vehicle_id=vehicle_id)
        mechanic_id = self.request.query_params.get("mechanic")
        if mechanic_id:
            qs = qs.filter(assigned_mechanic_id=mechanic_id)
        date_from = self.request.query_params.get("date_from")
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        date_to = self.request.query_params.get("date_to")
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)
        return qs

    def perform_create(self, serializer):
        serializer.save()

    @action(detail=True, methods=["post"], url_path="parts")
    def add_part(self, request, pk=None):
        order = self.get_object()
        serializer = OrderPartWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        part = serializer.validated_data.get("part")
        quantity = serializer.validated_data["quantity"]
        unit_price = serializer.validated_data.get("unit_price")
        if part:
            if part.stock < quantity:
                return Response(
                    {"detail": "Stock insuficiente para este repuesto."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            unit_price = unit_price or part.sale_price
            OrderPart.objects.create(
                order=order,
                part=part,
                part_name=part.name,
                quantity=quantity,
                unit_price=unit_price,
            )
            part.stock -= quantity
            part.save(update_fields=["stock"])
        else:
            part_name = request.data.get("part_name", "Repuesto")
            OrderPart.objects.create(
                order=order,
                part_name=part_name,
                quantity=quantity,
                unit_price=unit_price or 0,
            )
        order.refresh_from_db()
        return Response(OrderPartSerializer(order.order_parts.all(), many=True).data)

    @action(detail=True, methods=["post"], url_path="attachments")
    def add_attachment(self, request, pk=None):
        order = self.get_object()
        file_obj = request.FILES.get("file")
        if not file_obj:
            return Response(
                {"detail": "Se requiere el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        att = OrderAttachment.objects.create(
            order=order,
            file=file_obj,
            filename=file_obj.name,
        )
        return Response(OrderAttachmentSerializer(att).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get", "post", "patch"], url_path="cotizacion")
    def quotation(self, request, pk=None):
        order = self.get_object()
        if request.method == "GET":
            try:
                q = order.quotation
            except Quotation.DoesNotExist:
                return Response({"detail": "No existe cotización para esta orden."}, status=status.HTTP_404_NOT_FOUND)
            return Response(QuotationSerializer(q, context={"request": request}).data)
        if request.method == "POST":
            if hasattr(order, "quotation") and order.quotation:
                return Response(QuotationSerializer(order.quotation, context={"request": request}).data)
            valid_until = request.data.get("valid_until")
            q = Quotation.objects.create(order=order, valid_until=valid_until)
            return Response(QuotationSerializer(q, context={"request": request}).data, status=status.HTTP_201_CREATED)
        if request.method == "PATCH":
            try:
                q = order.quotation
            except Quotation.DoesNotExist:
                return Response({"detail": "No existe cotización."}, status=status.HTTP_404_NOT_FOUND)
            valid_until = request.data.get("valid_until")
            if "valid_until" in request.data:
                q.valid_until = valid_until if valid_until else None
                q.save(update_fields=["valid_until", "updated_at"])
            return Response(QuotationSerializer(q, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="cotizacion/repuestos")
    def quotation_add_part(self, request, pk=None):
        order = self.get_object()
        try:
            quotation = order.quotation
        except Quotation.DoesNotExist:
            return Response({"detail": "Cree la cotización primero."}, status=status.HTTP_400_BAD_REQUEST)
        ser = QuotationPartWriteSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        part = QuotationPart.objects.create(quotation=quotation, **ser.validated_data)
        return Response(QuotationPartSerializer(part).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path="cotizacion/repuestos/(?P<part_id>[^/.]+)")
    def quotation_remove_part(self, request, pk=None, part_id=None):
        order = self.get_object()
        try:
            quotation = order.quotation
        except Quotation.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)
        part = quotation.parts.filter(id=part_id).first()
        if not part:
            return Response({"detail": "Línea no encontrada."}, status=status.HTTP_404_NOT_FOUND)
        part.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], url_path="cotizacion/mano-obra")
    def quotation_add_labor(self, request, pk=None):
        order = self.get_object()
        try:
            quotation = order.quotation
        except Quotation.DoesNotExist:
            return Response({"detail": "Cree la cotización primero."}, status=status.HTTP_400_BAD_REQUEST)
        ser = QuotationLaborWriteSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        labor = QuotationLabor.objects.create(quotation=quotation, **ser.validated_data)
        return Response(QuotationLaborSerializer(labor).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path="cotizacion/mano-obra/(?P<labor_id>[^/.]+)")
    def quotation_remove_labor(self, request, pk=None, labor_id=None):
        order = self.get_object()
        try:
            quotation = order.quotation
        except Quotation.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)
        labor = quotation.labor.filter(id=labor_id).first()
        if not labor:
            return Response({"detail": "Línea no encontrada."}, status=status.HTTP_404_NOT_FOUND)
        labor.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], url_path="enviar-cotizacion")
    def enviar_cotizacion(self, request, pk=None):
        order = self.get_object()
        if order.status != Order.Status.DIAGNOSTICO:
            return Response(
                {"detail": "Solo se puede enviar cotización cuando la orden está en diagnóstico."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        valid_until = request.data.get("valid_until")
        if not valid_until and hasattr(order, "quotation") and order.quotation and order.quotation.valid_until:
            valid_until = order.quotation.valid_until
        order.quotation_sent_at = timezone.now()
        order.quotation_valid_until = valid_until if valid_until else None
        order.status = Order.Status.ESPERANDO_APROBACION
        order.save(update_fields=["quotation_sent_at", "quotation_valid_until", "status"])
        return Response(OrderSerializer(order, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="aprobar-cotizacion")
    def aprobar_cotizacion(self, request, pk=None):
        order = self.get_object()
        if order.status != Order.Status.ESPERANDO_APROBACION:
            return Response(
                {"detail": "Solo se puede aprobar cuando la orden está esperando aprobación."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        from django.utils import timezone
        order.quotation_approved_at = timezone.now()
        order.status = Order.Status.REPARACION
        order.save(update_fields=["quotation_approved_at", "status"])
        return Response(OrderSerializer(order, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="marcar-listo")
    def marcar_listo(self, request, pk=None):
        order = self.get_object()
        if order.status != Order.Status.REPARACION:
            return Response(
                {"detail": "Solo se puede marcar listo cuando la orden está en reparación."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        expected_date = request.data.get("expected_date")
        order.expected_date = expected_date or order.expected_date
        order.status = Order.Status.LISTO
        order.save(update_fields=["expected_date", "status"])
        return Response(OrderSerializer(order, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="marcar-entregado")
    def marcar_entregado(self, request, pk=None):
        order = self.get_object()
        if order.status != Order.Status.LISTO:
            return Response(
                {"detail": "Solo se puede marcar entregado cuando la orden está listo."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.delivered_at = timezone.now()
        order.status = Order.Status.ENTREGADO
        order.save(update_fields=["delivered_at", "status"])
        return Response(OrderSerializer(order, context={"request": request}).data)

    @action(detail=True, methods=["get"], url_path="cotizacion.pdf")
    def cotizacion_pdf(self, request, pk=None):
        order = (
            Order.objects.select_related("customer", "vehicle", "quotation")
            .prefetch_related("quotation__parts", "quotation__labor", "order_parts", "services")
            .get(pk=pk)
        )
        pdf_bytes = build_cotizacion_pdf(order)
        response = HttpResponse(pdf_bytes, content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="cotizacion-{order.vehicle.plate}-{order.created_at.strftime("%Y%m%d") if order.created_at else ""}.pdf"'
        return response
