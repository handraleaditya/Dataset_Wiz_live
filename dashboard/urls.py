from django.urls import path
from . import views

urlpatterns = [
    # ... existing URLs ...
    path('api/feature-importance/<int:dataset_id>/', views.get_feature_importance, name='feature_importance'),
] 