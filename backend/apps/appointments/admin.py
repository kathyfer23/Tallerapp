from django.contrib import admin
from .models import Appointment


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ["customer", "vehicle", "starts_at", "status"]
    list_filter = ["status"]
    date_hierarchy = "starts_at"