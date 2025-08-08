# DatasetWizv3: Technical Report

---

## 1. Introduction

DatasetWizv3 is a web-based platform for interactive visual analytics of high-dimensional tabular datasets. It is designed to support advanced data exploration, comparative analysis of dimensionality reduction and clustering methods, and rich interactivity for hypothesis generation and interpretation. The system is implemented using Django (backend), D3.js (frontend), and a suite of Python data science libraries. This report documents the full technical implementation, design rationale, and feature set of DatasetWizv3, with the depth and rigor required for a master thesis in visualization and AI.

---

## 2. System Overview

### 2.1 Architecture

The system follows a classic web application architecture, with a clear separation between backend (Python/Django), frontend (HTML/JS/D3), and persistent storage (database and file system).

```mermaid
flowchart TD
    User[User (Browser)]
    Frontend[Frontend (HTML, JS, D3, Tailwind)]
    Backend[Backend (Django, DRF, Python)]
    DB[(SQLite DB)]
    Media[(CSV Files)]
    User -- HTTP/JS --> Frontend
    Frontend -- AJAX/REST --> Backend
    Backend -- ORM --> DB
    Backend -- File I/O --> Media
```

### 2.2 Data Flow

- User uploads a CSV dataset via the web UI.
- Backend processes the file, extracts metadata, and stores both the file and metadata.
- User selects features, methods, and parameters for visualization.
- Frontend sends AJAX requests to backend API endpoints for computation (dimensionality reduction, clustering, metrics).
- Backend returns results as JSON; frontend renders interactive visualizations using D3.js.

---

## 3. Backend Implementation

### 3.1 Django Project Structure

- `datasetwiz/`: Django project settings, URLs, WSGI/ASGI.
- `dashboard/`: Main app containing models, views, templates, static files, and utilities.

### 3.2 Models

**File:** `dashboard/models.py`

- **Dataset model:** Stores dataset name, description, file, upload time, column metadata, and shape.
- **Metadata extraction:** On save, reads CSV, infers numeric/categorical columns, stores as JSON.
- **Persistence:** All uploaded datasets are stored and listed for future use.

**Key code:**
```python
class Dataset(models.Model):
    ...
    def save(self, *args, **kwargs):
        ...
        df = pd.read_csv(self.file.path)
        self.n_rows, self.n_columns = df.shape
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
        self.columns = {
            'numeric': numeric_cols,
            'categorical': categorical_cols,
            'all': df.columns.tolist()
        }
        ...
```

### 3.3 Views and API Endpoints

**File:** `dashboard/views.py`

- **Upload:** Handles file upload, metadata extraction, and dataset registration.
- **Visualization:** Renders main UI, passes dataset metadata to frontend.
- **API endpoints:**
  - `/api/dimcompare/<dataset_id>/`: POST, computes dimensionality reduction, clustering, metrics, and returns data for visualization.
  - `/api/bardar/<dataset_id>/`: POST, computes metrics for all methods for BarDar chart.

**Key code:**
```python
@api_view(['POST'])
def compute_dimcompare(request, dataset_id):
    ...
    # Dimensionality reduction
    if method == 'pca':
        pca = PCA(n_components=2)
        reduced_data = pca.fit_transform(scaled_data)
    elif method == 'tsne':
        tsne = TSNE(n_components=2, random_state=42)
        reduced_data = tsne.fit_transform(scaled_data)
    elif method == 'umap':
        umap_reducer = UMAP(n_components=2, random_state=42)
        reduced_data = umap_reducer.fit_transform(scaled_data)
    ...
    # Clustering
    if auto_detect:
        cluster_info = find_optimal_clusters(scaled_data)
        n_clusters = cluster_info['optimal_k']
    else:
        n_clusters = int(data.get('n_clusters', 5))
    kmeans = KMeans(n_clusters=n_clusters, random_state=42)
    clusters = kmeans.fit_predict(scaled_data)
    ...
```

### 3.4 Utility Modules

- **Clustering auto-detection:** `dashboard/utils.py`
  - Uses silhouette score to find optimal k.
- **S_Dbw metric:** `dashboard/sdbw.py`
  - Custom implementation for density-based cluster evaluation.

### 3.5 Data Persistence

- **Database:** SQLite (default), stores dataset metadata.
- **File storage:** Uploaded CSVs stored in `media/datasets/`.
- **All datasets are persistent and available for future sessions.**

---

## 4. Frontend Implementation

### 4.1 Template Structure

- **Base template:** `dashboard/templates/dashboard/base.html`
- **Upload page:** `dashboard/templates/dashboard/upload.html`
- **Visualization page:** `dashboard/templates/dashboard/visualize.html`

### 4.2 JavaScript Modules

- **DimCompare:** `dashboard/static/dashboard/js/dimcompare.js`
  - Main class for dual-view scatterplots, cluster glyphs, metrics, and interactivity.
- **BarDar:** `dashboard/static/dashboard/js/bardar.js`
  - Class for radar and bar chart comparison of clustering methods.
- **BarDar Stacked:** `dashboard/static/dashboard/js/bardar-stacked.js`
  - Alternative visualization with stacked bar charts showing metric breakdown.

### 4.3 UI Controls and Interactivity

- **Feature selection:** Full-width layout with variance-ranked features, visual bar charts showing relative variance with logarithmic scaling, tooltips with detailed statistics, scrollable list for efficient handling of many features.
- **Cluster controls:** Manual/auto-detect, number input.
- **Toggles:** Show/hide glyphs, densities, points.
- **Brushing:** Shift+drag for selection.
- **Zooming:** Mouse wheel, middle mouse, UI buttons.
- **Metrics panel:** Normalized scores for each method.

### 4.4 Data Fetching and Rendering

- **AJAX:** Fetches data from backend endpoints for visualization.
- **D3.js:** Renders all visualizations, handles interactivity, tooltips, and dynamic updates.

---

## 5. Algorithms and Techniques

### 5.1 Dimensionality Reduction

- **PCA:** Linear, fast, interpretable. Preserves global structure, but not non-linear relationships.
- **t-SNE:** Non-linear, preserves local structure, reveals clusters. Computationally expensive, can distort global structure.
- **UMAP:** Non-linear, preserves local and some global structure. Fast, scalable, but less interpretable.

**Implementation:**
- All methods reduce data to 2D for visualization.
- Standardization (mean=0, std=1) is applied before reduction.

### 5.2 Clustering

- **KMeans:** Used for all cluster assignments.
- **Auto-detection:** Uses silhouette score to select optimal k (see `find_optimal_clusters`).

### 5.3 Clustering Metrics

- **Silhouette Score:** [-1, 1], higher is better.
- **Calinski-Harabasz Index:** Higher is better.
- **Davies-Bouldin Index:** Lower is better (inverted for visualization).
- **S_Dbw Index:** Custom, combines density and scatter, lower is better (inverted).

### 5.4 Feature Selection

- Features are ranked by variance.
- Users must select 3-5 features for cluster glyphs and statistics.

---

## 6. Interactive Features

### 6.1 Brushing

- **Implementation:** D3 brush, activated with Shift+drag.
- **Function:** Selects points, shows local statistics and temporary glyphs.
- **Code:** See `addBrushingFeature` in `visualize.html` and `dimcompare.js`.

### 6.2 Linking

- **Implementation:** Cluster selection in one view highlights in the other.
- **Function:** Supports comparative analysis.

### 6.3 Zooming and Panning

- **Implementation:** D3 zoom, mouse wheel, middle mouse, and UI buttons.
- **Function:** Allows detailed inspection of dense regions.

### 6.4 Toggles

- **Implementation:** Checkboxes for glyphs, densities, points.
- **Function:** Customizes visualization for user needs.

### 6.5 Tooltips and Detailed Glyphs

- **Implementation:** D3 tooltips, click events.
- **Function:** Show feature values, cluster differences, and expanded stats.

### 6.6 Variance Visualization in Feature Selection

- **Implementation:** CSS-based bar charts with logarithmic normalization for handling large variance differences.
- **Scaling Method:** Uses log10 transformation to prevent high-variance features from making others appear as 0%.
- **Function:** Provides at-a-glance understanding of feature importance and variability across different scales.
- **Layout:** Full-width design for maximum visibility and space efficiency.
- **Scrolling:** Efficient handling of datasets with many features through scrollable container.
- **Minimum Visibility:** Ensures non-zero variances have at least 5% bar width for visibility.

### 6.7 BarDar Chart Layout

- **Implementation:** Two-column layout with radar chart on left (55% width) and bar chart on right (45% width).
- **Radar Chart:** Shows multi-dimensional comparison of clustering metrics across methods with improved label spacing.
- **Bar Chart:** Shows aggregated performance ranking with drag-and-drop reordering capability.
- **Responsive Design:** Automatically adjusts sizing for the split layout with aligned heights.

### 6.8 BarDar Stacked Chart

- **Implementation:** Alternative visualization with same radar chart but stacked bar chart showing metric breakdown.
- **Stacked Bars:** Each method shows contribution of individual metrics (Silhouette, Calinski, Davies, S-Dbw).
- **Interactive Elements:** Hover tooltips show detailed metric values and method information.
- **Color Coding:** Distinct colors for each metric type with legend for easy interpretation.
- **Drag-and-Drop:** Same reordering capability as original BarDar chart.

---

## 7. Data Management

### 7.1 Upload and Storage

- **Upload:** Web form, accepts CSV.
- **Storage:** File saved to `media/datasets/`, metadata in DB.
- **Persistence:** All datasets remain available for future sessions.

### 7.2 Metadata Extraction

- **On upload:** Reads CSV, infers column types, stores as JSON.
- **Used for:** Feature selection, visualization, and analysis.

### 7.3 Handling Missing Data

- **Strategy:** Fill NaN with column mean before analysis.
- **Rationale:** Ensures all algorithms can run without error.

### 7.4 Standardization

- **All numeric data is standardized** before dimensionality reduction and clustering.

---

## 8. Libraries and Dependencies

### 8.1 Backend (Python)

- **Django 5.1.2:** Web framework.
- **djangorestframework 3.15.2:** API endpoints.
- **pandas 2.2.3:** Data manipulation.
- **numpy 2.0.2:** Numerical computation.
- **scikit-learn 1.5.2:** PCA, t-SNE, KMeans, metrics.
- **umap-learn 0.5.7:** UMAP.
- **scipy 1.14.1:** Additional metrics.
- **matplotlib, seaborn:** For future extensions.
- **See `requirements.txt` for full list and versions.**

### 8.2 Frontend (JavaScript)

- **D3.js v7.8.5:** Visualization.
- **Tailwind CSS:** Styling.
- **Vanilla JS:** UI logic.

### 8.3 Other

- **SQLite:** Default DB.
- **File storage:** For datasets.

---

## 9. Design Rationale

### 9.1 Technology Choices

- **Django:** Robust, extensible, rapid prototyping.
- **D3.js:** Custom, interactive, and academic-grade visualizations.
- **REST API:** Decouples frontend/backend, enables future extensions.
- **Persistent datasets:** Supports reproducibility and longitudinal analysis.

### 9.2 Algorithm Choices

- **PCA, t-SNE, UMAP:** Cover linear/non-linear, interpretable/expressive spectrum.
- **KMeans:** Simple, fast, effective for standardized data.
- **Multiple metrics:** No single metric suffices; combination gives nuanced view.
- **S_Dbw:** Adds density-based evaluation.

### 9.3 Interactivity

- **Brushing/Linking:** Essential for exploratory analysis.
- **Zoom/Pan:** Required for large datasets.
- **Feature selection:** Empowers user focus.
- **Detailed glyphs:** Supports overview+detail.

---

## 10. Limitations and Future Work

- **Scalability:** Best for <10k rows; larger datasets need optimization.
- **t-SNE/UMAP randomness:** Results may vary; random seeds used for reproducibility.
- **Interpretability:** Non-linear methods less interpretable.
- **Browser performance:** Large datasets may slow UI.
- **Security:** No authentication; not for sensitive data without extension.

**Future work:**
- More algorithms (HDBSCAN, DBSCAN, LLE, Isomap)
- Custom metrics
- Export/import of visualizations and session state
- User accounts and collaboration
- Jupyter integration
- Accessibility improvements

---

## 11. Conclusion

DatasetWizv3 provides a robust, extensible, and academically rigorous platform for interactive visual analytics of high-dimensional data. Its architecture, algorithms, and interactivity are designed to support both practical analysis and research, with a focus on reproducibility, extensibility, and user empowerment.

---

## 12. Appendix

### 12.1 Example API Request

```http
POST /api/dimcompare/1/
Content-Type: application/json
{
  "method": "umap",
  "features": ["feature1", "feature2", "feature3"],
  "n_clusters": 5,
  "auto_detect": false
}
```

### 12.2 Example Code Snippet: Clustering Auto-Detection

```python
def find_optimal_clusters(data, max_clusters=10, min_clusters=2):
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
```

### 12.3 Example: S_Dbw Metric

See `dashboard/sdbw.py` for full implementation and mathematical details.

---

**For further details, see the codebase and contact the project maintainer.** 