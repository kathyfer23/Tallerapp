from django.utils import timezone
from django.db.models import Sum, F
from django.db.models.functions import Coalesce
from rest_framework.views import APIView
from rest_framework.response import Response

from apps.orders.models import Order, OrderService, OrderPart
from apps.parts.models import Part


class DashboardSummaryView(APIView):
    def get(self, request):
        today = timezone.localdate()
        in_progress_statuses = [
            Order.Status.INGRESADO,
            Order.Status.DIAGNOSTICO,
            Order.Status.ESPERANDO_APROBACION,
            Order.Status.REPARACION,
        ]
        orders_in_progress = Order.objects.filter(status__in=in_progress_statuses).count()
        orders_today = Order.objects.filter(created_at__date=today).count()
        low_stock_parts = Part.objects.filter(min_stock__gt=0).extra(
            where=["stock <= min_stock"]
        ).count()
        month_start = today.replace(day=1)
        order_ids = list(
            Order.objects.filter(
                status__in=(Order.Status.LISTO, Order.Status.ENTREGADO),
                created_at__date__gte=month_start,
            ).values_list("id", flat=True)
        )
        if not order_ids:
            services_total = 0
            parts_total = 0
        else:
            services_total = OrderService.objects.filter(order_id__in=order_ids).aggregate(
                s=Coalesce(Sum("price"), 0)
            )["s"] or 0
            parts_agg = OrderPart.objects.filter(order_id__in=order_ids).aggregate(
                s=Coalesce(Sum(F("quantity") * F("unit_price")), 0)
            )
            parts_total = parts_agg.get("s") or 0
        estimated_income = float(services_total) + float(parts_total)
        recent = Order.objects.select_related("customer", "vehicle", "assigned_mechanic").order_by("-created_at")[:10]
        recent_orders = [
            {
                "id": str(o.id),
                "status": o.status,
                "problem_description": o.problem_description,
                "created_at": o.created_at.isoformat() if o.created_at else None,
                "customer_name": o.customer.name if o.customer else None,
                "vehicle_plate": o.vehicle.plate if o.vehicle else None,
                "mechanic_name": o.assigned_mechanic.first_name if o.assigned_mechanic else None,
            }
            for o in recent
        ]
        return Response({
            "orders_in_progress": orders_in_progress,
            "orders_today": orders_today,
            "low_stock_count": low_stock_parts,
            "estimated_income_month": round(estimated_income, 2),
            "recent_orders": recent_orders,
        })
