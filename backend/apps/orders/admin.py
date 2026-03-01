from django.contrib import admin
from .models import Order, OrderService, OrderPart, OrderAttachment


class OrderServiceInline(admin.TabularInline):
    model = OrderService
    extra = 0


class OrderPartInline(admin.TabularInline):
    model = OrderPart
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["id", "vehicle", "customer", "status", "created_at"]
    list_filter = ["status"]
    inlines = [OrderServiceInline, OrderPartInline]


@admin.register(OrderAttachment)
class OrderAttachmentAdmin(admin.ModelAdmin):
    list_display = ["filename", "order"]
    list_filter = ["order"]