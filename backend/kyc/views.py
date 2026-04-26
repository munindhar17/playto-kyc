from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone

from .models import KYCSubmission, NotificationLog, transition_state
from .serializers import KYCSubmissionSerializer


def log_notification(merchant, event_type, payload):
    NotificationLog.objects.create(merchant=merchant, event_type=event_type, payload=payload)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def my_submission(request):
    if request.user.role != 'merchant':
        return Response({'error': 'Only merchants can access this.'}, status=403)
    if request.method == 'GET':
        submission = KYCSubmission.objects.filter(merchant=request.user).first()
        if not submission:
            return Response({'detail': 'No submission found.'}, status=404)
        return Response(KYCSubmissionSerializer(submission).data)
    submission, _ = KYCSubmission.objects.get_or_create(merchant=request.user)
    serializer = KYCSubmissionSerializer(submission, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=400)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_kyc(request):
    if request.user.role != 'merchant':
        return Response({'error': 'Only merchants can submit.'}, status=403)
    submission = KYCSubmission.objects.filter(merchant=request.user).first()
    if not submission:
        return Response({'error': 'Save your details first.'}, status=404)
    try:
        transition_state(submission, 'submitted')
        log_notification(request.user, 'kyc_submitted', {'submission_id': submission.id})
        return Response({'message': 'Submitted successfully.', 'status': submission.status})
    except ValueError as e:
        return Response({'error': str(e)}, status=400)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def reviewer_queue(request):
    if request.user.role != 'reviewer':
        return Response({'error': 'Only reviewers can access this.'}, status=403)
    submissions = KYCSubmission.objects.filter(
        status__in=['submitted', 'under_review', 'more_info_requested']
    ).order_by('submitted_at')
    now = timezone.now()
    times = [(now - s.submitted_at).total_seconds() / 3600 for s in submissions if s.submitted_at]
    avg_time = round(sum(times) / len(times), 1) if times else 0
    week_ago = now - timezone.timedelta(days=7)
    recent = KYCSubmission.objects.filter(updated_at__gte=week_ago, status__in=['approved', 'rejected'])
    approved_count = recent.filter(status='approved').count()
    total_decided  = recent.count()
    approval_rate  = round((approved_count / total_decided) * 100, 1) if total_decided else 0
    return Response({
        'metrics': {
            'total_in_queue': submissions.count(),
            'avg_time_in_queue_hours': avg_time,
            'approval_rate_7d': approval_rate,
        },
        'submissions': KYCSubmissionSerializer(submissions, many=True).data
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def submission_detail(request, pk):
    if request.user.role != 'reviewer':
        return Response({'error': 'Only reviewers can access this.'}, status=403)
    try:
        submission = KYCSubmission.objects.get(pk=pk)
    except KYCSubmission.DoesNotExist:
        return Response({'error': 'Not found.'}, status=404)
    return Response(KYCSubmissionSerializer(submission).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def review_action(request, pk):
    if request.user.role != 'reviewer':
        return Response({'error': 'Only reviewers can do this.'}, status=403)
    try:
        submission = KYCSubmission.objects.get(pk=pk)
    except KYCSubmission.DoesNotExist:
        return Response({'error': 'Not found.'}, status=404)
    new_status = request.data.get('status')
    note = request.data.get('note', '')
    if not new_status:
        return Response({'error': 'status field is required.'}, status=400)
    try:
        transition_state(submission, new_status)
        submission.reviewer    = request.user
        submission.review_note = note
        submission.save()
        log_notification(submission.merchant, f'kyc_{new_status}', {'submission_id': submission.id, 'note': note})
        return Response({'message': f'Status updated to {new_status}.', 'status': submission.status})
    except ValueError as e:
        return Response({'error': str(e)}, status=400)