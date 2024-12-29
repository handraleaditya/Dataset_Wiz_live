from sklearn.metrics import silhouette_score, calinski_harabasz_score, davies_bouldin_score
from sklearn.cluster import KMeans
import numpy as np

def find_optimal_clusters(data, max_clusters=10, min_clusters=2):
    """Simple cluster detection using silhouette score"""
    best_score = -1
    best_k = min_clusters
    
    for k in range(min_clusters, max_clusters + 1):
        kmeans = KMeans(n_clusters=k, random_state=42)
        labels = kmeans.fit_predict(data)
        
        try:
            score = silhouette_score(data, labels)
            if score > best_score:
                best_score = score
                best_k = k
        except:
            continue
    
    return best_k