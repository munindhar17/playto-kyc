from django.urls import path
from . import views

urlpatterns = [
    path('kyc/my-submission/', views.my_submission),
    path('kyc/submit/',        views.submit_kyc),
    path('kyc/queue/',         views.reviewer_queue),
    path('kyc/<int:pk>/',      views.submission_detail),
    path('kyc/<int:pk>/action/', views.review_action),
]