from django.contrib import admin
from .models import Part


@admin.register(Part)
class PartAdmin(admin.ModelAdmin):
    list_display = ["name", "code", "stock", "min_stock", "sale_price", "supplier"]
    list_filter = ["supplier"]
    search_fields = ["name", "code"]