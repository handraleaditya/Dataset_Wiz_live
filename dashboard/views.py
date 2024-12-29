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
from .models import Dataset
from .utils import find_optimal_clusters
import json
import traceback  # For detailed error tracking
from django.views.decorators.csrf import ensure_csrf_cookie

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
def compute_dimcompare(request, dataset_id):
    try:
        # Get dataset and read CSV
        dataset = get_object_or_404(Dataset, pk=dataset_id)
        df = pd.read_csv(dataset.file.path)
        
        # Extract parameters from request
        method = request.data.get('method', 'pca')
        auto_detect = request.data.get('auto_detect', False)
        
        # Handle n_clusters based on auto_detect
        if auto_detect:
            # Don't try to get n_clusters from request if auto_detect is True
            n_clusters = None
        else:
            # Use default of 5 if not provided
            n_clusters = int(request.data.get('n_clusters', 5))
        
        selected_features = request.data.get('features', dataset.columns['numeric'][:4])
        
        # Convert categorical values to numeric
        numeric_columns = df.select_dtypes(include=[np.number]).columns
        categorical_columns = df.select_dtypes(exclude=[np.number]).columns
        
        print(f"Numeric columns: {numeric_columns}")
        print(f"Categorical columns: {categorical_columns}")
        
        # Process the data
        df_processed = df.copy()
        categorical_mappings = {}
        
        for col in categorical_columns:
            unique_values = df[col].unique()
            mapping = {val: idx for idx, val in enumerate(unique_values)}
            categorical_mappings[col] = mapping
            df_processed[col] = df[col].map(mapping)
        
        df_processed = df_processed.fillna(df_processed.mean())
        
        # Standardize the data
        scaler = StandardScaler()
        scaled_data = scaler.fit_transform(df_processed[numeric_columns])
        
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
            # Use the find_optimal_clusters function
            cluster_info = find_optimal_clusters(scaled_data)
            n_clusters = cluster_info['optimal_k']
            silhouette = cluster_info['optimal_score']
        
        # Ensure n_clusters is valid
        n_clusters = max(2, min(10, n_clusters))
        
        # Perform clustering with determined number of clusters
        kmeans = KMeans(n_clusters=n_clusters, random_state=42)
        clusters = kmeans.fit_predict(scaled_data)
        
        if not auto_detect:
            # Calculate silhouette score for manual clustering
            silhouette = silhouette_score(scaled_data, clusters)
        
        # Calculate cluster statistics
        cluster_stats = []
        for cluster in range(n_clusters):
            cluster_mask = clusters == cluster
            cluster_data = df_processed[cluster_mask]
            other_data = df_processed[~cluster_mask]
            
            differences = {}
            for feature in selected_features:
                if feature in numeric_columns:
                    cluster_mean = float(cluster_data[feature].mean())
                    other_mean = float(other_data[feature].mean())
                    
                    if other_mean != 0:
                        diff_percent = ((cluster_mean - other_mean) / abs(other_mean)) * 100
                    else:
                        diff_percent = 0 if cluster_mean == 0 else 100
                        
                    differences[feature] = 0.0 if np.isnan(diff_percent) else float(diff_percent)
            
            cluster_stats.append({
                'cluster': int(cluster),
                'size': int(cluster_mask.sum()),
                'differences': differences
            })
        
        # Prepare response data
        points = []
        for i in range(len(reduced_data)):
            point_features = {}
            for feature in selected_features:
                if feature in numeric_columns:
                    val = df_processed.iloc[i][feature]
                    point_features[feature] = float(val) if not np.isnan(val) else 0.0
                else:
                    numeric_val = df_processed.iloc[i][feature]
                    reverse_mapping = {v: k for k, v in categorical_mappings[feature].items()}
                    point_features[feature] = reverse_mapping[numeric_val]
            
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
            'feature_types': {
                'numeric': numeric_columns.tolist(),
                'categorical': categorical_columns.tolist()
            },
            'cluster_info': {
                'optimal_k': int(n_clusters),
                'silhouette_score': float(silhouette),
                'auto_detected': auto_detect
            }
        }
        
        return JsonResponse(response_data)
        
    except Exception as e:
        print(f"Error in compute_dimcompare: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)
    """
    Compute dimensionality reduction and clustering for visualization.
    """
    try:
        # Get dataset and read CSV
        dataset = get_object_or_404(Dataset, pk=dataset_id)
        df = pd.read_csv(dataset.file.path)
        
        # Convert categorical values to numeric
        # First, identify numeric and categorical columns
        numeric_columns = df.select_dtypes(include=[np.number]).columns
        categorical_columns = df.select_dtypes(exclude=[np.number]).columns
        
        print(f"Numeric columns: {numeric_columns}")
        print(f"Categorical columns: {categorical_columns}")
        
        # Handle categorical columns by converting them to numeric
        df_processed = df.copy()
        categorical_mappings = {}
        
        for col in categorical_columns:
            # Create a mapping for unique values
            unique_values = df[col].unique()
            mapping = {val: idx for idx, val in enumerate(unique_values)}
            categorical_mappings[col] = mapping
            
            # Convert to numeric using the mapping
            df_processed[col] = df[col].map(mapping)
        
        # Now all columns are numeric
        # Fill any remaining NaN values with mean of the column
        df_processed = df_processed.fillna(df_processed.mean())
        
        # Extract parameters from request
        method = request.data.get('method', 'pca')
        auto_detect = request.data.get('auto_detect', False)
        n_clusters = int(request.data.get('n_clusters', 5))
        
        # Get all columns for processing
        all_columns = df_processed.columns.tolist()
        selected_features = request.data.get('features', all_columns[:4])
        
        # Standardize the data
        scaler = StandardScaler()
        scaled_data = scaler.fit_transform(df_processed[all_columns])
        
        # Perform dimensionality reduction
        if method == 'pca':
            reducer = PCA(n_components=2)
        elif method == 'tsne':
            reducer = TSNE(n_components=2, random_state=42)
        else:
            reducer = MDS(n_components=2, random_state=42)
            
        reduced_data = reducer.fit_transform(scaled_data)
        
        # Perform clustering
        kmeans = KMeans(n_clusters=n_clusters, random_state=42)
        clusters = kmeans.fit_predict(scaled_data)
        
        # Calculate cluster statistics
        cluster_stats = []
        for cluster in range(n_clusters):
            cluster_mask = clusters == cluster
            cluster_data = df_processed[cluster_mask]
            other_data = df_processed[~cluster_mask]
            
            differences = {}
            for feature in selected_features:
                cluster_mean = float(cluster_data[feature].mean())
                other_mean = float(other_data[feature].mean())
                
                if other_mean != 0:
                    diff_percent = ((cluster_mean - other_mean) / abs(other_mean)) * 100
                else:
                    diff_percent = 0 if cluster_mean == 0 else 100
                    
                differences[feature] = 0.0 if np.isnan(diff_percent) else float(diff_percent)
            
            # For categorical features, also include most common value
            categorical_info = {}
            for col in categorical_columns:
                if col in selected_features:
                    # Get most common original category
                    reverse_mapping = {v: k for k, v in categorical_mappings[col].items()}
                    numeric_value = cluster_data[col].mode()[0]
                    categorical_info[col] = reverse_mapping[numeric_value]
            
            cluster_stats.append({
                'cluster': int(cluster),
                'size': int(cluster_mask.sum()),
                'differences': differences,
                'categorical_values': categorical_info
            })
        
        # Prepare point data
        points = []
        for i in range(len(reduced_data)):
            point_features = {}
            
            # Include both numeric and original categorical values
            for col in selected_features:
                if col in categorical_columns:
                    # Get original categorical value
                    numeric_val = df_processed.iloc[i][col]
                    reverse_mapping = {v: k for k, v in categorical_mappings[col].items()}
                    point_features[col] = reverse_mapping[numeric_val]
                else:
                    val = df_processed.iloc[i][col]
                    point_features[col] = float(val) if not np.isnan(val) else 0.0
            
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
            'feature_types': {
                'numeric': numeric_columns.tolist(),
                'categorical': categorical_columns.tolist()
            }
        }
        
        return JsonResponse(response_data)
        
    except Exception as e:
        print(f"Error in compute_dimcompare: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)