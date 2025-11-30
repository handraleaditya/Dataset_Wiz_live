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
from .sdbw import S_Dbw  # Add this import at the top

# Import UMAP
from umap import UMAP
import time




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
    datasets = Dataset.objects.all().order_by('-uploaded_at')
    return render(request, 'dashboard/upload.html', {'datasets': datasets})


def delete_dataset(request, dataset_id):
    if request.method == 'POST':
        try:
            dataset = get_object_or_404(Dataset, pk=dataset_id)
            dataset.delete()
            messages.success(request, 'Dataset deleted successfully!')
        except Exception as e:
            messages.error(request, f'Error deleting dataset: {str(e)}')
    return redirect('upload')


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
        numeric_df = df[dataset.columns['numeric']].copy()
        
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
            pca = PCA(n_components=2)
            reduced_data = pca.fit_transform(scaled_data)
        elif method == 'tsne':
            tsne = TSNE(n_components=2, random_state=42)
            reduced_data = tsne.fit_transform(scaled_data)
        elif method == 'umap':
            umap_reducer = UMAP(n_components=2, random_state=42)
            reduced_data = umap_reducer.fit_transform(scaled_data)
        elif method == 'mds':
            # Metric MDS using Euclidean distances for comparability
            mds = MDS(n_components=2, random_state=42, n_init=4, dissimilarity='euclidean')
            reduced_data = mds.fit_transform(scaled_data)
        else:
            raise ValueError("Invalid method specified")
        
        # Handle clustering
        if auto_detect:
            n_clusters = find_optimal_clusters(scaled_data)
        else:
            n_clusters = int(data.get('n_clusters', 5))
            
        # Perform clustering
        kmeans = KMeans(n_clusters=n_clusters, random_state=42)
        clusters = kmeans.fit_predict(scaled_data)

        # Calculate clustering metrics
        silhouette = silhouette_score(reduced_data, clusters)
        calinski = calinski_harabasz_score(reduced_data, clusters)
        davies = davies_bouldin_score(reduced_data, clusters)
        sdbw = calculate_sdbw(reduced_data, clusters)

        # Normalize metrics
        metrics = {
            'silhouette': float(silhouette),  # Already in [-1, 1]
            'calinski_normalized': float(calinski / 10000.0),
            'davies_normalized': float(davies / 2.0),
            'sdbw_normalized': float(1 - min(sdbw / 2.0, 1.0))  # Invert and normalize S_Dbw (lower is better)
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
                'id': int(numeric_df.index[i]),  # Original row index from CSV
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
    


def calculate_sdbw(data, labels):
    """
    Calculate the S_Dbw index for clustering evaluation.
    Lower values indicate better clustering.
    """
    # Get unique cluster labels
    unique_clusters = np.unique(labels)
    n_clusters = len(unique_clusters)
    
    if n_clusters <= 1:
        return 0
    
    # Find centers (using the first point of each cluster as the center index)
    centers_index = []
    for i in range(n_clusters):
        cluster_points = np.where(labels == i)[0]
        if len(cluster_points) > 0:
            centers_index.append(cluster_points[0])  # Use first point as center
    
    # Calculate S_Dbw
    sdbw = S_Dbw(data, labels, np.array(centers_index))
    return sdbw.S_Dbw_result()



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
            'umap': UMAP(n_components=2, random_state=42),
            'mds': MDS(n_components=2, random_state=42, n_init=4, dissimilarity='euclidean')
        }
        
        results = {}
        all_scores = {
            'silhouette': [], 
            'calinski': [], 
            'davies': [],
            'sdbw': []
        }
        
        # Single pass to compute all metrics
        computed_metrics = {}
        
        start_total = time.time()
        print(f"Starting Bardar computation for dataset {dataset_id} with {n_clusters} clusters")

        for method_name, reducer in methods.items():
            method_start = time.time()
            print(f"Processing {method_name}...")
            
            reduced_data = reducer.fit_transform(scaled_data)
            fit_time = time.time()
            print(f"  {method_name} fit_transform: {fit_time - method_start:.4f}s")
            
            kmeans = KMeans(n_clusters=n_clusters, random_state=42)
            clusters = kmeans.fit_predict(reduced_data)
            cluster_time = time.time()
            print(f"  {method_name} clustering: {cluster_time - fit_time:.4f}s")
            
            silhouette = float(silhouette_score(reduced_data, clusters))
            calinski = float(calinski_harabasz_score(reduced_data, clusters))
            davies = float(davies_bouldin_score(reduced_data, clusters))
            sdbw = float(calculate_sdbw(reduced_data, clusters))
            metrics_time = time.time()
            print(f"  {method_name} metrics calculation: {metrics_time - cluster_time:.4f}s")
            
            # Store raw metrics
            computed_metrics[method_name] = {
                'silhouette': silhouette,
                'calinski': calinski,
                'davies': davies,
                'sdbw': sdbw
            }
            
            all_scores['silhouette'].append(silhouette)
            all_scores['calinski'].append(calinski)
            all_scores['davies'].append(davies)
            all_scores['sdbw'].append(sdbw)
            
            print(f"Finished {method_name} in {time.time() - method_start:.4f}s")
        
        print(f"Total computation time: {time.time() - start_total:.4f}s")

        # Normalize scores
        # Normalize scores
        # We need to normalize across all methods to ensure fair comparison
        # For Davies-Bouldin and S-Dbw, lower is better, so we invert them: 1 - normalized_value
        
        for method_name, metrics in computed_metrics.items():
            normalized_metrics = {}
            
            # Silhouette: Higher is better [-1, 1]
            # We normalize to [0, 1] based on min/max of all methods
            min_sil = min(all_scores['silhouette'])
            max_sil = max(all_scores['silhouette'])
            if max_sil == min_sil:
                normalized_metrics['silhouette'] = 1.0 if metrics['silhouette'] > 0 else 0.0
            else:
                normalized_metrics['silhouette'] = (metrics['silhouette'] - min_sil) / (max_sil - min_sil)
                
            # Calinski-Harabasz: Higher is better [0, inf]
            min_cal = min(all_scores['calinski'])
            max_cal = max(all_scores['calinski'])
            if max_cal == min_cal:
                normalized_metrics['calinski'] = 1.0
            else:
                normalized_metrics['calinski'] = (metrics['calinski'] - min_cal) / (max_cal - min_cal)
                
            # Davies-Bouldin: Lower is better [0, inf]
            # We invert so higher is better
            min_dav = min(all_scores['davies'])
            max_dav = max(all_scores['davies'])
            if max_dav == min_dav:
                normalized_metrics['davies'] = 1.0
            else:
                # Standard normalization (0=min, 1=max)
                norm_dav = (metrics['davies'] - min_dav) / (max_dav - min_dav)
                # Invert: 1 means best (lowest score), 0 means worst (highest score)
                normalized_metrics['davies'] = 1.0 - norm_dav
                
            # S-Dbw: Lower is better [0, inf]
            min_sdbw = min(all_scores['sdbw'])
            max_sdbw = max(all_scores['sdbw'])
            if max_sdbw == min_sdbw:
                normalized_metrics['sdbw'] = 1.0
            else:
                norm_sdbw = (metrics['sdbw'] - min_sdbw) / (max_sdbw - min_sdbw)
                normalized_metrics['sdbw'] = 1.0 - norm_sdbw
            
            # Calculate area (average of normalized scores)
            # This ensures the ranking matches the visual "goodness" of the metrics
            area = float(np.mean(list(normalized_metrics.values())))
            
            results[method_name] = {
                'raw_metrics': metrics,
                'normalized_metrics': normalized_metrics,
                'area': area
            }
        
        return JsonResponse({
            'metrics': results,
            'methods': list(methods.keys()),
            'metric_names': ['silhouette', 'calinski', 'davies', 'sdbw']
        })
        
    except Exception as e:
        print(f"Error in compute_bardar: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)