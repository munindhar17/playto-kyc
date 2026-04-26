import sys
import os

# Add backend folder to path so Django can find apps
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

import django
django.setup()

from users.models import User
from kyc.models import KYCSubmission, transition_state
from rest_framework.authtoken.models import Token

print("Seeding database...")

# Clear existing data
KYCSubmission.objects.all().delete()
User.objects.filter(username__in=['merchant1', 'merchant2', 'reviewer1']).delete()

# Create merchant 1 — status: draft
m1 = User.objects.create_user(username='merchant1', password='pass1234', role='merchant')
Token.objects.get_or_create(user=m1)
sub1 = KYCSubmission.objects.create(
    merchant=m1,
    full_name='Rahul Sharma',
    email='rahul@example.com',
    phone='9876543210',
    business_name='Rahul Designs',
    business_type='freelancer',
    expected_monthly_volume=2000,
    status='draft',
)
print(f"  Created merchant1 (draft) — token: {m1.auth_token.key}")

# Create merchant 2 — status: under_review
m2 = User.objects.create_user(username='merchant2', password='pass1234', role='merchant')
Token.objects.get_or_create(user=m2)
sub2 = KYCSubmission.objects.create(
    merchant=m2,
    full_name='Priya Mehta',
    email='priya@example.com',
    phone='9123456780',
    business_name='Priya Agency',
    business_type='agency',
    expected_monthly_volume=8000,
    status='under_review',
    submitted_at=django.utils.timezone.now(),
)
print(f"  Created merchant2 (under_review) — token: {m2.auth_token.key}")

# Create reviewer
r1 = User.objects.create_user(username='reviewer1', password='pass1234', role='reviewer')
Token.objects.get_or_create(user=r1)
print(f"  Created reviewer1 — token: {r1.auth_token.key}")

print("\nDone! Login credentials:")
print("  merchant1 / pass1234")
print("  merchant2 / pass1234")
print("  reviewer1 / pass1234")