# DatasetWizv3: Interactive Visual Analytics for High-Dimensional Data

## Table of Contents
1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Key Features](#key-features)
4. [Data Management & Workflow](#data-management--workflow)
5. [Algorithms & Techniques](#algorithms--techniques)
6. [Interactive Visualization Features](#interactive-visualization-features)
7. [Clustering & Metrics](#clustering--metrics)
8. [Implementation Details & Rationale](#implementation-details--rationale)
9. [Libraries & Dependencies](#libraries--dependencies)
10. [Extensibility & Future Work](#extensibility--future-work)
11. [Limitations & Considerations](#limitations--considerations)
12. [References](#references)

---

## Project Overview

**DatasetWizv3** is a web-based platform for interactive visual analytics of high-dimensional tabular datasets. It is designed for researchers, data scientists, and students to explore, compare, and interpret complex data using state-of-the-art dimensionality reduction, clustering, and visual encoding techniques. The system emphasizes usability, reproducibility, and extensibility, making it suitable for both practical analysis and academic research.

**Key goals:**
- Enable intuitive exploration of high-dimensional data.
- Provide comparative analysis of dimensionality reduction and clustering methods.
- Support advanced interactivity (brushing, linking, zooming, toggles).
- Persist datasets for reproducible analysis.
- Serve as a reference implementation for visualization and AI research.

---

## System Architecture

### High-Level Diagram
```
flowchart TD
    A[User (Browser)] -- HTTP/JS --> B[Frontend (D3.js, Tailwind, HTML)]
    B -- AJAX/REST --> C[Backend (Django, DRF, Python)]
    C -- ORM --> D[Database (SQLite)]
    C -- File I/O --> E[Media Storage (CSV Datasets)]
```

### Components
- **Frontend:**
  - HTML templates (Jinja/Django)
  - D3.js for all visualizations (DimCompare, BarDar)
  - Tailwind CSS for modern, responsive UI
  - JavaScript for interactivity, AJAX, and UI logic
- **Backend:**
  - Django 5.1.2 (MVC framework)
  - Django REST Framework (API endpoints)
  - scikit-learn, umap-learn, numpy, pandas for analytics
  - Custom clustering metrics (S_Dbw)
- **Persistence:**
  - SQLite database for metadata
  - File storage for uploaded CSVs

---

## Key Features

### 1. Dataset Management
- Upload CSV datasets via web UI
- Automatic type inference (numeric/categorical)
- Persistent storage: previously uploaded datasets are always available (no need to re-upload)
- Dataset metadata (name, description, columns, size, upload date)

### 2. DimCompare Visualization
- Dual-view comparison of dimensionality reduction methods (PCA, t-SNE, UMAP)
- User-selectable features for cluster annotation (3-5 features)
- Interactive scatterplots with cluster glyphs, density hulls, and points
- Brushing and selection with on-the-fly statistical summaries
- Linked views: cluster selection in one view highlights in the other
- Metrics panel: normalized clustering scores (Silhouette, Calinski-Harabasz, Davies-Bouldin, S_Dbw)

### 3. BarDar Chart
- Radar and bar chart comparison of clustering quality across methods
- Drag-and-drop reordering of methods for visual comparison
- Visualizes area (aggregate metric) for each method

### 4. Advanced Interactivity
- Brushing (Shift+drag) for selection and local statistics
- Zooming and panning (mouse, buttons, middle mouse)
- Toggle controls for glyphs, densities, points
- Tooltips and detailed cluster glyphs
- Feature selection with variance-based ranking

---

## Data Management & Workflow

### Data Loading & Storage
- Users upload CSV files via the web interface.
- Each dataset is stored as a file and registered in the database with metadata.
- On upload, the system infers column types and stores numeric/categorical lists.
- All uploaded datasets remain available for future sessions (persistent, reproducible analysis).

### User Workflow
1. **Upload** a new dataset or select an existing one.
2. **Select** features for analysis (3-5 numeric features recommended).
3. **Choose** dimensionality reduction methods for each view (PCA, t-SNE, UMAP).
4. **Set** clustering parameters (number of clusters, or auto-detect).
5. **Visualize**: explore, brush, zoom, and compare clusters and methods.
6. **Analyze** metrics and detailed glyphs for interpretation.

---

## Algorithms & Techniques

### Dimensionality Reduction
- **PCA (Principal Component Analysis):**
  - Linear, fast, interpretable.
  - Pros: Simple, preserves global structure.
  - Cons: Cannot capture non-linear relationships.
- **t-SNE (t-Distributed Stochastic Neighbor Embedding):**
  - Non-linear, preserves local structure.
  - Pros: Reveals clusters, good for visualizing high-dimensional data.
  - Cons: Computationally expensive, non-deterministic, can distort global structure.
- **UMAP (Uniform Manifold Approximation and Projection):**
  - Non-linear, preserves both local and some global structure.
  - Pros: Fast, scalable, often better than t-SNE for large data.
  - Cons: More parameters, less interpretable than PCA.

### Clustering
- **KMeans:**
  - Used for all cluster assignments.
  - User can specify number of clusters, or use auto-detection (see below).
- **Auto-detect Clusters:**
  - Uses silhouette score to find optimal k (see `find_optimal_clusters` in `utils.py`).

### Clustering Metrics
- **Silhouette Score:** Measures how similar a point is to its own cluster vs. others. [-1, 1], higher is better.
- **Calinski-Harabasz Index:** Ratio of between-cluster to within-cluster dispersion. Higher is better.
- **Davies-Bouldin Index:** Average similarity of each cluster to its most similar cluster. Lower is better (inverted for visualization).
- **S_Dbw Index:** Custom metric combining density and scatter (see `sdbw.py`). Lower is better (inverted for visualization).

### Feature Selection
- Features are ranked by variance (higher variance = more informative for clustering).
- Users must select 3-5 features for cluster glyphs and statistics.

---

## Interactive Visualization Features

### DimCompare
- **Dual View:** Compare two methods side-by-side.
- **Cluster Glyphs:** Visual summary of feature differences per cluster.
- **Density Hulls:** Show spatial density of clusters.
- **Scatter Points:** Show all data points, colored by cluster.
- **Brushing:** Shift+drag to select points, see local statistics and glyphs.
- **Zoom & Pan:** Mouse wheel, middle mouse, or UI buttons.
- **Linked Views:** Cluster selection in one view highlights in the other.
- **Detailed Glyphs:** Click cluster glyphs for expanded statistics.
- **Metrics Panel:** Normalized scores for each method and cluster configuration.

### BarDar
- **Radar Chart:** Visualizes normalized metrics for each method as a polygon.
- **Bar Chart:** Shows aggregate area (performance) for each method.
- **Drag-and-Drop:** Reorder methods for comparison.

### UI Controls
- **Feature Selection:** Checkboxes, variance-ranked, tooltips for info.
- **Cluster Controls:** Manual or auto-detect number of clusters.
- **Toggles:** Show/hide glyphs, densities, points.
- **Loading Indicators:** For long computations.
- **Tooltips:** On points, bars, metrics, and features.

---

## Clustering & Metrics

### Clustering Workflow
- Data is standardized (mean=0, std=1) before clustering.
- KMeans is run on the reduced data (2D) for each method.
- Cluster statistics (mean, difference from others) are computed for selected features.
- All metrics are normalized for fair comparison across methods.

### S_Dbw Metric (Custom)
- Combines density and scatter to evaluate clustering quality.
- Implemented in `dashboard/sdbw.py` (see code for mathematical details).
- Used alongside standard metrics for robust evaluation.

---

## Implementation Details & Rationale

### Why This Architecture?
- **Django**: Robust, scalable, easy to extend, good for rapid prototyping and research.
- **D3.js**: Industry standard for custom, interactive visualizations.
- **REST API**: Decouples frontend and backend, enables future extensions (e.g., Jupyter integration).
- **Persistent Datasets**: Enables reproducibility, avoids repeated uploads, supports longitudinal studies.

### Why These Algorithms?
- **PCA, t-SNE, UMAP**: Cover the spectrum from linear to non-linear, interpretable to expressive.
- **KMeans**: Simple, fast, widely used, works well with standardized data.
- **Multiple Metrics**: No single metric is sufficient; combining them gives a more nuanced view.
- **S_Dbw**: Adds density-based evaluation, which is often missing in standard metrics.

### Interactivity Choices
- **Brushing/Linking**: Essential for exploratory data analysis; enables hypothesis generation.
- **Zoom/Pan**: Required for large datasets and detailed inspection.
- **Feature Selection**: Empowers users to focus on relevant variables.
- **Detailed Glyphs**: Support both overview and detail-on-demand (Shneiderman's mantra).

---

## Libraries & Dependencies

### Python (Backend)
- Django==5.1.2
- djangorestframework==3.15.2
- pandas==2.2.3
- numpy==2.0.2
- scikit-learn==1.5.2
- umap-learn==0.5.7
- scipy==1.14.1
- matplotlib, seaborn (for future extensions)
- See `requirements.txt` for full list and versions

### JavaScript (Frontend)
- D3.js v7.8.5 (CDN)
- Tailwind CSS (CDN)
- Vanilla JS (no frameworks)

### Other
- SQLite (default, can be swapped for Postgres)
- File storage for datasets (media/)

---

## Extensibility & Future Work

- **Support for more algorithms:** Add more DR or clustering methods (e.g., HDBSCAN, DBSCAN, LLE, Isomap).
- **Custom metrics:** Plug in new metrics via Python modules.
- **Export/Import:** Allow export of visualizations, metrics, and session state.
- **User accounts:** For private datasets and collaborative analysis.
- **Jupyter integration:** Expose API for programmatic access.
- **Scalability:** Swap SQLite for Postgres, add async task queue for large datasets.
- **Accessibility:** Improve keyboard navigation, ARIA labels, colorblind palettes.

---

## Limitations & Considerations

- **Scalability:** Current implementation is best for small-to-medium datasets (<10k rows). For larger data, backend and frontend optimizations are needed.
- **t-SNE/UMAP randomness:** Results may vary between runs; set random seeds for reproducibility.
- **Interpretability:** Non-linear methods (t-SNE, UMAP) are less interpretable than PCA.
- **Browser performance:** Large datasets may cause slow rendering or UI lag.
- **Security:** No user authentication by default; not suitable for sensitive data without extension.

---

## References
- van der Maaten, L., & Hinton, G. (2008). Visualizing Data using t-SNE. Journal of Machine Learning Research.
- McInnes, L., Healy, J., & Melville, J. (2018). UMAP: Uniform Manifold Approximation and Projection for Dimension Reduction.
- Pedregosa, F., et al. (2011). Scikit-learn: Machine Learning in Python. JMLR.
- Shneiderman, B. (1996). The Eyes Have It: A Task by Data Type Taxonomy for Information Visualizations.
- [D3.js Documentation](https://d3js.org/)
- [Django Documentation](https://docs.djangoproject.com/)
- [scikit-learn Documentation](https://scikit-learn.org/)

---

*This README was generated with careful code analysis for academic and practical completeness. For questions or contributions, please contact the project maintainer.* 