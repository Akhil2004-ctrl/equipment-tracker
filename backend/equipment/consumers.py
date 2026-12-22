import json

from channels.generic.websocket import AsyncWebsocketConsumer


class EquipmentConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        self.group_name = "equipment_updates"

        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name,
        )

        await self.accept()

        await self.send(text_data=json.dumps({
            "type": "connection",
            "message": "Connected to live equipment updates.",
        }))

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.group_name,
            self.channel_name,
        )

    async def equipment_changed(self, event):
        await self.send(text_data=json.dumps({
            "type": "equipment_update",
            "action": event["action"],
            "equipment_id": event.get("equipment_id"),
        }))