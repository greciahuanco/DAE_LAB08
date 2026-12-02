from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView, TokenBlacklistView

from .serializers import UserIdentitySerializer


class StoreTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserIdentitySerializer(self.user).data
        return data


class StoreTokenObtainPairView(TokenObtainPairView):
    serializer_class = StoreTokenObtainPairSerializer


class StoreLogoutView(TokenBlacklistView):
    authentication_classes = []
    permission_classes = [AllowAny]
