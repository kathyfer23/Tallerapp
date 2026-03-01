from django.contrib import admin
from .models import Vehicle


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ["plate", "brand", "model", "year", "customer"]
    list_filter = ["brand"]
    search_fields = ["plate", "vin", "customer__name"]
