# ELI5: Everything You Need to Know About DatasetWiz

## A Complete Technical Deep-Dive for Thesis Defense Q&A

---

# Table of Contents
1. [Dimensionality Reduction Methods](#1-dimensionality-reduction-methods)
2. [Clustering Metrics Explained](#2-clustering-metrics-explained)
3. [Normalization & Scaling](#3-normalization--scaling)
4. [Cluster Annotation Glyphs](#4-cluster-annotation-glyphs)
5. [Density Visualization](#5-density-visualization-kde)
6. [Data Preprocessing Pipeline](#6-data-preprocessing-pipeline)
7. [BarDar Calculations](#7-bardar-calculations)
8. [Feature Selection & Variance](#8-feature-selection--variance)
9. [Coordinate System & Scales](#9-coordinate-systems--scales)
10. [Consistency Between Views](#10-consistency-between-views)

---

# 1. Dimensionality Reduction Methods

## What is Dimensionality Reduction?
**ELI5**: Imagine you have a photo with millions of pixels. Each pixel is a "dimension." To send it faster, you compress it — keeping the important parts, losing tiny details. DR does the same for data: squishes 100 features into 2, so we can plot it.

## The Four Methods

### PCA (Principal Component Analysis)
**What it does**: Finds the directions in data where there's the most spread (variance) and projects data onto those directions.

**ELI5**: Imagine a 3D cloud of points. PCA finds the "flattest" 2D floor where the shadow of the cloud has the most spread. It's like shining a flashlight on a sculpture and tracing its shadow.

**Math**:
1. Center the data (subtract mean)
2. Calculate covariance matrix
3. Find eigenvectors (directions) and eigenvalues (importance)
4. Project data onto top 2 eigenvectors

```python
from sklearn.decomposition import PCA
pca = PCA(n_components=2)
reduced_data = pca.fit_transform(scaled_data)
```

**Strengths**:
- Linear → fast and deterministic
- Preserves global structure
- Interpretable (each PC is a linear combo of original features)

**Weaknesses**:
- Misses non-linear relationships
- Clusters may overlap in 2D even if separated in high-D

---

### t-SNE (t-distributed Stochastic Neighbor Embedding)

**What it does**: Preserves **local neighborhoods**. Points that are close in high-D should be close in 2D.

**ELI5**: Imagine you have friends sitting at a dinner party. t-SNE says: "Keep your close friends nearby, but I don't care about strangers across the room." It zooms into local structure.

**Math**:
1. Calculate probability that point i would pick point j as neighbor (based on distance)
2. In high-D: Gaussian distribution
3. In low-D: t-distribution (heavier tails → allows more spread)
4. Minimize mismatch between high-D and low-D probabilities (KL divergence)

```python
from sklearn.manifold import TSNE
tsne = TSNE(n_components=2, random_state=42)
reduced_data = tsne.fit_transform(scaled_data)
```

**Strengths**:
- Reveals clusters that PCA misses
- Great for visualization

**Weaknesses**:
- **Distances are NOT meaningful** (cluster sizes may lie)
- Slow for large datasets
- Non-deterministic (random initialization matters)

**Warning Banner in Tool**:
> "t-SNE: Distances are not preserved. Cluster sizes may be misleading."

---

### UMAP (Uniform Manifold Approximation and Projection)

**What it does**: Like t-SNE, but also tries to preserve **some global structure**.

**ELI5**: Imagine a globe (Earth) that you need to flatten into a map. t-SNE keeps countries accurate but ignores continents' relative positions. UMAP tries to keep both: countries accurate AND continents roughly where they should be.

**Math**:
1. Build a fuzzy topological representation (like a graph where edge weight = similarity)
2. Find low-D embedding that preserves this topology
3. Uses cross-entropy loss (not KL divergence like t-SNE)

```python
from umap import UMAP
umap_reducer = UMAP(n_components=2, random_state=42)
reduced_data = umap_reducer.fit_transform(scaled_data)
```

**Strengths**:
- Faster than t-SNE
- Better global structure
- More reproducible

**Weaknesses**:
- Still non-linear (less interpretable than PCA)
- Hyperparameters (n_neighbors, min_dist) affect results

---

### MDS (Multidimensional Scaling)

**What it does**: Tries to preserve **pairwise distances** between all points.

**ELI5**: Imagine you have a table of distances between cities. MDS tries to put the cities on a 2D map so that the distances match as closely as possible.

**Math**:
1. Calculate distance matrix (all pairs)
2. Find 2D coordinates that minimize stress (mismatch between original and new distances)

```python
from sklearn.manifold import MDS
mds = MDS(n_components=2, random_state=42, dissimilarity='euclidean')
reduced_data = mds.fit_transform(scaled_data)
```

**Strengths**:
- Directly optimizes distance preservation
- Deterministic (with random_state)

**Weaknesses**:
- Slow: O(n³) complexity
- Still distorts for very high-D data

---

## Comparison Table

| Method | Type | Preserves | Speed | Interpretable? |
|--------|------|-----------|-------|----------------|
| PCA | Linear | Global variance | Fast | Yes |
| t-SNE | Non-linear | Local structure | Slow | No |
| UMAP | Non-linear | Local + some global | Medium | No |
| MDS | Non-linear | Pairwise distances | Slow | Somewhat |

---

# 2. Clustering Metrics Explained

## Why Multiple Metrics?
No single metric captures everything. Each metric has blind spots.

---

### Silhouette Score

**What it measures**: How well each point fits its own cluster versus neighboring clusters.

**ELI5**: For each point, ask: "Am I closer to my teammates or to the nearest opposing team?" If you're much closer to teammates → good. If you're between teams → bad.

**Formula**:
For each point i:
```
s(i) = (b(i) - a(i)) / max(a(i), b(i))
```
Where:
- a(i) = average distance to points in **same** cluster (cohesion)
- b(i) = average distance to points in **nearest other** cluster (separation)

**Range**: [-1, 1]
- 1 = perfect (far from other clusters)
- 0 = on the border
- -1 = wrong cluster assignment

**Normalization in DatasetWiz**:
```python
normalized_silhouette = (silhouette + 1) / 2.0  # Maps [-1,1] to [0,1]
```

---

### Calinski-Harabasz Index (Variance Ratio Criterion)

**What it measures**: Ratio of between-cluster variance to within-cluster variance.

**ELI5**: Imagine teams on a playground. Good clustering = teams are spread far apart from each other (between-cluster), but teammates are huddled together (within-cluster). The CH Index is like asking: "How much more spread is there BETWEEN teams than WITHIN teams?"

**Formula**:
```
CH = (SSB / (k - 1)) / (SSW / (n - k))
```
Where:
- SSB = sum of squared distances between cluster centers and global center (× cluster sizes)
- SSW = sum of squared distances within clusters
- k = number of clusters
- n = number of points

**Range**: [0, ∞)
- Higher = better
- Unbounded → can be 100, 1000, or 50000 depending on data

**Normalization in DatasetWiz**:
```python
normalized_calinski = min(calinski / 10000.0, 1.0)  # Cap at 1.0
```
*Why 10000?* Empirical choice. Values rarely exceed this for typical datasets.

---

### Davies-Bouldin Index

**What it measures**: Average similarity between each cluster and its most similar neighbor.

**ELI5**: For each cluster, find the rival team it looks most like. The DB Index averages these "worst-case similarities." If your teams look very different from each other → low (good). If teams are easily confused → high (bad).

**Formula**:
```
DB = (1/k) × Σ max_{j≠i} [(σ_i + σ_j) / d(c_i, c_j)]
```
Where:
- σ_i = average distance from points in cluster i to its centroid (scatter)
- d(c_i, c_j) = distance between centroids of clusters i and j

**Range**: [0, ∞)
- **Lower = better**

**Normalization in DatasetWiz** (INVERSION):
```python
normalized_davies = 1 - min(davies / 3.0, 1.0)
```
- Original range ~[0, 3] for typical data
- Inverted so higher = better (matches other metrics)
- Example: Raw DB = 0.5 → Normalized = 1 - (0.5/3) = 0.83 (good!)

---

### S-Dbw Index (Scatter and Density Between)

**What it measures**: Combines intra-cluster scatter and inter-cluster density.

**ELI5**: S-Dbw asks two questions:
1. "How scattered are the points within each cluster?" (lower is better)
2. "Is there a lot of 'stuff' between clusters?" (we want empty space between them!)

If clusters are tight and have empty space between them → good. If clusters are loose and overlap → bad.

**Formula**:
```
S_Dbw = Scat + Dens_bw
```

Where:
- **Scat** = Average within-cluster scatter normalized by total data scatter
- **Dens_bw** = Density between clusters (points in the midpoint region between centroids)

**Implementation Details**:
```python
class S_Dbw:
    def Scat(self):
        # Ratio of within-cluster variance to total variance
        total_std = np.std(self.data, axis=0)
        total_norm = sqrt(dot(total_std.T, total_std))
        
        sum_cluster_norms = 0
        for each cluster:
            cluster_std = np.std(cluster_data, axis=0)
            sum_cluster_norms += sqrt(dot(cluster_std.T, cluster_std))
        
        return sum_cluster_norms / (total_norm * k)
    
    def Dens_bw(self):
        # For each pair of clusters:
        # Count points within 'stdev' distance of midpoint
        # Divide by max density of either cluster
        # Average over all pairs
```

**Range**: [0, ∞)
- **Lower = better**

**Normalization in DatasetWiz** (INVERSION):
```python
normalized_sdbw = 1 - min(sdbw / 2.0, 1.0)
```

---

## Metrics Summary Table

| Metric | Measures | Raw Range | Direction | Normalized |
|--------|----------|-----------|-----------|------------|
| Silhouette | Cohesion vs Separation | [-1, 1] | Higher = Better | (s+1)/2 |
| Calinski-Harabasz | Between/Within variance | [0, ∞) | Higher = Better | min(c/10000, 1) |
| Davies-Bouldin | Cluster similarity | [0, ∞) | Lower = Better | 1 - min(d/3, 1) |
| S-Dbw | Scatter + Density | [0, ∞) | Lower = Better | 1 - min(s/2, 1) |

After normalization, **ALL metrics are [0, 1] where higher = better**.

---

# 3. Normalization & Scaling

## Why Standardize (Z-score)?

**Problem**: Features have different scales.
- "Age" ranges 0-100
- "Income" ranges 0-1,000,000
- "Height" ranges 1.5-2.0 (meters)

Without standardization, income would **dominate** all distance calculations (it's 10,000× larger!).

**Z-score Formula**:
```
z = (x - μ) / σ
```
Where:
- μ = mean of the feature
- σ = standard deviation

**Result**: Every feature has mean=0, std=1.

**ELI5**: Imagine a race between a snail, a car, and a rocket. If you measure in meters, the rocket wins by a landslide. Z-score is like converting everyone to "how many [typical speeds] above/below average are you?" Now we can compare fairly.

**Code**:
```python
from sklearn.preprocessing import StandardScaler
scaler = StandardScaler()
scaled_data = scaler.fit_transform(numeric_df)
```

---

## Logarithmic Scale in Glyphs

**Problem**: Cluster differences can range from +20% to +10,000%.

**Linear Scale Issue**:
- +10,000% gets a giant bar
- +20% becomes an invisible speck

**Log Scale Solution**:
```
bar_length = log₁₀(|value| + 1)
```

**ELI5**: A log scale is like measuring earthquakes on the Richter scale. A magnitude 6 earthquake is 10× stronger than magnitude 5, but the bar only grows by 1 unit. This "squishes" the big values so we can see the small ones too.

**Example**:
| Raw % | Log(|x|+1) |
|-------|------------|
| 10% | 1.04 |
| 100% | 2.00 |
| 1000% | 3.00 |
| 10000% | 4.00 |

Now +100% and +1000% are visually distinguishable.

---

## Rank-Based Normalization (Feature Selection)

**Problem**: One feature has variance = 1,000,000 (like an ID column), others have variance = 1-10.

**Solution**: Rank features by variance, then normalize by rank.

```python
sorted_features = sorted(features, key=variance, reverse=True)
for i, feature in enumerate(sorted_features):
    normalized = (len(features) - 1 - i) / (len(features) - 1)
    # Highest variance → rank 0 → normalized = 1.0
    # Lowest variance → normalized = 0.0
```

**ELI5**: Instead of showing how tall each person is, show their place in line (1st tallest, 2nd tallest, etc.). This way, the tallest person isn't off the chart.

---

# 4. Cluster Annotation Glyphs

## Where Are Glyphs Placed?

**Location**: At the **centroid** (center of mass) of each cluster.

**Calculation**:
```python
centroid_x = mean([point.x for point in cluster_points])
centroid_y = mean([point.y for point in cluster_points])
```

**ELI5**: If you had a cardboard cutout of all the cluster's points and balanced it on your finger, the glyph goes where your finger is.

**Code (D3.js)**:
```javascript
const centroids = this.calculateCentroids();
// Returns: [{cluster: 0, x: 2.3, y: -1.5}, ...]

glyphs.attr('transform', d => {
    const x = this.xScale(d.x) - glyphWidth / 2;
    const y = this.yScale(d.y) - glyphHeight / 2;
    return `translate(${x},${y})`;
});
```

---

## What Do the Bars Show?

**Metric**: **Relative Difference** (percentage change from global average).

**Formula**:
```
difference_percent = ((cluster_mean - global_mean) / |global_mean|) × 100
```

**Example**:
- Global average revenue: $100M
- Cluster average revenue: $300M
- Difference: (300 - 100) / 100 × 100 = **+200%**

**Interpretation**:
- **Positive bar (above baseline)**: Cluster is ABOVE global average
- **Negative bar (below baseline)**: Cluster is BELOW global average

**Important**: A negative bar does NOT mean the value is negative! It means "lower than average."

---

## Which Features Are Shown?

**Selection**: Top 4 features by **absolute magnitude of difference**.

**Why Top 4?**
- Cognitive limit: Humans can compare ~4 items at once
- Visual clarity: More bars = more clutter

**Code**:
```python
differences = {}
for feature in selected_features:
    cluster_mean = cluster_data[feature].mean()
    other_mean = other_data[feature].mean()
    diff_percent = ((cluster_mean - other_mean) / abs(other_mean)) * 100
    differences[feature] = diff_percent

# Sort by absolute value, take top 4
top_features = sorted(differences.items(), key=lambda x: abs(x[1]), reverse=True)[:4]
```

---

## Custom Selection Glyph

**What**: When you Shift+drag to select points, a temporary glyph appears.

**Difference from Cluster Glyphs**:
- Visual: Dashed orange border
- Label: "Custom Selection (n=X)"
- Comparison: "vs. other points" (not vs. rest of dataset)

**Calculation**: Same formula, but:
- `cluster_mean` = mean of selected points
- `other_mean` = mean of all non-selected points

---

# 5. Density Visualization (KDE)

## What is Kernel Density Estimation?

**ELI5**: Imagine dropping a pile of sand on each data point. Where points are close together, the sand piles up higher. The "height" of the sand is visualized as color intensity.

**Formal**: KDE estimates the probability density function of the data by placing a "kernel" (smooth bump) at each point and summing them.

**Implementation (D3.js)**:
```javascript
const densityData = d3.contourDensity()
    .x(d => this.xScale(d.x))
    .y(d => this.yScale(d.y))
    .size([width, height])
    .bandwidth(22)  // Controls smoothness
    .thresholds(20) // Number of contour levels
    (points);
```

**Parameters**:
- **bandwidth = 22**: Higher = smoother (blur). Lower = more detailed (noisy).
- **thresholds = 20**: Number of color levels/contours.

---

## Why Use Density?

1. **Overlapping points**: When 100 points are in the same spot, you can't see them all. Density shows "there's a lot here."
2. **Cluster core identification**: The densest region is the "heart" of the cluster.
3. **Shape visualization**: See if clusters are circular, elongated, or irregular.

---

# 6. Data Preprocessing Pipeline

## Full Pipeline (Step-by-Step)

### Step 1: Load CSV
```python
df = pd.read_csv(file.path)
```

### Step 2: Identify Column Types
```python
numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
```

**ELI5**: Numbers go in one pile, words go in another. We only do math on the numbers pile.

### Step 3: Handle Missing Values (NaN)

**Strategy 1**: Drop columns that are entirely NaN
```python
numeric_df = numeric_df.dropna(axis=1, how='all')
```

**Strategy 2**: Fill NaN with column mean
```python
for column in numeric_df.columns:
    column_mean = numeric_df[column].mean()
    if pd.isna(column_mean):
        numeric_df[column] = 0  # If ALL values are NaN, use 0
    else:
        numeric_df[column] = numeric_df[column].fillna(column_mean)
```

**Strategy 3**: Drop remaining NaN rows (safety)
```python
numeric_df = numeric_df.dropna()
```

**Why fill with mean?**: Preserves the feature's central tendency without introducing bias.

### Step 4: Standardization (Z-score)
```python
scaler = StandardScaler()
scaled_data = scaler.fit_transform(numeric_df)
```

Now all features have **mean = 0** and **std = 1**.

---

## Important: What Data is Used for What?

| Operation | Data Used |
|-----------|-----------|
| **Dimensionality Reduction** | scaled_data (all numeric features) |
| **K-Means Clustering** | scaled_data (high-dimensional) |
| **Metric Calculation** | reduced_data (2D) + clusters |
| **Glyph Feature Display** | selected_features (user's 3-5 choices) |

**Key Point**: Clustering is done on the **original high-dimensional data**, not the 2D projection. This ensures all DR methods are compared using the same ground-truth clusters.

---

# 7. BarDar Calculations

## How is the Aggregate Score Calculated?

**Step 1**: Compute raw metrics for each DR method
```python
for method in ['pca', 'tsne', 'umap', 'mds']:
    reduced_data = method.fit_transform(scaled_data)
    silhouette = silhouette_score(reduced_data, clusters)
    calinski = calinski_harabasz_score(reduced_data, clusters)
    davies = davies_bouldin_score(reduced_data, clusters)
    sdbw = calculate_sdbw(reduced_data, clusters)
```

**Step 2**: Normalize each metric to [0, 1] (higher = better)
```python
normalized = {
    'silhouette': (silhouette + 1) / 2.0,
    'calinski': min(calinski / 10000.0, 1.0),
    'davies': 1 - min(davies / 3.0, 1.0),
    'sdbw': 1 - min(sdbw / 2.0, 1.0)
}
```

**Step 3**: Calculate aggregate (average)
```python
area = (normalized['silhouette'] + normalized['calinski'] + 
        normalized['davies'] + normalized['sdbw']) / 4.0
```

**Step 4**: Rank by aggregate score

---

## Radar Chart Points

For each method, the radar chart plots 4 points (one per metric) at distance = normalized value from center.

**Angle calculation**:
```javascript
const angleSlice = (2 * Math.PI) / 4;  // 4 metrics = 90° apart
const angle = angleSlice * metricIndex - Math.PI / 2;  // Start from top

const x = Math.cos(angle) * normalizedValue * maxRadius;
const y = Math.sin(angle) * normalizedValue * maxRadius;
```

---

## Stacked Bar Calculation

Same normalized metrics, but visualized as stacked segments:

```javascript
let currentX = 0;
for (metric of ['silhouette', 'calinski', 'davies', 'sdbw']) {
    const width = normalized[metric] * xScale(1);
    drawRect(currentX, width, metricColor[metric]);
    currentX += width;
}
// Total bar length = sum of all 4 normalized metrics (max = 4.0)
```

---

# 8. Feature Selection & Variance

## Why Select Features?

1. **Focus**: Don't overwhelm glyphs with 100 features
2. **Relevance**: Not all features are equally informative
3. **Performance**: Fewer features = faster glyph rendering

---

## How Variance is Calculated

**Variance**: Measures how "spread out" the values are.

**Formula**:
```
Var(X) = (1/n) × Σ (x_i - μ)²
```

**ELI5**: If everyone is the same height, variance is 0. If heights range from 1m to 3m, variance is high.

**Code**:
```python
feature_variances = numeric_df.var()  # Pandas built-in
```

---

## Rank-Based Display

Since variance can span orders of magnitude, we use **rank-based normalization** for the visual bars:

```javascript
const sortedFeatures = Object.entries(featureVariances)
    .sort((a, b) => b[1] - a[1])
    .map(entry => entry[0]);

const rank = sortedFeatures.indexOf(feature);
const normalizedVariance = (sortedFeatures.length - 1 - rank) / (sortedFeatures.length - 1);
```

**Result**: Highest variance = 100% bar, Lowest variance = 0% bar, regardless of actual values.

---

# 9. Coordinate Systems & Scales

## D3 Scales

**Linear Scale (for scatter plot axes)**:
```javascript
const xScale = d3.scaleLinear()
    .domain([minX, maxX])  // Data range
    .range([0, width]);    // Pixel range
```

**ELI5**: If data ranges -10 to +10, and the chart is 500px wide, then:
- -10 → 0px (left edge)
- 0 → 250px (center)
- +10 → 500px (right edge)

---

## Zoom Transform

D3's zoom creates a transformation matrix:
```javascript
const transform = d3.zoomIdentity
    .translate(tx, ty)  // Pan offset
    .scale(k);          // Zoom factor

// Apply to elements
g.attr('transform', transform);
```

**On zoom**:
- k > 1 → zoomed in (points appear larger)
- k < 1 → zoomed out (see more area)

---

## Coordinate Systems

| System | Origin | Use |
|--------|--------|-----|
| Data coordinates | Defined by data (e.g., -10 to +10) | DR output |
| Pixel coordinates | Top-left = (0,0) | SVG rendering |
| Screen coordinates | Top-left of browser | User interaction |

**Conversion**:
```javascript
const dataX = xScale.invert(pixelX);  // Pixel → Data
const pixelY = yScale(dataY);          // Data → Pixel
```

---

# 10. Consistency Between Views

## The Critical Question: Why Were Metrics Different Between DimCompare and BarDar?

### Original Bug
- DimCompare showed t-SNE > UMAP for S-Dbw
- BarDar showed UMAP > t-SNE for S-Dbw
- **Root cause**: Different clustering!

### DimCompare (Correct)
```python
kmeans.fit_predict(scaled_data)  # Cluster on HIGH-D
metrics = calculate_metrics(reduced_data, clusters)  # Measure on 2D
```

### BarDar (Old - Buggy)
```python
kmeans.fit_predict(reduced_data)  # ❌ Clustered on 2D!
```

### BarDar (Fixed)
```python
kmeans.fit_predict(scaled_data)  # ✅ Cluster on HIGH-D (same as DimCompare)
```

---

## Fixed Normalization

Both views now use **identical formulas**:

```python
# DimCompare AND BarDar use:
'silhouette': (silhouette + 1) / 2.0
'calinski_normalized': min(calinski / 10000.0, 1.0)
'davies_normalized': 1 - min(davies / 3.0, 1.0)
'sdbw_normalized': 1 - min(sdbw / 2.0, 1.0)
```

**Why fixed instead of relative?**
- Relative (min-max across methods) would make scores change based on which methods are included
- Fixed means "0.8 in DimCompare = 0.8 in BarDar" regardless of context

---

## The Same K Value

Both views use the same number of clusters:
```javascript
// When user clicks "Update Visualization"
const nClusters = document.getElementById('nClusters').value;

// Passed to BOTH endpoints
fetch(`/api/dimcompare/${datasetId}/`, {body: {n_clusters: nClusters}});
fetch(`/api/bardar/${datasetId}/`, {body: {n_clusters: nClusters}});
```

---

# Appendix A: Quick Reference Card

## Metric Interpretation

| See This | Means |
|----------|-------|
| Silhouette = 0.8 | Points strongly match their clusters |
| Calinski = 0.3 | Moderate between/within variance ratio |
| Davies = 0.9 | Clusters are well-separated (inverted!) |
| S-Dbw = 0.7 | Low density between clusters (inverted!) |

## Glyph Interpretation

| See This | Means |
|----------|-------|
| Tall bar above baseline | Feature is much HIGHER than average |
| Tall bar below baseline | Feature is much LOWER than average |
| Short bar | Feature is near average (not distinctive) |
| Orange dashed border | Custom selection (user-defined) |

## Warning Signs

| Symptom | Possible Cause |
|---------|----------------|
| All bars are short | Cluster is not distinctive; bad clustering? |
| Pattern in t-SNE only | Could be artifact; verify in PCA |
| Calinski normalized = 1.0 | Extremely good OR data is unusual (check raw) |
| Metrics disagree wildly | Complex cluster structure; inspect manually |

---

# Appendix B: Formula Cheat Sheet

## Silhouette Score
```
s(i) = (b(i) - a(i)) / max(a(i), b(i))
a(i) = mean distance to same-cluster points
b(i) = mean distance to nearest-other-cluster points
```

## Calinski-Harabasz
```
CH = [SSB / (k-1)] / [SSW / (n-k)]
SSB = Σ n_k × ||c_k - c||²  (between-cluster)
SSW = ΣΣ ||x - c_k||²       (within-cluster)
```

## Davies-Bouldin
```
DB = (1/k) × Σ max_{j≠i} R_ij
R_ij = (σ_i + σ_j) / d(c_i, c_j)
σ_i = average distance from points to centroid
```

## S-Dbw
```
S_Dbw = Scat + Dens_bw
Scat = (1/k) × Σ ||σ_i|| / ||σ||
Dens_bw = (1/k(k-1)) × ΣΣ density(midpoint_ij) / max(density_i, density_j)
```

## Z-score Standardization
```
z = (x - μ) / σ
```

## Glyph Percentage Difference
```
diff% = [(μ_cluster - μ_other) / |μ_other|] × 100
```

---

# Appendix C: Code Locations

| Feature | File | Function/Class |
|---------|------|----------------|
| DR computation | `views.py` | `compute_dimcompare()` |
| BarDar metrics | `views.py` | `compute_bardar()` |
| S-Dbw implementation | `sdbw.py` | `S_Dbw` class |
| Optimal K detection | `utils.py` | `find_optimal_clusters()` |
| Scatter plot rendering | `dimcompare.js` | `DimCompare.renderScatter()` |
| Glyph rendering | `dimcompare.js` | `DimCompare.renderGlyphs()` |
| Centroid calculation | `dimcompare.js` | `DimCompare.calculateCentroids()` |
| Density visualization | `dimcompare.js` | `DimCompare.renderHulls()` |
| Radar chart | `bardar.js` | `BarDar.drawRadarChart()` |
| Bar chart | `bardar.js` | `BarDar.drawBarChart()` |
| Stacked bars | `bardar-stacked.js` | `BarDarStacked.drawStackedBarChart()` |

---

*This document covers all technical aspects of DatasetWiz for thesis defense Q&A preparation.*


