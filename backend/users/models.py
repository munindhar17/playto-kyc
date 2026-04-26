from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    ROLE_CHOICES = [
        ('merchant', 'Merchant'),
        ('reviewer', 'Reviewer'),
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='merchant')

    def is_merchant(self):
        return self.role == 'merchant'

    def is_reviewer(self):
        return self.role == 'reviewer'