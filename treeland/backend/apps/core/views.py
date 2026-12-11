"yesko main kaam vaneko backend server chalirako xa ki xaina check"

from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


class HealthCheckSerializer(serializers.Serializer): # api le kasto json reponse pathaucha vanera garcha.
    status = serializers.CharField()


@extend_schema(responses=HealthCheckSerializer) 
@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    return Response({"status": "ok"})
