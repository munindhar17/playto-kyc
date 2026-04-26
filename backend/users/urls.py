from django.urls import path
from . import views

urlpatterns = [
    path('auth/login/', views.login_view),
    path('auth/register/', views.register_view),
    path('auth/me/', views.me_view),
]