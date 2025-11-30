# Cluster Annotation Logic and Documentation

## 1. Cluster Annotation Placement (Glyphs)
The position of each cluster annotation glyph is determined by the **centroid** (geometric center) of the points belonging to that cluster in the 2D projection space (e.g., PCA, t-SNE, UMAP).

-   **Calculation**: We calculate the average X and average Y coordinates of all points in a specific cluster.
-   **Logic**:
    $$ X_{centroid} = \frac{\sum x_i}{n} $$
    $$ Y_{centroid} = \frac{\sum y_i}{n} $$
    Where $(x_i, y_i)$ are the coordinates of the $i$-th point in the cluster, and $n$ is the number of points.
-   **Purpose**: Placing the glyph at the center of mass ensures it is visually associated with the densest part of the cluster.

## 2. Feature Importance Calculation
The bar charts within the glyphs show which features (variables) make that cluster unique compared to the rest of the dataset.

-   **High-Dimensional Calculation**: Importantly, these calculations are performed on the **original high-dimensional data**, not the 2D projection. This ensures the insights are about the actual data attributes, not artifacts of the dimensionality reduction.
-   **Metric**: We calculate the **Relative Difference** (percentage change) between the cluster average and the global average for each feature.
-   **Formula**:
    $$ \text{Value} = \frac{\mu_{cluster} - \mu_{global}}{\mu_{global}} \times 100 $$
    Where:
    -   $\mu_{cluster}$ is the average value of a feature for points in this cluster.
    -   $\mu_{global}$ is the average value of that feature for *all* points in the dataset (excluding this cluster).
-   **Interpretation**:
    -   **Positive Value (+)**: The feature is *higher* in this cluster than normal (e.g., "+470%" means nearly 5.7x the average).
    -   **Negative Value (-)**: The feature is *lower* in this cluster than normal.
-   **Selection**: We sort features by the absolute magnitude of this difference and display the top 4 most distinctive ones.

## 3. Logarithmic Scaling (ELI5)
**The Problem**: Some clusters are extremely different (e.g., +1000% revenue), while others are only slightly different (+20% budget). On a normal ruler (linear scale), if you make space for the 1000%, the 20% becomes a tiny, invisible speck. If you zoom in on the 20%, the 1000% goes way off the page.

**The Solution (Log Scale)**:
Imagine a ruler where the distance between 1 and 10 is the same as the distance between 10 and 100, and 100 and 1000.
-   Instead of adding, we are multiplying.
-   It "squashes" huge numbers so they fit on the page, but keeps small numbers big enough to see.
-   **Analogy**: Think of it like looking at objects from a distance. A mountain (1000m) looks big, but a building (100m) also looks distinct. You can see both in the same picture, even though one is 10x bigger.
-   **In our tool**: We use a modified formula: $\log_{10}(|value| + 1)$. This lets us show a bar for +1055% that is distinct from +470%, but both fit nicely in the box, and a +18% bar is still visible.

## 4. Density Estimation
The background color gradients (density plots) show where points are most concentrated.
-   **Method**: Kernel Density Estimation (KDE).
-   **Logic**: It's like dropping a pile of sand on each point. Where points cluster together, the sand piles up higher. The "height" of the sand pile is visualized as color intensity.
-   **Purpose**: Helps identify the "core" of clusters and see the shape of the data distribution, even if individual points overlap.

## 5. Interpretation Guide & FAQs

### Q1: Can I compare bar lengths between two different clusters?
**Yes, but with context.**
-   Since the bars represent percentage difference from the *same* global average, they are mathematically comparable.
-   **Example**: If Cluster A has a bar for "Revenue" at +50% and Cluster B has "Revenue" at +100%, Cluster B's revenue is indeed higher (relative to the average).
-   **Caveat**: Be careful with the log scale. A bar that looks twice as long is not "twice as much" value; it represents a significantly larger magnitude (e.g., 10x or 100x depending on the scale). Always check the tooltip for the exact percentage.

### Q2: Does a tiny bar mean "less value"?
**No, it means "average value".**
-   The bar length represents *deviation from the norm*.
-   **Tiny Bar**: Means the cluster's value for this feature is very close to the global average. It's "normal" or "typical".
-   **Long Bar**: Means the cluster is "extreme" or "unique" in this aspect (either very high or very low).

### Q3: Can I infer correlations (e.g., "Low Revenue causes Low Vote Average")?
**Not strictly causal, but you can infer co-occurrence.**
-   If a cluster has a negative bar for "Revenue" AND a negative bar for "Vote Average", it means that **movies in this specific group tend to have BOTH low revenue and low ratings**.
-   This suggests a correlation *within this group*, but it doesn't prove that one causes the other. It identifies a pattern: "There exists a type of movie that fails at both."

### Q4: Does a negative bar mean a negative value (e.g., negative revenue)?
**No! It means "Below Average".**
-   **Example**:
    -   Global Average Revenue = \$100M.
    -   Cluster Average Revenue = \$20M.
    -   **Result**: The bar will be **Negative (-80%)**.
    -   The revenue is still positive (\$20M), but it is *lower* than the global norm.
-   **Exception**: If the original data actually contains negative numbers (e.g., "Profit" where loss is possible), then a negative bar *could* imply a negative value, but primarily it indicates "less than average".

## 6. Auto Detect Clusters (Silhouette Analysis)
The "Auto Detect" feature uses the **Silhouette Score** to mathematically determine the optimal number of clusters ($k$) for the dataset.

-   **Logic**: It iterates through a range of possible cluster counts (e.g., $k=2$ to $k=10$).
-   **Calculation**: For each $k$, it clusters the data and calculates the average Silhouette Score.
    -   **Silhouette Score**: Measures how similar an object is to its own cluster (cohesion) compared to other clusters (separation). Ranges from -1 to +1.
    -   **High Score**: Means objects are well matched to their own cluster and poorly matched to neighboring clusters.
-   **Selection**: The system selects the $k$ with the **highest** Silhouette Score.
-   **Pros**: Objective, data-driven, requires no user guess.
-   **Cons**: Computationally expensive (runs clustering multiple times), assumes convex clusters (like K-Means).

## 7. Metric Normalization & Ranking Logic
In the **BarDar** view, we provide a "Performance Ranking" to compare dimensionality reduction methods (PCA, t-SNE, UMAP, MDS). This ranking is derived from four metrics: Silhouette, Calinski-Harabasz, Davies-Bouldin, and S-Dbw.

### The "Lower is Better" Challenge
Two of these metrics (Davies-Bouldin and S-Dbw) are **"lower is better"** (i.e., a score of 0.1 is better than 0.8). However, for a ranking score, we intuitively want "higher is better".

-   **Solution**: We apply a specific normalization and inversion logic:
    1.  **Normalize**: We scale all raw scores to a range of $[0, 1]$ based on the minimum and maximum values observed across all methods.
    2.  **Invert**: For Davies-Bouldin and S-Dbw, we calculate the final score as:
        $$ \text{Score}_{final} = 1.0 - \text{Score}_{normalized} $$
    3.  **Result**: A raw Davies-Bouldin score that is very low (good) becomes a normalized score close to 1.0 (good).
-   **Aggregation**: The final "Performance Ranking" is the average of these four normalized (and correctly inverted) scores. This ensures that a method like t-SNE, which often excels in local structure preservation (low S-Dbw), receives the high ranking it deserves.

## 8. Dataset Management
-   **Deletion**: Users can now permanently delete datasets from the "Recent Datasets" list on the upload page.
    -   **Action**: Clicking the trash icon prompts a confirmation dialog.
    -   **Result**: The dataset file and its database record are permanently removed. This allows for curating the list for demonstrations.
-   **Navigation**: The "DatasetWiz" title in the navbar now acts as a "Home" button, redirecting users back to the dataset upload/selection page.

## 9. UI Layout & Controls
-   **Settings Panel**: The controls in the visualization view have been reorganized into a structured grid for better usability:
    -   **Row 1**: Cluster Configuration (Number of Clusters, Auto Detect).
    -   **Row 2**: Feature Selection (Full-width, scrollable grid).
    -   **Row 3**: View Configuration (View 1 Method, View 2 Method, Color Palette).
    -   **Row 4**: Update Action.
-   **Default Views**: The second projection view now defaults to showing **Points only** (Glyphs and Density unchecked) to reduce visual clutter upon initial load.
-   **t-SNE Warning**: A minimalist, dismissible warning appears when t-SNE is selected, noting that "Distances are not preserved" to prevent misinterpretation of the spatial layout.
