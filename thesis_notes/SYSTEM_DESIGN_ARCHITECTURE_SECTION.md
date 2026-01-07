# Chapter 5: System Design and Architecture

This chapter presents the technical design and implementation of DatasetWiz, an interactive web-based visual analytics framework for the comparative analysis of dimensionality reduction methods and clustering quality assessment. The system architecture follows established software engineering principles while addressing the specific requirements of interactive visualization for high-dimensional data exploration.

## 5.1 Design Requirements

Based on the research questions (RQ1-RQ4) and the industrial context established through collaboration with Bosch GmbH, the following design requirements guided the system implementation:

**Functional Requirements:**
- FR1: Upload and parse tabular CSV datasets with automatic column type detection
- FR2: Apply multiple dimensionality reduction methods (PCA, t-SNE, UMAP, MDS) to high-dimensional data
- FR3: Perform clustering on high-dimensional feature spaces with user-configurable or automatic cluster count detection
- FR4: Calculate and display multiple clustering quality metrics (Silhouette, Calinski-Harabasz, Davies-Bouldin, S_Dbw)
- FR5: Render synchronized dual-view scatterplots for side-by-side DR comparison
- FR6: Display cluster annotations showing feature-level differences between clusters
- FR7: Support interactive exploration through brushing, zooming, panning, and linking

**Non-Functional Requirements:**
- NFR1: Response time under 10 seconds for datasets up to 10,000 samples
- NFR2: Browser compatibility with modern browsers (Chrome, Firefox, Safari)
- NFR3: No installation requirements beyond standard web browser
- NFR4: Consistent and reproducible results through fixed random seeds

## 5.2 Architectural Style and Patterns

### 5.2.1 Client-Server Architecture

The system employs a **client-server architecture** to separate the concerns of data processing from interactive visualization. This separation is motivated by the severe computational demands of the analytical pipeline. Non-linear dimensionality reduction algorithms such as t-SNE exhibit O(n²) complexity in their exact form, and even with Barnes-Hut approximation scale as O(n log n). MDS has O(n³) complexity for exact solutions. Executing these computationally expensive operations server-side ensures the client browser remains lightweight and responsive for rendering and low-latency interactions such as zooming, panning, and brushing.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            CLIENT (BROWSER)                                  │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                     PRESENTATION LAYER                                │   │
│  │   ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │   │
│  │   │  DimCompare  │  │   BarDar     │  │   BarDar     │               │   │
│  │   │  (D3.js)     │  │   (D3.js)    │  │   Stacked    │               │   │
│  │   └──────────────┘  └──────────────┘  └──────────────┘               │   │
│  │                                                                       │   │
│  │   ┌───────────────────────────────────────────────────────────────┐  │   │
│  │   │  UI Controls: Feature Selection, Clustering, Method Selection │  │   │
│  │   └───────────────────────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│                            HTTP/AJAX Requests                                │
│                            (JSON Payloads)                                   │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              SERVER                                          │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                       APPLICATION LAYER                               │   │
│  │   ┌──────────────────────────────────────────────────────────────┐   │   │
│  │   │  Django Framework (URL Routing, Sessions, CSRF Protection)   │   │   │
│  │   └──────────────────────────────────────────────────────────────┘   │   │
│  │                                                                       │   │
│  │   ┌────────────────────┐  ┌────────────────────────────────────┐     │   │
│  │   │  REST API Endpoints │  │  Template Engine (HTML Rendering)  │     │   │
│  │   │  - /api/dimcompare/ │  │                                    │     │   │
│  │   │  - /api/bardar/     │  │                                    │     │   │
│  │   └────────────────────┘  └────────────────────────────────────┘     │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                    DATA PROCESSING LAYER                              │   │
│  │   ┌────────────────┐  ┌────────────────┐  ┌────────────────────┐     │   │
│  │   │ Preprocessing  │  │   DR Module    │  │  Clustering Module │     │   │
│  │   │ (StandardScaler│  │ (PCA, t-SNE,   │  │  (K-Means, Auto-K) │     │   │
│  │   │  NaN Handling) │  │  UMAP, MDS)    │  │                    │     │   │
│  │   └────────────────┘  └────────────────┘  └────────────────────┘     │   │
│  │                                                                       │   │
│  │   ┌────────────────┐  ┌────────────────┐  ┌────────────────────┐     │   │
│  │   │ Metrics Module │  │  Annotation    │  │  Dataset Model     │     │   │
│  │   │ (Silhouette,   │  │  Calculator    │  │  (ORM, Metadata)   │     │   │
│  │   │  CH, DB, S_Dbw)│  │                │  │                    │     │   │
│  │   └────────────────┘  └────────────────┘  └────────────────────┘     │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                       PERSISTENCE LAYER                               │   │
│  │   ┌────────────────────────┐    ┌────────────────────────────────┐   │   │
│  │   │  SQLite Database       │    │  File Storage (CSV Uploads)    │   │   │
│  │   │  (Dataset Metadata)    │    │  /media/datasets/              │   │   │
│  │   └────────────────────────┘    └────────────────────────────────┘   │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Figure 5.1: Three-tier system architecture of DatasetWiz**

The system comprises three primary layers:

**Presentation Layer (Client)**: Browser-based user interface responsible for all visual rendering and user interactions. Operates entirely within the client browser without requiring specialized software installation. Implements the visualization components DimCompare and BarDar using D3.js for custom SVG rendering.

**Application Layer (Server)**: Django-based web server managing HTTP requests, session state, API routing, and security (CSRF protection, input validation). Functions as the central coordinator between client and data processing engine, implementing RESTful API endpoints for data upload, analysis requests, and results delivery.

**Data Processing Layer (Server)**: Python-based analytical engine executing computationally intensive tasks including data parsing, normalization, dimensionality reduction, clustering, and metric calculation. Leverages established scientific computing libraries (NumPy, Pandas, Scikit-learn) to ensure correctness while maintaining performance.

This layered architecture enables computational operations to execute server-side where performance can be optimized and resources scaled, while interactive operations benefit from client-side responsiveness. The design also supports future enhancements such as distributed computing for larger datasets or integration with existing industrial data pipelines.

### 5.2.2 Design Patterns

The implementation employs several established design patterns:

**Model-View-Controller (MVC)**: Django's MTV (Model-Template-View) variant separates data models (`models.py`), presentation templates (`visualize.html`), and business logic (`views.py`).

**RESTful API Pattern**: Client-server communication follows REST principles with stateless JSON-based API endpoints for analysis operations.

**Observer Pattern**: D3.js event listeners implement observer pattern for coordinated updates across visualization components (linked highlighting, synchronized zoom).

**Strategy Pattern**: Dimensionality reduction algorithms are interchangeable strategies with a common interface, enabling runtime algorithm selection.

## 5.3 Technology Stack

The implementation leverages modern web technologies and established scientific computing libraries, selected for their maturity, performance characteristics, and community support.

### 5.3.1 Frontend Technologies

| Technology | Version | Purpose |
|------------|---------|---------|
| D3.js | v7.8.5 | Custom SVG visualizations (DimCompare scatterplots, BarDar charts, cluster glyphs) |
| Vanilla JavaScript | ES6+ | Application logic, state management, event handling, async API communication |
| Tailwind CSS | v3.x | Utility-first CSS framework for responsive UI styling |
| HTML5 | - | Page structure and semantic markup |

**D3.js v7.8.5** serves as the foundation for all visualizations. D3's data-join paradigm enables efficient updates during user interactions, binding data elements to DOM elements with enter/update/exit semantics. The library was chosen over higher-level plotting libraries (Plotly, Matplotlib, Altair) for its granular, low-level control over SVG DOM, which is essential for creating novel visual encodings such as the cluster annotation glyphs and the composite BarDar chart that combines radar and bar chart elements.

**Vanilla JavaScript ES6+** handles core application logic including event handling, state management, and asynchronous API communication. This decision minimizes external dependencies while maintaining performance. Modern ES6+ features including arrow functions, destructuring, template literals, and async/await syntax ensure readable asynchronous code.

### 5.3.2 Backend Technologies

| Technology | Version | Purpose |
|------------|---------|---------|
| Django | 5.1.2 | Web framework (routing, ORM, templates, security) |
| Django REST Framework | 3.15.2 | RESTful API endpoint implementation |
| NumPy | 2.0.2 | Numerical array operations, linear algebra |
| Pandas | 2.2.3 | CSV parsing, data manipulation, feature statistics |
| Scikit-learn | 1.5.2 | PCA, t-SNE, MDS, K-Means, metrics (Silhouette, CH, DB) |
| UMAP-learn | 0.5.7 | UMAP dimensionality reduction |
| SciPy | 1.14.1 | Additional scientific computing utilities |
| SQLite | - | Lightweight relational database for metadata |

**Django 5.1.2** provides the application structure including URL routing, template rendering, Object-Relational Mapping (ORM) for metadata storage, and built-in security features. Django's CSRF protection and SQL injection prevention ensure safe handling of user data without requiring extensive security implementation.

**Scikit-learn 1.5.2** provides implementations of PCA, t-SNE, MDS, K-Means clustering, and standard clustering quality metrics. The scikit-learn t-SNE implementation uses Barnes-Hut approximation for O(n log n) complexity, making it suitable for datasets up to approximately 10,000 samples. Consistent API across algorithms enables straightforward algorithm selection at runtime.

**UMAP-learn 0.5.7** provides the Uniform Manifold Approximation and Projection implementation, chosen for its superior performance on high-dimensional data and ability to preserve both local and global structure. UMAP offers faster computation than t-SNE while producing comparable or superior results for many datasets.

**Custom S_Dbw Implementation** (`dashboard/sdbw.py`): Since Scikit-learn does not include the S_Dbw clustering validity index, we implemented this metric based on the original formulation by Halkidi and Vazirgiannis (2001). S_Dbw combines intra-cluster scatter with inter-cluster density, providing a robust validity measure that penalizes both loose clusters and overlapping cluster boundaries.

## 5.4 Data Flow and Processing Pipeline

The analytical pipeline transforms uploaded datasets through a series of modular processing stages. Understanding this data flow is essential for interpreting the visualizations correctly.

### 5.4.1 End-to-End Data Flow

```
┌─────────────┐     ┌─────────────────┐     ┌──────────────────┐
│   CSV File  │────▶│  Upload & Parse │────▶│  Metadata Store  │
│   Upload    │     │  (Pandas)       │     │  (SQLite)        │
└─────────────┘     └─────────────────┘     └──────────────────┘
                            │
                            ▼
                    ┌─────────────────┐
                    │  Preprocessing  │
                    │  - NaN Handling │
                    │  - Z-Score Norm │
                    └─────────────────┘
                            │
                            ▼
            ┌───────────────┼───────────────┐
            │               │               │
            ▼               ▼               ▼
    ┌──────────────┐ ┌──────────────┐ ┌─────────────────────┐
    │   K-Means    │ │   DR Method  │ │  Feature Selection  │
    │  Clustering  │ │  (User Pick) │ │  (Variance-Ranked)  │
    │  (High-D)    │ │  to 2D       │ │                     │
    └──────────────┘ └──────────────┘ └─────────────────────┘
            │               │               │
            └───────┬───────┘               │
                    ▼                       │
            ┌─────────────────┐             │
            │ Metrics Calc.   │             │
            │ on 2D Reduced   │◀────────────┘
            │ Data            │
            └─────────────────┘
                    │
                    ▼
            ┌─────────────────┐
            │ Cluster Stats   │
            │ (Feature Diffs) │
            └─────────────────┘
                    │
                    ▼
            ┌─────────────────┐
            │  JSON Response  │
            │  to Frontend    │
            └─────────────────┘
```

**Figure 5.2: Data processing pipeline**

### 5.4.2 Data Upload and Validation

When users upload CSV files, Django's file handling middleware manages the upload. The `Dataset` model triggers automatic processing on save:

```python
# From models.py
class Dataset(models.Model):
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    file = models.FileField(upload_to='datasets/')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    columns = models.JSONField(default=dict)
    n_rows = models.IntegerField(default=0)
    n_columns = models.IntegerField(default=0)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if self.file:
            df = pd.read_csv(self.file.path)
            self.n_rows, self.n_columns = df.shape
            
            # Automatic column type detection
            numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
            categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
            
            self.columns = {
                'numeric': numeric_cols,
                'categorical': categorical_cols,
                'all': df.columns.tolist()
            }
            super().save(*args, **kwargs)
```

The system validates that sufficient data exists (minimum samples and features) and automatically distinguishes numeric from categorical columns for downstream processing.

### 5.4.3 Preprocessing and Normalization

Numerical features undergo standardization to ensure dimensionality reduction and clustering algorithms treat all features equally regardless of their original scales. Distance-based algorithms (PCA, MDS, K-Means) are highly sensitive to scale differences; features with larger numerical ranges would disproportionately dominate the analysis without normalization.

The system applies **Z-score Normalization** using Scikit-learn's `StandardScaler`:

```python
# From views.py
# Handle missing values - fill with column mean
for column in numeric_df.columns:
    column_mean = numeric_df[column].mean()
    if pd.isna(column_mean):
        numeric_df[column] = 0
    else:
        numeric_df[column] = numeric_df[column].fillna(column_mean)

# Standardize using Z-score normalization
scaler = StandardScaler()
scaled_data = scaler.fit_transform(numeric_df)
```

This implements the transformation:

$$x'_j = \frac{x_j - \mu_j}{\sigma_j}$$

where $\mu_j$ and $\sigma_j$ are the mean and standard deviation of feature $j$. The resulting data has zero mean and unit variance for each feature, making features directly comparable in distance calculations.

### 5.4.4 Dimensionality Reduction Module

The system implements four dimensionality reduction algorithms, selected to provide methodologically diverse projections covering both linear and non-linear approaches:

| Method | Type | Complexity | Key Characteristic |
|--------|------|------------|-------------------|
| PCA | Linear | O(min(n³, p³)) | Preserves global variance, deterministic |
| t-SNE | Non-linear | O(n log n)* | Preserves local neighborhoods, reveals clusters |
| UMAP | Non-linear | O(n^1.14) | Balances local and global structure, fast |
| MDS | Non-linear | O(n³) | Preserves pairwise distances |

*Barnes-Hut approximation

```python
# From views.py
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
    mds = MDS(n_components=2, random_state=42, n_init=4, 
              dissimilarity='euclidean')
    reduced_data = mds.fit_transform(scaled_data)
```

Default parameters follow literature recommendations: t-SNE uses default perplexity=30, and UMAP uses default n_neighbors=15 and min_dist=0.1. Fixed random seeds (random_state=42) ensure reproducibility across analysis sessions.

### 5.4.5 Clustering Strategy

A critical methodological decision underpins the system's comparison validity: **clustering is performed once in the original high-dimensional space**, not in the 2D projections. This provides a canonical set of cluster labels used to color points in both DimCompare projections.

```python
# From views.py - High-dimensional clustering
if auto_detect:
    n_clusters = find_optimal_clusters(scaled_data)
else:
    n_clusters = int(data.get('n_clusters', 5))

# Clustering performed on HIGH-DIMENSIONAL scaled_data
kmeans = KMeans(n_clusters=n_clusters, random_state=42)
clusters = kmeans.fit_predict(scaled_data)
```

This design enables true "apples-to-apples" comparison: users can visually compare how different DR techniques represent the **same** high-dimensional cluster structure. If clustering were performed separately in each 2D projection, different cluster assignments would confound the comparison.

**Automatic Cluster Detection**: The system implements silhouette-based automatic cluster number selection:

```python
# From utils.py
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

This evaluates k=2 through k=10, selecting the configuration maximizing the average silhouette coefficient.

### 5.4.6 Clustering Quality Metrics

**Methodological Note**: Metrics are calculated on the 2D reduced data (not the high-dimensional data) to assess how well each projection preserves the cluster structure established in high-dimensional space:

```python
# Metrics calculated on 2D REDUCED data
silhouette = silhouette_score(reduced_data, clusters)
calinski = calinski_harabasz_score(reduced_data, clusters)
davies = davies_bouldin_score(reduced_data, clusters)
sdbw = calculate_sdbw(reduced_data, clusters)
```

This design answers the question: "Which DR projection best preserves the high-dimensional cluster structure?"

**Metric Descriptions:**

| Metric | Range | Direction | Formula |
|--------|-------|-----------|---------|
| Silhouette | [-1, 1] | Higher = Better | $s(i) = \frac{b(i) - a(i)}{\max(a(i), b(i))}$ |
| Calinski-Harabasz | [0, ∞) | Higher = Better | Ratio of between/within cluster dispersion |
| Davies-Bouldin | [0, ∞) | Lower = Better | Average similarity to most similar cluster |
| S_Dbw | [0, ∞) | Lower = Better | Scatter + inter-cluster density |

**Normalization for Visualization**: For the BarDar visualization, metrics are normalized to [0, 1] with consistent "higher = better" interpretation:

```python
# From views.py
metrics = {
    'silhouette': float((silhouette + 1) / 2.0),  # Map [-1,1] to [0,1]
    'calinski_normalized': float(min(calinski / 10000.0, 1.0)),
    'davies_normalized': float(1 - min(davies / 3.0, 1.0)),  # Inverted
    'sdbw_normalized': float(1 - min(sdbw / 2.0, 1.0))  # Inverted
}
```

Davies-Bouldin and S_Dbw are inverted so that higher normalized scores consistently indicate better clustering quality, reducing cognitive load when interpreting visualizations.

### 5.4.7 Cluster Annotation Calculation

The cluster annotation glyphs display feature-level differences between each cluster and the rest of the dataset. These calculations are performed on the **original high-dimensional data** to provide insights about actual data attributes rather than projection artifacts:

```python
# From views.py
for cluster in range(n_clusters):
    cluster_mask = clusters == cluster
    cluster_data = numeric_df[cluster_mask]
    other_data = numeric_df[~cluster_mask]
    
    differences = {}
    for feature in selected_features:
        cluster_mean = float(cluster_data[feature].mean())
        other_mean = float(other_data[feature].mean())
        if other_mean != 0:
            diff_percent = ((cluster_mean - other_mean) / abs(other_mean)) * 100
        else:
            diff_percent = 0 if cluster_mean == 0 else 100
        differences[feature] = float(diff_percent)
```

This calculates the percentage difference from the global mean for each selected feature, enabling users to understand *why* clusters differ, not just *that* they differ.

## 5.5 Frontend Visualization Implementation

The frontend visualization layer renders analytical results as interactive graphics through D3.js while managing user interactions and maintaining consistency across coordinated views.

### 5.5.1 DimCompare Visualization

The DimCompare visualization consists of two synchronized scatterplots, each rendering a different dimensionality reduction of the same dataset. The `DimCompare` class encapsulates all rendering and interaction logic:

```javascript
// From dimcompare.js
class DimCompare {
    constructor(container, controlsPrefix) {
        this.container = d3.select(container);
        this.controlsPrefix = controlsPrefix;  // '1' or '2'
        
        const bbox = this.container.node().getBoundingClientRect();
        this.width = Math.max(bbox.width, 800);
        this.height = Math.max(bbox.height, 600);
        
        this.margin = {top: 10, right: 10, bottom: 30, left: 40};
        
        // Initialize linear scales
        this.xScale = d3.scaleLinear()
            .range([this.margin.left, this.width - this.margin.right]);
        this.yScale = d3.scaleLinear()
            .range([this.height - this.margin.bottom, this.margin.top]);
        
        this.initZoom();
        this.initSVG();
        this.initBrush();
        // ... additional initialization
    }
}
```

**Key Features:**
- Responsive SVG sizing with viewBox preservation
- D3 zoom behavior with scale extent [0.5, 20]
- Clip paths to constrain visualization to plot area
- Instance-specific ID namespacing for multiple views

### 5.5.2 Cross-View Linking

Points are linked across views using data indices. When hovering over a point in one view, the corresponding point is highlighted in the other:

```javascript
// Cross-view highlighting implementation
highlightInOtherView(pointIndex, highlight) {
    const otherPrefix = this.controlsPrefix === '1' ? '2' : '1';
    const otherInstance = window.dimCompareInstances[otherPrefix];
    
    if (!otherInstance) return;
    
    const otherPoint = otherInstance.g.select(
        `.point[data-index="${pointIndex}"]`);
    
    if (highlight) {
        otherPoint
            .attr('r', 6 / Math.sqrt(transform.k))
            .attr('stroke', '#ff0000')
            .attr('stroke-width', 2 / transform.k);
    } else {
        otherPoint
            .attr('r', 3 / Math.sqrt(transform.k))
            .attr('stroke', 'none');
    }
}
```

This coordinated highlighting supports RQ4's goal of identifying patterns that exist across DR methods.

### 5.5.3 Cluster Glyph Rendering

Cluster annotation glyphs are positioned at cluster centroids and display diverging bar charts showing feature deviations:

```javascript
// Glyph positioning at cluster centroid
const centroids = this.calculateCentroids();
const glyphs = this.g.selectAll('.glyph')
    .data(centroids)
    .enter()
    .append('g')
    .attr('class', 'glyph')
    .attr('transform', d => {
        const x = this.xScale(d.x) - glyphWidth / 2;
        const y = this.yScale(d.y) - glyphHeight / 2;
        return `translate(${x},${y})`;
    });
```

**Logarithmic Scaling for Bars**: Feature deviations can span orders of magnitude (+10% to +1000%). A logarithmic scale compresses this range for visual comparability:

```javascript
// Logarithmic bar length calculation
const logValue = Math.log10(Math.abs(value) + 1);
const maxLogValue = Math.log10(2001);  // Cap at 2000%
const barLength = Math.min((logValue / maxLogValue) * maxBarLength, 
                           maxBarLength);
```

### 5.5.4 BarDar Visualization

The BarDar visualization combines radar and bar charts for multi-metric comparison:

```javascript
// From bardar.js
class BarDar {
    constructor(container, data) {
        this.container = d3.select(container);
        this.colors = {
            'pca': '#4e79a7',
            'tsne': '#f28e2c',
            'umap': '#59a14f',
            'mds': '#e15759'
        };
        // Layout: 55% radar, 45% bar
    }
    
    drawRadarChart() {
        const angleSlice = (Math.PI * 2) / metricNames.length;
        const rScale = d3.scaleLinear()
            .domain([0, 1])
            .range([0, maxRadius]);
        
        // Draw polygons for each method
        methods.forEach(method => {
            const points = metricNames.map((metric, i) => {
                const angle = angleSlice * i - Math.PI / 2;
                const value = methodData.normalized_metrics[metric];
                return {
                    x: Math.cos(angle) * rScale(value),
                    y: Math.sin(angle) * rScale(value)
                };
            });
            
            radarSvg.append('path')
                .datum(points)
                .attr('d', d3.lineRadial().curve(d3.curveLinearClosed))
                .attr('fill', this.colors[method])
                .attr('fill-opacity', 0.2);
        });
    }
}
```

**Drag-and-Drop Reordering**: Users can drag bar chart entries to reorder methods, enabling custom ranking visualization.

### 5.5.5 Zoom-Aware Element Scaling

As users zoom, elements are scaled inversely to maintain consistent screen size:

```javascript
updateScaledElements(transform) {
    // Points: inverse square root scaling
    this.g.selectAll('.point')
        .attr('r', 3 / Math.sqrt(transform.k));
    
    // Glyphs: maintain fixed screen size
    const scaleFactor = 1 / Math.sqrt(transform.k);
    glyphs.each(function(d) {
        d3.select(this)
            .attr('transform', `translate(${x}, ${y}) scale(${scaleFactor})`);
    });
    
    // Adaptive opacity based on zoom level
    glyphs.select('rect')
        .attr('opacity', Math.max(0.3, Math.min(0.85, 1.5 / transform.k)));
}
```

## 5.6 API Design

The frontend communicates with the backend through RESTful API endpoints exchanging JSON messages.

### 5.6.1 Endpoint Specifications

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/dimcompare/<id>/` | POST | Compute DR, clustering, and metrics for single method |
| `/api/bardar/<id>/` | POST | Compute metrics for all DR methods |

**DimCompare Request:**
```json
{
    "method": "umap",
    "features": ["feature1", "feature2", "feature3", "feature4"],
    "n_clusters": 5,
    "auto_detect": false
}
```

**DimCompare Response:**
```json
{
    "points": [
        {
            "id": 0,
            "x": 2.547,
            "y": -1.293,
            "cluster": 0,
            "features": {"feature1": 45.2, "feature2": 12.8}
        }
    ],
    "cluster_stats": [
        {
            "cluster": 0,
            "size": 245,
            "differences": {"feature1": 42.7, "feature2": -15.3}
        }
    ],
    "metrics": {
        "silhouette": 0.725,
        "calinski_normalized": 0.612,
        "davies_normalized": 0.445,
        "sdbw_normalized": 0.883
    },
    "features": ["feature1", "feature2", "feature3", "feature4"],
    "detected_clusters": 5
}
```

## 5.7 Design Trade-offs and Decisions

### 5.7.1 Performance vs. Latency
Server-side computation handles industrial datasets efficiently but introduces network latency. The benefit of robust computation on dedicated server resources outweighs network round-trip costs for typical dataset sizes (< 10,000 samples).

### 5.7.2 Usability vs. Fidelity
BarDar metric inversion (lower-is-better metrics converted to higher-is-better) sacrifices strict academic representation for user-friendly interpretation ("taller bar = better"). This significantly reduces cognitive load for practitioners who may not be familiar with each metric's direction.

### 5.7.3 Methodological Rigor vs. Visual Appeal
High-dimensional clustering may produce less visually "clean" 2D projections compared to 2D clustering, but enables rigorous evaluation of projection quality rather than misleading graphics optimized for visual appeal. This design choice prioritizes correct interpretation over aesthetic optimization.

### 5.7.4 Completeness vs. Scalability
MDS inclusion provides methodological completeness (distance-preservation approach) but O(n³) complexity limits practical use to smaller datasets (< 1,000 samples typically). Users can select alternative methods for larger datasets.

## 5.8 Summary

This chapter presented the system design and architecture of DatasetWiz, a web-based visual analytics framework for comparing dimensionality reduction methods and assessing clustering quality. Key architectural decisions include:

1. **Client-server separation** for computational efficiency and browser responsiveness
2. **High-dimensional clustering** with metrics on 2D projections for valid DR comparison
3. **D3.js-based custom visualizations** for novel visual encodings (cluster annotations, BarDar)
4. **Coordinated multiple views** with linked highlighting for cross-method analysis
5. **Standardized preprocessing** with Z-score normalization and NaN handling
6. **Multiple complementary metrics** with consistent normalization for intuitive interpretation

The implementation successfully addresses the research questions through purpose-built visualization components: DimCompare for RQ1 (feature interpretation) and RQ2 (side-by-side comparison), BarDar for RQ3 (multi-metric visualization), and interactive features (brushing, linking, tooltips) for RQ4 (pattern identification).

