from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import Message, User, ChatRoom
from .serializers import MessageSerializer, UserSerializer

from rest_framework.permissions import IsAuthenticated

class MessageListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, room_id, format=None):
        messages = Message.objects.filter(room__id=room_id).order_by('timestamp')
        # Return a simple format that the frontend expects
        data = [
            {
                "id": m.id,
                "sender": m.sender.id,
                "content": m.content,
                "timestamp": m.timestamp
            } for m in messages
        ]
        return Response(data, status=status.HTTP_200_OK)


class RoomView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        target_user_id = request.data.get('target_user_id')
        if not target_user_id:
            return Response({"error": "target_user_id required"}, status=status.HTTP_400_BAD_REQUEST)
        
        target_user = User.objects.get(id=target_user_id)
        
        # Simple logic: find or create a room with exactly these two participants
        rooms = ChatRoom.objects.filter(participants=request.user).filter(participants=target_user)
        
        if rooms.exists():
            room = rooms.first()
        else:
            room = ChatRoom.objects.create()
            room.participants.add(request.user, target_user)
            
        return Response({"room_id": room.id}, status=status.HTTP_200_OK)


class UserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id=None):
        if user_id:
            user = User.objects.get(id=user_id)
            serializer = UserSerializer(user)
            return Response(serializer.data, status=status.HTTP_200_OK)

        user = User.objects.all()
        serializer = UserSerializer(user, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    """
    def post(self, request, data):
        serializer = UserSerializer(data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.error, status=status.HTTP_401_BAD_REQUEST)
    """


# accounts/backends.py
from django.contrib.auth.backends import ModelBackend
from .models import CustomUser

class PhoneBackend(ModelBackend):
    def authenticate(self, request, phone=None, password=None, **kwargs):
        try:
            user = CustomUser.objects.get(phone=phone)
            if user.check_password(password):
                return user
        except CustomUser.DoesNotExist:
            return None



# accounts/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .serializers import SignupSerializer, LoginSerializer
from rest_framework_simplejwt.tokens import RefreshToken


class SignupView(APIView):
    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)
            return Response({
                "refresh": str(refresh),
                "access": str(refresh.access_token)
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            refresh = RefreshToken.for_user(user)
            return Response({
                "refresh": str(refresh),
                "access": str(refresh.access_token)
            }, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
