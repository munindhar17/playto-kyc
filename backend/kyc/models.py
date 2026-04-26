from django.db import models
from django.utils import timezone
from users.models import User

VALID_TRANSITIONS = {
    'draft':                ['submitted'],
    'submitted':            ['under_review'],
    'under_review':         ['approved', 'rejected', 'more_info_requested'],
    'more_info_requested':  ['submitted'],
}

def transition_state(submission, new_state):
    allowed = VALID_TRANSITIONS.get(submission.status, [])
    if new_state not in allowed:
        raise ValueError(
            f"Cannot transition from '{submission.status}' to '{new_state}'. "
            f"Allowed: {allowed}"
        )
    submission.status = new_state
    if new_state == 'submitted' and submission.submitted_at is None:
        submission.submitted_at = timezone.now()
    submission.save()


class KYCSubmission(models.Model):
    STATUS_CHOICES = [
        ('draft',               'Draft'),
        ('submitted',           'Submitted'),
        ('under_review',        'Under Review'),
        ('approved',            'Approved'),
        ('rejected',            'Rejected'),
        ('more_info_requested', 'More Info Requested'),
    ]
    BUSINESS_TYPE_CHOICES = [
        ('freelancer', 'Freelancer'),
        ('agency',     'Agency'),
        ('ecommerce',  'E-Commerce'),
        ('saas',       'SaaS'),
        ('other',      'Other'),
    ]

    merchant                = models.ForeignKey(User, on_delete=models.CASCADE, related_name='submissions')
    full_name               = models.CharField(max_length=200, blank=True)
    email                   = models.EmailField(blank=True)
    phone                   = models.CharField(max_length=20, blank=True)
    business_name           = models.CharField(max_length=200, blank=True)
    business_type           = models.CharField(max_length=50, choices=BUSINESS_TYPE_CHOICES, blank=True)
    expected_monthly_volume = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    pan_document            = models.FileField(upload_to='documents/', null=True, blank=True)
    aadhaar_document        = models.FileField(upload_to='documents/', null=True, blank=True)
    bank_statement          = models.FileField(upload_to='documents/', null=True, blank=True)
    status                  = models.CharField(max_length=30, choices=STATUS_CHOICES, default='draft')
    reviewer                = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_submissions')
    review_note             = models.TextField(blank=True)
    created_at              = models.DateTimeField(auto_now_add=True)
    updated_at              = models.DateTimeField(auto_now=True)
    submitted_at            = models.DateTimeField(null=True, blank=True)

    def is_at_risk(self):
        if self.status in ['submitted', 'under_review'] and self.submitted_at:
            age = timezone.now() - self.submitted_at
            return age.total_seconds() > 24 * 3600
        return False

    def __str__(self):
        return f"{self.merchant.username} - {self.status}"


class NotificationLog(models.Model):
    merchant   = models.ForeignKey(User, on_delete=models.CASCADE)
    event_type = models.CharField(max_length=100)
    timestamp  = models.DateTimeField(auto_now_add=True)
    payload    = models.JSONField(default=dict)

    def __str__(self):
        return f"{self.merchant.username} - {self.event_type}"