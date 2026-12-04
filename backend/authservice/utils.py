
import logging
import ssl
import certifi
from django.conf import settings
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

logger = logging.getLogger(__name__)
ssl._create_default_https_context = lambda: ssl.create_default_context(cafile=certifi.where())

OTP_EMAIL_TEMPLATES = {
    "registration": {
        "subject": "Welcome to GroomNet - Verify Your Email",
        "heading": "Verify Your Email Address",
        "description": (
            "Thank you for registering with GroomNet! "
            "Please use the OTP below to verify your email address."
        ),
        "purpose": "email verification",
    },

    "registration_resend": {
        "subject": "GroomNet - Your New Verification OTP",
        "heading": "Your New Verification Code",
        "description": (
            "You requested a new OTP for your GroomNet registration. "
            "Please use the new code below to verify your email."
        ),
        "purpose": "email verification",
    },

    "password_reset": {
        "subject": "GroomNet - Password Reset OTP",
        "heading": "Reset Your Password",
        "description": (
            "We received a request to reset your GroomNet account password. "
            "Use the OTP below to continue."
        ),
        "purpose": "password reset",
    },
}


def send_otp_email(email, otp, purpose="registration"):

    template = OTP_EMAIL_TEMPLATES.get(purpose)

    if not template:
        logger.error(f"Invalid OTP email purpose: {purpose}")
        return False

    message = f"""
        Hello,

        {template['description']}

        Your One-Time Password (OTP) is:

        {otp}

        OTP Validity: 5 minutes

        Security Instructions:
        - This OTP can only be used once.
        - Do not share this OTP with anyone.
        - GroomNet will never ask you to share your OTP.
        - If you did not request this, please ignore this email.

        Thank you for using GroomNet!

        Best Regards,
        GroomNet Team
        """

    try:
        mail = Mail(
            from_email=settings.DEFAULT_FROM_EMAIL,
            to_emails=email,
            subject=template["subject"],
            plain_text_content=message
        )

        sg = SendGridAPIClient(settings.SENDGRID_API_KEY)
        response = sg.send(mail)

        if response.status_code in (200, 202):
            logger.info(
                f"{purpose} OTP email sent successfully to {email}"
            )
            return True

        logger.error(
            f"SendGrid returned status {response.status_code}"
        )
        return False

    except Exception:
        logger.exception(
            f"Failed to send {purpose} OTP email to {email}"
        )
        return False
