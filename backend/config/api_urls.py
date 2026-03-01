from django.urls import path, include

urlpatterns = [
    path("auth/", include("apps.accounts.urls")),
    path("customers/", include("apps.customers.urls")),
    path("vehicles/", include("apps.vehicles.urls")),
    path("orders/", include("apps.orders.urls")),
    path("parts/", include("apps.parts.urls")),
    path("appointments/", include("apps.appointments.urls")),
    path("suppliers/", include("apps.suppliers.urls")),
    path("users/", include("apps.accounts.user_urls")),
    path("dashboard/", include("apps.dashboard.urls")),
]
