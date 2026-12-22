from rest_framework import serializers
from .models import Equipment


class EquipmentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Equipment

        fields = [
            "id",
            "name",
            "equipment_type",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Equipment name cannot be empty."
            )

        return value

    def validate_equipment_type(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Equipment type cannot be empty."
            )

        return value