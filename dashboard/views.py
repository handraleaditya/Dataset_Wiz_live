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
            cluster_info = find_optimal_clusters(scaled_data)
            n_clusters = cluster_info['optimal_k']
        else:
            n_clusters = int(data.get('n_clusters', 5))
            
        # Perform clustering
        kmeans = KMeans(n_clusters=n_clusters, random_state=42)
        clusters = kmeans.fit_predict(scaled_data)

        # Calculate clustering metrics (raw) for the chosen method
        silhouette = silhouette_score(reduced_data, clusters)
        calinski = calinski_harabasz_score(reduced_data, clusters)
        davies = davies_bouldin_score(reduced_data, clusters)
        sdbw = calculate_sdbw(reduced_data, clusters)

        # For consistent normalization across views, compute raw metrics for all
        # supported methods to derive min/max (per current dataset + n_clusters)
        all_methods = {
            'pca': PCA(n_components=2),
            'tsne': TSNE(n_components=2, random_state=42),
            'umap': UMAP(n_components=2, random_state=42),
            'mds': MDS(n_components=2, random_state=42, n_init=4, dissimilarity='euclidean')
        }

        all_scores = {
            'silhouette': [],
            'calinski': [],
            'calinski_log': [],
            'davies': [],
            'sdbw': []
        }

        for m_name, reducer in all_methods.items():
            rd = reducer.fit_transform(scaled_data)
            km = KMeans(n_clusters=n_clusters, random_state=42)
            cl = km.fit_predict(rd)
            sil = silhouette_score(rd, cl)
            cal = calinski_harabasz_score(rd, cl)
            dav = davies_bouldin_score(rd, cl)
            sd = calculate_sdbw(rd, cl)
            all_scores['silhouette'].append(sil)
            all_scores['calinski'].append(cal)
            all_scores['calinski_log'].append(np.log1p(cal))
            all_scores['davies'].append(dav)
            all_scores['sdbw'].append(sd)

        # Compute normalized values for the chosen method using min-max (with log for Calinski)
        def minmax(val, arr):
            mn = float(np.min(arr))
            mx = float(np.max(arr))
            if mx - mn == 0:
                return 0.0
            return float((val - mn) / (mx - mn))

        silhouette_n = minmax(silhouette, all_scores['silhouette'])
        calinski_n = minmax(np.log1p(calinski), all_scores['calinski_log'])
        davies_n = 1.0 - minmax(davies, all_scores['davies'])
        sdbw_n = 1.0 - minmax(sdbw, all_scores['sdbw'])

        normalized_metrics = {
            'silhouette': silhouette_n,
            'calinski': calinski_n,
            'davies': davies_n,
            'sdbw': sdbw_n
        }
        # Aggregate score: mean of normalized metrics
        score = float(np.mean(list(normalized_metrics.values())))
        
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
            'metrics': {
                'raw': {
                    'silhouette': float(silhouette),
                    'calinski': float(calinski),
                    'davies': float(davies),
                    'sdbw': float(sdbw)
                },
                'normalized': normalized_metrics,
                'score': score
            }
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
        
        # First pass to collect all scores
        for method_name, reducer in methods.items():
            reduced_data = reducer.fit_transform(scaled_data)
            kmeans = KMeans(n_clusters=n_clusters, random_state=42)
            clusters = kmeans.fit_predict(reduced_data)
            
            silhouette = silhouette_score(reduced_data, clusters)
            calinski = calinski_harabasz_score(reduced_data, clusters)
            davies = davies_bouldin_score(reduced_data, clusters)
            sdbw = calculate_sdbw(reduced_data, clusters)
            
            all_scores['silhouette'].append(silhouette)
            all_scores['calinski'].append(calinski)
            all_scores['davies'].append(davies)
            all_scores['sdbw'].append(sdbw)
        
        # Second pass to normalize scores
        for method_name, reducer in methods.items():
            reduced_data = reducer.fit_transform(scaled_data)
            kmeans = KMeans(n_clusters=n_clusters, random_state=42)
            clusters = kmeans.fit_predict(reduced_data)
            
            silhouette = silhouette_score(reduced_data, clusters)
            calinski = calinski_harabasz_score(reduced_data, clusters)
            davies = davies_bouldin_score(reduced_data, clusters)
            sdbw = calculate_sdbw(reduced_data, clusters)
            
            # Store raw metrics
            raw_metrics = {
                'silhouette': float(silhouette),
                'calinski': float(calinski),
                'davies': float(davies),
                'sdbw': float(sdbw)
            }
            
            # Normalize scores between 0 and 1 (min-max), with log for Calinski
            def mm(val, arr):
                mn = min(arr)
                mx = max(arr)
                return 0.0 if mx == mn else (val - mn) / (mx - mn)

            normalized_metrics = {
                'silhouette': mm(silhouette, all_scores['silhouette']),
                'calinski': mm(np.log1p(calinski), list(np.log1p(np.array(all_scores['calinski'])))),
                'davies': 1 - mm(davies, all_scores['davies']),
                'sdbw': 1 - mm(sdbw, all_scores['sdbw'])
            }
            
            # Aggregate score: mean of normalized metrics (invariant to axis ordering)
            # More robust than polygon area, which depends on arbitrary metric arrangement
            aggregate_score = float(np.mean(list(normalized_metrics.values())))
            
            results[method_name] = {
                'raw_metrics': raw_metrics,
                'normalized_metrics': normalized_metrics,
                'aggregate_score': aggregate_score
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