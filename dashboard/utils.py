from sklearn.metrics import silhouette_score
from sklearn.cluster import KMeans
import numpy as np
def find_optimal_clusters(data, max_clusters=10, min_clusters=2):
    """
    Find optimal number of clusters using silhouette score
    """
    silhouette_scores = []
    K = range(min_clusters, max_clusters + 1)
    
    # Calculate silhouette score for each k
    for k in K:
        kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
        cluster_labels = kmeans.fit_predict(data)
        
        try:
            silhouette_avg = silhouette_score(data, cluster_labels)
        except ValueError:
            # Handle cases where silhouette score cannot be computed
            silhouette_avg = -1
            
        silhouette_scores.append({
            'k': k,
            'score': float(silhouette_avg)
        })
    
    # Find the best k
    valid_scores = [s for s in silhouette_scores if s['score'] > -1]
    if not valid_scores:
        # If no valid scores, return minimum clusters
        return {
            'optimal_k': min_clusters,
            'optimal_score': 0.0,
            'all_scores': silhouette_scores
        }
    
    best_k = max(valid_scores, key=lambda x: x['score'])
    
    return {
        'optimal_k': int(best_k['k']),
        'optimal_score': float(best_k['score']),
        'all_scores': silhouette_scores
    }