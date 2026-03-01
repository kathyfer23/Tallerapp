from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ["email", "first_name", "role", "is_staff"]
    list_filter = ["role"]
    search_fields = ["email", "first_name"]
    ordering = ["email"]
    fieldsets = BaseUserAdmin.fieldsets + (("Rol", {"fields": ("role",)}),)
    add_fieldsets = BaseUserAdmin.add_fieldsets + (("Rol", {"fields": ("role",)}),)
