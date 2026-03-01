from rest_framework import generics, viewsets, status
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import action

from .models import User
from .serializers import (
    UserSerializer,
    LoginSerializer,
    MechanicCreateSerializer,
    MechanicUpdateSerializer,
)


class MechanicViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = User.objects.filter(role=User.Role.MECHANIC).order_by("first_name")
    pagination_class = None

    def get_serializer_class(self):
        if self.action == "create":
            return MechanicCreateSerializer
        if self.action in ("update", "partial_update"):
            return MechanicUpdateSerializer
        return UserSerializer

    def perform_destroy(self, instance):
        instance.delete()


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        refresh = RefreshToken.for_user(user)
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": UserSerializer(user).data,
        })


class MeView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user
