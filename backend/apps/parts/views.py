from rest_framework import viewsets
from django.db.models import Q
from .models import Part
from .serializers import PartSerializer


class PartViewSet(viewsets.ModelViewSet):
    queryset = Part.objects.select_related("supplier").all()
    serializer_class = PartSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.query_params.get("below_min") == "true":
            qs = qs.filter(min_stock__gt=0).extra(where=["stock <= min_stock"])
        return qs
