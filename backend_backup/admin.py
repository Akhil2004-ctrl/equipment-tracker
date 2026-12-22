from django.contrib import admin
from .models import Equipment


@admin.register(Equipment)
class EquipmentAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "name",
        "type",
        "status",
        "created_at"
    )

    list_filter = ("status", "type")
    search_fields = ("name", "type")