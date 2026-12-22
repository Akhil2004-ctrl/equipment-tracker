from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from rest_framework.viewsets import ModelViewSet
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Equipment
from .serializers import EquipmentSerializer


class EquipmentViewSet(ModelViewSet):

    queryset = Equipment.objects.all().order_by("-id")

    serializer_class = EquipmentSerializer

    filter_backends = [
        SearchFilter,
        OrderingFilter,
    ]

    search_fields = [
        "name",
        "equipment_type",
        "status",
    ]

    ordering_fields = [
        "id",
        "name",
        "created_at",
        "updated_at",
    ]

    def broadcast_update(self, action, equipment_id=None):
        channel_layer = get_channel_layer()

        async_to_sync(channel_layer.group_send)(
            "equipment_updates",
            {
                "type": "equipment.changed",
                "action": action,
                "equipment_id": equipment_id,
            },
        )

    def perform_create(self, serializer):
        equipment = serializer.save()

        self.broadcast_update(
            "created",
            equipment.id,
        )

    def perform_update(self, serializer):
        equipment = serializer.save()

        self.broadcast_update(
            "updated",
            equipment.id,
        )

    def perform_destroy(self, instance):
        equipment_id = instance.id

        instance.delete()

        self.broadcast_update(
            "deleted",
            equipment_id,
        )