# EXPLAINER.md — Playto KYC Challenge

## 1. The State Machine

The state machine lives entirely in `backend/kyc/models.py`. It is a single dictionary and a single function. Nothing else in the codebase makes state decisions.

```python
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
```

Every view that changes state calls `transition_state()`. If the transition is illegal, it raises a `ValueError` which the view catches and returns as a 400 response. This means the rule lives in one place — adding a new state only requires editing the dictionary.

---

## 2. The Upload Validation

File validation lives in `backend/kyc/serializers.py`. It runs on the server side before any data is saved.

```python
ALLOWED_CONTENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png']
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

def validate_document(file):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise serializers.ValidationError("Only PDF, JPG, PNG files are allowed.")
    if file.size > MAX_FILE_SIZE:
        raise serializers.ValidationError("File size must be under 5 MB.")
    return file
```

This function is called by three serializer methods: `validate_pan_document`, `validate_aadhaar_document`, and `validate_bank_statement`. If someone sends a 50 MB file, the size check catches it before it is saved and returns a 400 with a clear message. We do not trust the frontend file type filter — the backend always validates independently.

---

## 3. The Queue Query

The reviewer queue in `backend/kyc/views.py`:

```python
submissions = KYCSubmission.objects.filter(
    status__in=['submitted', 'under_review', 'more_info_requested']
).order_by('submitted_at')
```

This fetches only active submissions, oldest first. The SLA flag is computed dynamically using the `is_at_risk()` method on the model:

```python
def is_at_risk(self):
    if self.status in ['submitted', 'under_review'] and self.submitted_at:
        age = timezone.now() - self.submitted_at
        return age.total_seconds() > 24 * 3600
    return False
```

It is never stored in the database. Every time the queue is fetched, the flag is computed fresh. This means it can never go stale — a submission that crosses the 24-hour mark will automatically show as at_risk on the next queue load without any background job.

---

## 4. The Auth Check

In `backend/kyc/views.py`, every view checks the user's role before doing anything:

```python
def my_submission(request):
    if request.user.role != 'merchant':
        return Response({'error': 'Only merchants can access this.'}, status=403)
    
    # Merchants can only see their own submission
    submission = KYCSubmission.objects.filter(merchant=request.user).first()
```

Merchant A cannot see merchant B's data because the query always filters by `merchant=request.user`. There is no endpoint that returns all merchant submissions — that only exists for reviewers, and reviewer endpoints check `request.user.role != 'reviewer'` first.

---

## 5. The AI Audit

When I asked Claude to generate the initial state machine, it spread the transition logic across multiple if-statements inside the view functions like this:

```python
# What AI originally generated — BAD
def review_action(request, pk):
    if new_status == 'approved' and submission.status != 'under_review':
        return Response({'error': '...'}, status=400)
    if new_status == 'rejected' and submission.status != 'under_review':
        return Response({'error': '...'}, status=400)
    if new_status == 'more_info_requested' and submission.status != 'under_review':
        return Response({'error': '...'}, status=400)
```

The problem: if I add a new state, I have to edit every view that touches state. The logic is scattered and easy to get wrong. I replaced it with a single `VALID_TRANSITIONS` dictionary and a `transition_state()` function. Now the state machine lives in one place — `models.py` — and all views just call that function. Adding a new state means editing one dictionary, not hunting through multiple view functions.