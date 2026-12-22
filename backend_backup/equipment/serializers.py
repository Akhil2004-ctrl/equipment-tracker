from rest_framework import serializers
from .models import Equipment


class EquipmentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Equipment
        fields = "__all__"

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Equipment name cannot be empty."
            )
        return value.strip()

    def validate_type(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Equipment type cannot be empty."
            )
        return value.strip()