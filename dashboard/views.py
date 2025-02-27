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
from django.contrib import messages

from scipy.spatial.distance import pdist, squareform

from sklearn.metrics import silhouette_score, calinski_harabasz_score, davies_bouldin_score




@ensure_csrf_cookie
def visualize(request, dataset_id):
    dataset = get_object_or_404(Dataset, pk=dataset_id)
    return render(request, 'dashboard/visualize.html', {'dataset': dataset})


def upload_dataset(request):
    if request.method == 'POST':
        try:
            dataset = Dataset(
                name=request.POST['name'],
                description=request.POST.get('description', ''),
                file=request.FILES['file']
            )
            dataset.save()
            messages.success(request, 'Dataset uploaded successfully!')
            return redirect('visualize', dataset_id=dataset.id)
        except Exception as e:
            messages.error(request, f'Error uploading dataset: {str(e)}')
    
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
        
        # Handle missing values
        # First, fill NaN with mean for each column
        for column in numeric_df.columns:
            column_mean = numeric_df[column].mean()
            numeric_df[column] = numeric_df[column].fillna(column_mean)
        
        # Now standardize the data
        scaler = StandardScaler()
        scaled_data = scaler.fit_transform(numeric_df)
        
        # Perform dimensionality reduction
        if method == 'pca':
            reducer = PCA(n_components=2)
        elif method == 'tsne':
            reducer = TSNE(n_components=2, random_state=42)
        else:
            reducer = MDS(n_components=2, random_state=42)
            
        reduced_data = reducer.fit_transform(scaled_data)
        
        # Handle clustering
        if auto_detect:
            cluster_info = find_optimal_clusters(scaled_data)
            n_clusters = cluster_info['optimal_k']
        else:
            n_clusters = int(data.get('n_clusters', 5))
            
        # Perform clustering
        kmeans = KMeans(n_clusters=n_clusters, random_state=42)
        clusters = kmeans.fit_predict(scaled_data)

        # Calculate clustering metrics
        silhouette = silhouette_score(reduced_data, clusters)
        calinski = calinski_harabasz_score(reduced_data, clusters)
        davies = davies_bouldin_score(reduced_data, clusters)
        dunn = calculate_dunn_index(reduced_data, clusters)

        # Normalize Calinski-Harabasz and Davies-Bouldin scores
        max_calinski = 1000  # Adjust based on your data
        max_davies = 2  # Adjust based on your data
        
        metrics = {
            'silhouette': float(silhouette),  # Already in [-1, 1]
            'calinski_normalized': float(calinski / 10000.0),  # Normalize with higher max value
            'davies_normalized': float(davies / 2.0),  # Normalize Davies-Bouldin
            'dunn': float(dunn)  # Keep as is, already small
        }
        
        # Calculate cluster statistics
        cluster_stats = []
        for cluster in range(n_clusters):
            cluster_mask = clusters == cluster
            cluster_data = numeric_df[cluster_mask]
            other_data = numeric_df[~cluster_mask]
            
            differences = {}
            for feature in selected_features:
                if feature in numeric_df.columns:
                    cluster_mean = float(cluster_data[feature].mean())
                    other_mean = float(other_data[feature].mean())
                    if other_mean != 0:
                        diff_percent = ((cluster_mean - other_mean) / abs(other_mean)) * 100
                    else:
                        diff_percent = 0 if cluster_mean == 0 else 100
                    differences[feature] = float(diff_percent)
            
            cluster_stats.append({
                'cluster': int(cluster),
                'size': int(cluster_mask.sum()),
                'differences': differences
            })
        
        # Prepare point data
        points = []
        for i in range(len(reduced_data)):
            point_features = {}
            for feature in selected_features:
                if feature in numeric_df.columns:
                    val = numeric_df.iloc[i][feature]
                    # Handle any remaining NaN values (shouldn't happen, but just in case)
                    if pd.isna(val):
                        val = numeric_df[feature].mean()
                    point_features[feature] = float(val)
            
            points.append({
                'x': float(reduced_data[i, 0]),
                'y': float(reduced_data[i, 1]),
                'cluster': int(clusters[i]),
                'features': point_features
            })
        
        response_data = {
            'points': points,
            'cluster_stats': cluster_stats,
            'features': selected_features,
            'metrics': metrics
        }
        
        if auto_detect:
            response_data['detected_clusters'] = n_clusters
        
        return JsonResponse(response_data)
        
    except Exception as e:
        print(f"Error in compute_dimcompare: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)
    


def calculate_dunn_index(data, labels):
    """
    Calculate the Dunn Index for clustering evaluation.
    Higher values indicate better clustering.
    """
    # Convert data to distance matrix
    dist_matrix = squareform(pdist(data))
    
    n_clusters = len(np.unique(labels))
    
    if n_clusters <= 1:
        return 0
        
    # Calculate minimum inter-cluster distance
    min_inter_cluster = float('inf')
    max_intra_cluster = 0
    
    for i in range(n_clusters):
        # Get points in cluster i
        cluster_i = np.where(labels == i)[0]
        
        # Calculate maximum intra-cluster distance for cluster i
        if len(cluster_i) > 1:
            intra_dist = dist_matrix[np.ix_(cluster_i, cluster_i)]
            max_intra_cluster = max(max_intra_cluster, np.max(intra_dist))
        
        # Calculate minimum inter-cluster distance
        for j in range(i + 1, n_clusters):
            cluster_j = np.where(labels == j)[0]
            inter_dist = dist_matrix[np.ix_(cluster_i, cluster_j)]
            min_inter_cluster = min(min_inter_cluster, np.min(inter_dist))
    
    if max_intra_cluster == 0:
        return 0
        
    return min_inter_cluster / max_intra_cluster



# bardar cahrt
@api_view(['POST'])
def compute_bardar(request, dataset_id):
    try:
        dataset = get_object_or_404(Dataset, pk=dataset_id)
        df = pd.read_csv(dataset.file.path)
        
        # Get numeric data and handle NaN values
        numeric_df = df[dataset.columns['numeric']].copy()
        for column in numeric_df.columns:
            numeric_df.loc[:, column] = numeric_df[column].fillna(numeric_df[column].mean())
        
        # Standardize the data
        scaled_data = StandardScaler().fit_transform(numeric_df)
        
        n_clusters = int(request.data.get('n_clusters', 5))
        
        # Calculate metrics for each method
        methods = {
            'pca': PCA(n_components=2),
            'tsne': TSNE(n_components=2, random_state=42),
            'mds': MDS(n_components=2, random_state=42)
        }
        
        results = {}
        all_scores = {
            'silhouette': [], 
            'calinski': [], 
            'davies': [],
            'dunn': []
        }
        
        # First pass to collect all scores
        for method_name, reducer in methods.items():
            reduced_data = reducer.fit_transform(scaled_data)
            kmeans = KMeans(n_clusters=n_clusters, random_state=42)
            clusters = kmeans.fit_predict(reduced_data)
            
            silhouette = silhouette_score(reduced_data, clusters)
            calinski = calinski_harabasz_score(reduced_data, clusters)
            davies = davies_bouldin_score(reduced_data, clusters)
            dunn = calculate_dunn_index(reduced_data, clusters)
            
            all_scores['silhouette'].append(silhouette)
            all_scores['calinski'].append(calinski)
            all_scores['davies'].append(davies)
            all_scores['dunn'].append(dunn)
        
        # Second pass to normalize scores
        for method_name, reducer in methods.items():
            reduced_data = reducer.fit_transform(scaled_data)
            kmeans = KMeans(n_clusters=n_clusters, random_state=42)
            clusters = kmeans.fit_predict(reduced_data)
            
            silhouette = silhouette_score(reduced_data, clusters)
            calinski = calinski_harabasz_score(reduced_data, clusters)
            davies = davies_bouldin_score(reduced_data, clusters)
            dunn = calculate_dunn_index(reduced_data, clusters)
            
            # Store raw metrics
            raw_metrics = {
                'silhouette': float(silhouette),
                'calinski': float(calinski),
                'davies': float(davies),
                'dunn': float(dunn)
            }
            
            # Normalize scores between 0 and 1
            normalized_metrics = {
                'silhouette': (silhouette - min(all_scores['silhouette'])) / 
                             (max(all_scores['silhouette']) - min(all_scores['silhouette'])),
                'calinski': (calinski - min(all_scores['calinski'])) / 
                           (max(all_scores['calinski']) - min(all_scores['calinski'])),
                'davies': 1 - (davies - min(all_scores['davies'])) /  # Invert davies as lower is better
                         (max(all_scores['davies']) - min(all_scores['davies'])),
                'dunn': (dunn - min(all_scores['dunn'])) /
                       (max(all_scores['dunn']) - min(all_scores['dunn']))
            }
            
            # Calculate area (average of normalized scores)
            area = float(np.mean(list(normalized_metrics.values())))
            
            results[method_name] = {
                'raw_metrics': raw_metrics,
                'normalized_metrics': normalized_metrics,
                'area': area
            }
        
        return JsonResponse({
            'metrics': results,
            'methods': list(methods.keys()),
            'metric_names': ['silhouette', 'calinski', 'davies', 'dunn']
        })
        
    except Exception as e:
        print(f"Error in compute_bardar: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)