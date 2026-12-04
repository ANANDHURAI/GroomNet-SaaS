from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from .serializers import (
RegisterSerializer , 
OtpSerializer , 
AdminLoginSerializer , 
CustomerBarberLoginSerializer,
VerifyOTPSerializer,
ForgotPasswordSerializer,
ResetPasswordSerializer)
import random
from .models import User
from django.conf import settings
from django.core.cache import cache
from django.conf import settings
import logging

logger = logging.getLogger(__name__)
from .utils import send_otp_email

from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User
from .serializers import GoogleUserSerializer



@api_view(['POST'])
@permission_classes([AllowAny])
def google_login(request):
    try:
        credential = request.data.get('credential')
        
        if not credential:
            logger.error('No Google credential provided')
            return Response(
                {'error': 'Google credential is required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            idinfo = id_token.verify_oauth2_token(
                credential, 
                google_requests.Request(), 
                settings.GOOGLE_OAUTH2_CLIENT_ID
            )
            
            logger.info(f'Google token verified for user: {idinfo.get("email")}')

            google_user_id = idinfo['sub']
            email = idinfo.get('email')
            name = idinfo.get('name', '')
            given_name = idinfo.get('given_name', '')
            family_name = idinfo.get('family_name', '')
            picture = idinfo.get('picture', '')
            
            if not email:
                logger.error('Email not provided by Google')
                return Response(
                    {'error': 'Email not provided by Google'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

        except ValueError as e:
            logger.error(f'Invalid Google token: {str(e)}')
            return Response(
                {'error': 'Invalid Google token'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email=email)
            logger.info(f'Existing user found: {email}')
            
            if user.name != name and name:
                user.name = name
                user.save()
                logger.info(f'Updated user name: {name}')
                
        except User.DoesNotExist:
            user = User.objects.create_user(
                email=email,
                name=name if name else f"{given_name} {family_name}".strip(),
                user_type='customer',
                is_verified=True, 
            )
            logger.info(f'New user created: {email}')
            
            if picture:
                pass

        refresh = RefreshToken.for_user(user)
        access_token = refresh.access_token
        user_serializer = GoogleUserSerializer(user)
        
        logger.info(f'Login successful for user: {email}')

        return Response({
            'access': str(access_token),
            'refresh': str(refresh),
            'user': user_serializer.data,
            'message': 'Login successful'
        }, status=status.HTTP_200_OK)

    except Exception as e:
        logger.error(f'Google login error: {str(e)}')
        return Response(
            {'error': f'Authentication failed: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


def get_profile_image_url(user, request):
  
    if hasattr(user, "profileimage") and user.profileimage:
        return request.build_absolute_uri(user.profileimage.url)
    return None



class CustomerBarberLogin(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = CustomerBarberLoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            refresh = RefreshToken.for_user(user)
            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'name': user.name,
                    'user_type': user.user_type,
                    'is_active': user.is_active,
                    'is_verified': user.is_verified,
                    'profile_image': get_profile_image_url(user, request),
                }

            }, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RegisterView(APIView):
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        try:
          
            if serializer.validated_data.get('user_type', 'customer') != 'customer':
                return Response(
                    {'error': 'Only customer registration is allowed.'}, 
                    status=status.HTTP_403_FORBIDDEN
                )

            email = serializer.validated_data['email']
            if User.objects.filter(email=email).exists():
                return Response(
                    {'error': 'User with this email already exists.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
        
            otp = random.randint(1000, 9999)
            cache.set(f"registration_{email}", {
                'data': serializer.validated_data, 
                'otp': otp
            }, timeout=300) 
            try:
                email_sent = send_otp_email(
                    email=email,
                    otp=otp,
                    purpose="registration"
                )

                if email_sent:
                    logger.info(f"Registration OTP sent to {email}")

                    cache.set(
                        f"registration_resend_cooldown_{email}",
                        True,
                        timeout=60
                    )

                    return Response(
                        {
                            'message': 'OTP sent to your email successfully',
                            'email': email,
                            'expires_in': 300
                        },
                        status=status.HTTP_200_OK
                    )

                cache.delete(f"registration_{email}")

                return Response(
                    {'error': 'Failed to send OTP. Please try again.'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
            except Exception as email_error:
                logger.error(f"Email sending failed: {str(email_error)}")
               
                cache.delete(f"registration_{email}")
                return Response(
                    {'error': 'Failed to send OTP. Please try again.'}, 
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
                
        except Exception as e:
            logger.error(f"Registration error: {str(e)}")
            return Response(
                {'error': 'Registration failed. Please try again.'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        

class OTPVerification(APIView):
    def post(self, request):
        serializer = OtpSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        otp = serializer.validated_data['otp']
        email = request.data.get('email')
        
        if not email:
            return Response(
                {'error': 'Email is required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user_data = cache.get(f"registration_{email}")
            if not user_data:
                return Response(
                    {'error': 'OTP expired or not found. Please register again.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
           
            if user_data['otp'] != otp:
                return Response(
                    {'error': 'Invalid OTP. Please try again.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            data = user_data['data']
            user = User.objects.create_user(
                name=data['name'],
                email=data['email'],
                phone=data['phone'],
                user_type='customer',
                password=data.get('password', '')
            )
           
            refresh = RefreshToken.for_user(user)
            cache.delete(f"registration_{email}")

            return Response({
                'message': 'User registered successfully',
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': {
                    'id': user.id,
                    'name': user.name,
                    'email': user.email,
                    'user_type': user.user_type,
                    'phone': user.phone,
                    'profile_image': get_profile_image_url(user, request),
                }
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"OTP verification error: {str(e)}")
            return Response(
                {'error': 'Verification failed. Please try again.'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]
         
    def post(self, request):
        try:
            refresh_token = request.data.get("refresh_token")
            user_type = request.data.get("user_type")
            
            if not refresh_token or not user_type:
                return Response(
                    {'error': 'User type and refresh_token is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
                     
            token = RefreshToken(refresh_token)
            token.blacklist()
            
            return Response(
                {'message': 'Successfully logged out'}, 
                status=status.HTTP_200_OK
            )
        except Exception as e:
            logger.error(f"Logout error: {str(e)}")
            return Response(
                {'error': 'Invalid token'}, 
                status=status.HTTP_400_BAD_REQUEST
            )


class AdminLogin(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = AdminLoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            refresh = RefreshToken.for_user(user)
            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'name': user.name,
                    'user_type': user.user_type
                }
            }, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AdminDashboard(APIView):
    
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        data = {'great_massage': f'Hello welcome Admin {request.user.name}!'}
        return Response(data)
    

class ForgotPasswordView(APIView):
    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        otp = random.randint(1000, 9999)
        cache.set(f"otp_{email}", str(otp), timeout=300) 

        if send_otp_email(
            email=email,
            otp=otp,
            purpose="password_reset"
        ):
            return Response({
                "message": "OTP sent to your email for password reset.",
                "email": email
            })

        cache.delete(f"otp_{email}")

        return Response(
            {"error": "Failed to send OTP"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


class VerifyOTPView(APIView):
    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        otp = serializer.validated_data['otp']
        
        cached_otp = cache.get(f"otp_{email}")
        
        if not cached_otp:
            return Response({"error": "OTP expired. Please request a new OTP."}, status=status.HTTP_400_BAD_REQUEST)
        
        if cached_otp != otp:
            return Response({"error": "Invalid OTP."}, status=status.HTTP_400_BAD_REQUEST)
        
        return Response({"message": "OTP verified successfully.", "email": email})


class ResetPasswordView(APIView):
    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        otp = serializer.validated_data['otp']
        new_password = serializer.validated_data['new_password']
        
        cached_otp = cache.get(f"otp_{email}")
        if not cached_otp or cached_otp != otp:
            return Response({"error": "Invalid or expired OTP."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email=email)
            user.set_password(new_password)
            user.save()
            cache.delete(f"otp_{email}")
            return Response({"message": "Password reset successfully."})
        except User.DoesNotExist:
            return Response({"error": "User not found."}, status=status.HTTP_404_NOT_FOUND)



class ResendRegistrationOTPView(APIView):
    def post(self, request):
        email = request.data.get('email')

        if not email:
            return Response(
                {'error': 'Email is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        email = email.strip().lower()

        cache_key = f"registration_{email}"
        cooldown_key = f"registration_resend_cooldown_{email}"

        try:
            # Check whether a registration is pending
            pending_registration = cache.get(cache_key)

            if not pending_registration:
                return Response(
                    {'error': 'Registration session expired. Please register again.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Prevent duplicate registration
            if User.objects.filter(email=email).exists():
                return Response(
                    {'error': 'An account with this email already exists.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Enforce 60-second resend cooldown
            if cache.get(cooldown_key):
                return Response(
                    {'error': 'Please wait before requesting another OTP.'},
                    status=status.HTTP_429_TOO_MANY_REQUESTS
                )

            # Generate a new 4-digit OTP
            otp = random.randint(1000, 9999)

            # Send the new OTP
            email_sent = send_otp_email(
                email=email,
                otp=otp,
                purpose="registration_resend"
            )

            if not email_sent:
                return Response(
                    {'error': 'Failed to send OTP. Please try again.'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

            # Update registration cache only after successful email sending
            pending_registration['otp'] = otp

            cache.set(
                cache_key,
                pending_registration,
                timeout=300
            )

            cache.set(
                cooldown_key,
                True,
                timeout=60
            )

            logger.info(f"Registration OTP resent successfully to {email}")

            return Response(
                {
                    'message': 'A new OTP has been sent successfully.',
                    'email': email,
                    'expires_in': 300,
                    'resend_after': 60
                },
                status=status.HTTP_200_OK
            )

        except Exception as e:
            logger.error(f"Registration OTP resend failed: {str(e)}")

            return Response(
                {'error': 'Failed to resend OTP. Please try again.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
