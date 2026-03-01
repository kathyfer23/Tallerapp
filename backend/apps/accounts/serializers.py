from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "name", "role"]
        read_only_fields = ["id", "role"]

    name = serializers.CharField(source="first_name")


class MechanicCreateSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="first_name", max_length=150)
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ["id", "email", "name", "password"]

    def create(self, validated_data):
        password = validated_data.pop("password")
        first_name = validated_data.pop("first_name", validated_data.pop("name", ""))
        validated_data["role"] = User.Role.MECHANIC
        validated_data["username"] = validated_data.get("email", "")
        validated_data["first_name"] = first_name
        user = User.objects.create(**validated_data)
        user.set_password(password)
        user.save()
        return user


class MechanicUpdateSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="first_name", max_length=150, required=False)
    password = serializers.CharField(write_only=True, min_length=6, required=False)

    class Meta:
        model = User
        fields = ["id", "email", "name", "password"]

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        first_name = validated_data.pop("first_name", validated_data.pop("name", None))
        if first_name is not None:
            instance.first_name = first_name
        if "email" in validated_data:
            instance.email = validated_data["email"]
            instance.username = validated_data["email"]
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            username=attrs.get("email"),
            password=attrs.get("password"),
        )
        if not user:
            raise serializers.ValidationError("Credenciales inválidas.")
        attrs["user"] = user
        return attrs
