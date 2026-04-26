from rest_framework import serializers
from .models import KYCSubmission, NotificationLog

ALLOWED_CONTENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png']
MAX_FILE_SIZE = 5 * 1024 * 1024

def validate_document(file):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise serializers.ValidationError("Only PDF, JPG, PNG files are allowed.")
    if file.size > MAX_FILE_SIZE:
        raise serializers.ValidationError("File size must be under 5 MB.")
    return file


class KYCSubmissionSerializer(serializers.ModelSerializer):
    is_at_risk       = serializers.SerializerMethodField()
    merchant_username = serializers.CharField(source='merchant.username', read_only=True)

    class Meta:
        model  = KYCSubmission
        fields = [
            'id', 'merchant_username',
            'full_name', 'email', 'phone',
            'business_name', 'business_type', 'expected_monthly_volume',
            'pan_document', 'aadhaar_document', 'bank_statement',
            'status', 'review_note',
            'created_at', 'updated_at', 'submitted_at',
            'is_at_risk',
        ]
        read_only_fields = ['status', 'submitted_at', 'created_at', 'updated_at']

    def get_is_at_risk(self, obj):
        return obj.is_at_risk()

    def validate_pan_document(self, value):
        return validate_document(value)

    def validate_aadhaar_document(self, value):
        return validate_document(value)

    def validate_bank_statement(self, value):
        return validate_document(value)