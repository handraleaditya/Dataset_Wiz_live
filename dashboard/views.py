import pandas as pd
import numpy as np
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE, MDS
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from django.shortcuts import render, get_object_or_404
from django.http import JsonResponse
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Dataset
from .utils import find_optimal_clusters
import json
import traceback  # For detailed error tracking
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.csrf import csrf_exempt



@ensure_csrf_cookie
def visualize(request, dataset_id):
    dataset = get_object_or_404(Dataset, pk=dataset_id)
    return render(request, 'dashboard/visualize.html', {'dataset': dataset})


def upload_dataset(request):
    if request.method == 'POST':
        dataset = Dataset(
            name=request.POST['name'],
            description=request.POST['description'],
            file=request.FILES['file']
        )
        
        # Read CSV and store metadata
        df = pd.read_csv(request.FILES['file'])
        dataset.n_rows, dataset.n_columns = df.shape
        dataset.columns = {
            'numeric': df.select_dtypes(include=[np.number]).columns.tolist(),
            'categorical': df.select_dtypes(exclude=[np.number]).columns.tolist()
        }
        dataset.save()
        
    datasets = Dataset.objects.all().order_by('-uploaded_at')
    return render(request, 'dashboard/upload.html', {'datasets': datasets})

def visualize(request, dataset_id):
    dataset = get_object_or_404(Dataset, pk=dataset_id)
    return render(request, 'dashboard/visualize.html', {'dataset': dataset})

@api_view(['POST'])
@csrf_exempt
def compute_dimcompare(request, dataset_id):
    try:
        # Get dataset and read CSV
        dataset = get_object_or_404(Dataset, pk=dataset_id)
        df = pd.read_csv(dataset.file.path)
        
        # Parse the request data
        if isinstance(request.data, dict):
            data = request.data
        else:
            data = json.loads(request.data)
        
        # Extract parameters
        method = data.get('method', 'pca')
        auto_detect = data.get('auto_detect', False)
        selected_features = data.get('features', [])
        
        # Process and standardize data
        numeric_df = df[dataset.columns['numeric']]
        scaled_data = StandardScaler().fit_transform(numeric_df)
        
        # Determine number of clusters
        if auto_detect:
            n_clusters = find_optimal_clusters(scaled_data)
        else:
            n_clusters = int(data.get('n_clusters', 5))
            
        # Perform clustering
        kmeans = KMeans(n_clusters=n_clusters, random_state=42)
        clusters = kmeans.fit_predict(scaled_data)
        
        # Perform dimensionality reduction
        if method == 'pca':
            reducer = PCA(n_components=2)
        elif method == 'tsne':
            reducer = TSNE(n_components=2, random_state=42)
        else:
            reducer = MDS(n_components=2, random_state=42)
            
        reduced_data = reducer.fit_transform(scaled_data)
        
        # Prepare response data
        response_data = {
            'points': [
                {
                    'x': float(reduced_data[i, 0]),
                    'y': float(reduced_data[i, 1]),
                    'cluster': int(clusters[i]),
                    'features': {
                        feature: float(numeric_df.iloc[i][feature])
                        for feature in selected_features
                        if feature in numeric_df.columns
                    }
                }
                for i in range(len(reduced_data))
            ],
            'detected_clusters': n_clusters if auto_detect else None
        }
        
        return JsonResponse(response_data)
        
    except Exception as e:
        print(f"Error in compute_dimcompare: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)