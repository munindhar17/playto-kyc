from django.test import TestCase
from users.models import User
from kyc.models import KYCSubmission, transition_state


class StateMachineTest(TestCase):

    def setUp(self):
        self.merchant = User.objects.create_user(
            username='testmerchant',
            password='pass1234',
            role='merchant'
        )
        self.submission = KYCSubmission.objects.create(
            merchant=self.merchant,
            full_name='Test User',
            status='draft'
        )

    def test_valid_transition_draft_to_submitted(self):
        transition_state(self.submission, 'submitted')
        self.assertEqual(self.submission.status, 'submitted')

    def test_illegal_transition_approved_to_draft(self):
        self.submission.status = 'approved'
        self.submission.save()
        with self.assertRaises(ValueError) as ctx:
            transition_state(self.submission, 'draft')
        self.assertIn("Cannot transition", str(ctx.exception))

    def test_illegal_transition_draft_to_approved(self):
        with self.assertRaises(ValueError):
            transition_state(self.submission, 'approved')

    def test_illegal_transition_submitted_to_rejected(self):
        self.submission.status = 'submitted'
        self.submission.save()
        with self.assertRaises(ValueError):
            transition_state(self.submission, 'rejected')

    def test_valid_full_flow(self):
        transition_state(self.submission, 'submitted')
        transition_state(self.submission, 'under_review')
        transition_state(self.submission, 'approved')
        self.assertEqual(self.submission.status, 'approved')