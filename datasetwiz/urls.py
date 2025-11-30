from django.contrib import admin
from django.urls import path
from django.conf import settings
from django.conf.urls.static import static
from dashboard import views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', views.upload_dataset, name='upload'),
    path('delete/<int:dataset_id>/', views.delete_dataset, name='delete_dataset'),
    path('visualize/<int:dataset_id>/', views.visualize, name='visualize'),
    path('api/dimcompare/<int:dataset_id>/', views.compute_dimcompare, name='compute_dimcompare'),
    path('api/bardar/<int:dataset_id>/', views.compute_bardar, name='compute_bardar'),


] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)