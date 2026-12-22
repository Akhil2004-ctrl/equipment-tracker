from django.urls import path
from .consumers import EquipmentConsumer

websocket_urlpatterns = [
    path(
        "ws/equipment/",
        EquipmentConsumer.as_asgi(),
    ),
]