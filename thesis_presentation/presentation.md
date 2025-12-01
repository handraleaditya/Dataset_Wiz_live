# DatasetWiz: A Visual Analytics Framework for Comparative Analysis of Dimensionality Reduction and Clustering Quality

## Master Thesis Defense Presentation

---

# Slide 1: Title

## DatasetWiz
### A Visual Analytics Framework for Comparative Analysis of Dimensionality Reduction and Clustering Quality

**Author:** [Your Name]  
**Supervisor:** [Supervisor Name]  
**Date:** December 2025

---

# Slide 2: Motivation — The "Data Gateway" Problem

## 🎯 Context
- Machine Learning success depends on **data quality**
- High-dimensional data is **opaque** and hard to interpret
- "Garbage In, Garbage Out" — need to assess quality *before* training

## 😰 The Problem
| Challenge | Description |
|-----------|-------------|
| **Black Box DR** | t-SNE shows clusters, but what do they *mean*? |
| **Trust Gap** | Is this pattern real or a projection artifact? |
| **Conflicting Metrics** | Silhouette says "good", Davies-Bouldin says "bad" |
| **No Feature Context** | 2D scatter tells us nothing about *which* features matter |

## 💡 Our Goal
Create a **"Data Gateway"** — visual tools to understand, compare, and validate high-dimensional feature spaces

---

# Slide 3: Research Questions

## RQ1: Feature Relationship Understanding 🔍
> *How can interactive visualization reveal which features drive cluster formation?*
- **Contribution:** Cluster Annotation Glyphs

## RQ2: Comparative Analysis of DR ⚖️
> *How can we enable side-by-side comparison of different DR results?*
- **Contribution:** DimCompare (Dual-view CMV)

## RQ3: Clustering Quality Evaluation 📊
> *How can multiple conflicting metrics be visualized simultaneously?*
- **Contribution:** BarDar (Bar + Radar Chart)

## RQ4: Pattern Identification 🔎
> *How can we identify patterns that persist or differ across DR techniques?*
- **Contribution:** Verification Workflow (DimCompare linking)

---

# Slide 4: Theoretical Foundation — Visualization Principles

## Munzner's Visualization Framework
| Principle | Our Application |
|-----------|----------------|
| **Position** (most effective) | Scatter plots for DR projections |
| **Length** (highly effective) | Bar charts in glyphs for feature comparison |
| **Color Hue** | Cluster encoding |
| **Juxtaposition** | Side-by-side DR comparison |

## Shneiderman's Mantra
> **Overview first, zoom and filter, then details-on-demand**

| Phase | DatasetWiz Implementation |
|-------|---------------------------|
| **Overview** | BarDar for quick method ranking |
| **Zoom/Filter** | DimCompare brushing, zooming, feature selection |
| **Details** | Click-to-expand glyphs, hover tooltips |

## CMV (Coordinated Multiple Views)
- Linked highlighting between dual projections
- Synchronized hover, selection, and zoom states

---

# Slide 5: Contribution 1 — Cluster Annotation Glyphs

## 🎯 Problem Solved
- Scatter plots show *where* clusters are, not *why* they exist
- Traditional: External lookup in data tables needed

## ✨ Our Solution: In-situ Feature Glyphs
```
┌─────────────────┐
│   Cluster 1     │  ← Positioned at centroid
│   (n = 45)      │
├─────────────────┤
│ ▲               │  ← Positive: Above average
│ █ █ █ █         │  ← Bar length = % difference
│ ─────────────── │  ← Baseline (avg)
│     █           │  ← Negative: Below average
│ A B C D         │  ← Feature names
└─────────────────┘
```

## Key Design Decisions
| Decision | Rationale |
|----------|-----------|
| **Centroid placement** | Glyph at cluster's center of mass |
| **Logarithmic scale** | Show both +1000% and +20% differences |
| **Top 4 features** | Sorted by absolute difference magnitude |
| **Percentage encoding** | `(μ_cluster - μ_global) / μ_global × 100` |

---

# Slide 6: Contribution 2 — DimCompare

## 🎯 Problem Solved
- Each DR method shows different structure
- No single method is "correct"
- Hard to know if pattern is real or artifact

## ✨ Our Solution: Dual-View CMV
```
┌───────────────────────────────────────────────────────┐
│        DimCompare: Side-by-Side Comparison             │
├─────────────────────────┬─────────────────────────────┤
│                         │                              │
│     PCA Projection      │    t-SNE Projection          │
│                         │                              │
│      ●●  ●●             │        ●●●                   │
│     ●  ●●  ●            │      ●●   ●●                 │
│      ●●●●               │       ●●●●                   │
│                         │         ●●                    │
│                         │                              │
├─────────────────────────┴─────────────────────────────┤
│  [Linked Selection] → Highlight in both views          │
└───────────────────────────────────────────────────────┘
```

## Verification Workflow
1. See unusual pattern in t-SNE
2. Hover → highlights same points in PCA
3. **If visible in both** → Real pattern (data-driven)
4. **If only in one** → Likely artifact (method-specific)

---

# Slide 7: Contribution 3 — BarDar Chart

## 🎯 Problem Solved
- Radar charts alone are hard to compare (overlapping polygons)
- Need objective ranking, not just visual intuition
- Multiple metrics often conflict

## ✨ Our Solution: Bar + Radar Composite
```
┌───────────────────────────────────────────────────────┐
│                    BarDar Chart                        │
├─────────────────────────┬─────────────────────────────┤
│                         │  Performance Ranking         │
│     Silhouette          │  ══════════════════ PCA 0.47│
│    ╱          ╲         │  ════════════════ t-SNE 0.44│
│   ╱    ◆◆◆    ╲        │  ═══════════════ UMAP 0.48  │
│  S-Dbw ◆  ◆ Calinski   │  ══════════════ MDS 0.44    │
│   ╲    ◆◆◆    ╱        │                              │
│    ╲          ╱         │  [Drag to reorder]          │
│     Davies              │                              │
├─────────────────────────┴─────────────────────────────┤
│      Radar: Shape comparison  │  Bar: Aggregate score  │
└───────────────────────────────────────────────────────┘
```

## The Four Metrics
| Metric | What it Measures | Direction |
|--------|------------------|-----------|
| Silhouette | Cohesion vs. Separation | Higher = Better |
| Calinski-Harabasz | Between/Within variance | Higher = Better |
| Davies-Bouldin | Avg cluster similarity | Lower = Better |
| S-Dbw | Density + Scatter | Lower = Better |

---

# Slide 8: Stacked View — Metric Breakdown

## 🎯 Problem Solved
- Simple aggregate hides *why* a method is good
- User cannot see individual metric contributions

## ✨ Our Solution: Stacked Bar Chart
```
                    Metric Breakdown
  ┌────────────────────────────────────────┐
  │ PCA   ████████████████████████  3.21   │ → Silhouette █  Calinski █
  │ t-SNE █████████████████████     2.98   │ → Davies █    S-Dbw █
  │ UMAP  ████████████████████████  3.45   │
  │ MDS   █████████████████████     2.87   │
  └────────────────────────────────────────┘
```

## Interaction
- Hover: See individual metric values
- Drag: Reorder methods for comparison
- Checkboxes: Toggle visibility in radar

---

# Slide 9: System Architecture

## Technology Stack
```
┌─────────────────────────────────────────────────────┐
│                    CLIENT (Browser)                  │
│  ┌─────────────────────────────────────────────────┐│
│  │ D3.js v7.8.5      Tailwind CSS    Vanilla JS    ││
│  │ (Visualization)   (Styling)       (Logic)       ││
│  └─────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────┤
│                    SERVER (Django)                   │
│  ┌─────────────────────────────────────────────────┐│
│  │ Views/API    │    Models    │    Utils          ││
│  └──────────────┴──────────────┴───────────────────┘│
├─────────────────────────────────────────────────────┤
│                 DATA PROCESSING                      │
│  ┌─────────────────────────────────────────────────┐│
│  │ Pandas  │ NumPy  │ Scikit-learn │ UMAP-learn   ││
│  └─────────┴────────┴──────────────┴───────────────┘│
├─────────────────────────────────────────────────────┤
│                    STORAGE                           │
│  ┌───────────────┐  ┌─────────────────────────────┐│
│  │   SQLite DB   │  │   CSV Files (media/)        ││
│  └───────────────┘  └─────────────────────────────┘│
└─────────────────────────────────────────────────────┘
```

---

# Slide 10: Data Processing Pipeline

## 1. Data Upload & Validation
```python
# Auto-detect column types
df = pd.read_csv(file.path)
numeric_cols = df.select_dtypes(include=[np.number]).columns
categorical_cols = df.select_dtypes(exclude=[np.number]).columns
```

## 2. Preprocessing
```python
# Handle missing values
for column in numeric_df.columns:
    numeric_df[column] = numeric_df[column].fillna(column.mean())

# Z-score standardization (critical for DR!)
scaler = StandardScaler()
scaled_data = scaler.fit_transform(numeric_df)
# Result: μ=0, σ=1 for all features
```

## 3. Dimensionality Reduction
| Method | Type | Preserves | Complexity |
|--------|------|-----------|------------|
| PCA | Linear | Global variance | O(n²d) |
| t-SNE | Non-linear | Local structure | O(n log n) |
| UMAP | Non-linear | Local + Global | O(n log n) |
| MDS | Non-linear | Distances | O(n³) |

---

# Slide 11: Clustering & Metrics Calculation

## K-Means Clustering
```python
# Cluster on HIGH-DIMENSIONAL data (not 2D projection!)
kmeans = KMeans(n_clusters=k, random_state=42)
clusters = kmeans.fit_predict(scaled_data)  # ← Original features
```

## Metric Normalization (Consistent Across Views)
```python
# Map to [0, 1] where higher = better
metrics = {
    'silhouette': (silhouette + 1) / 2.0,    # [-1,1] → [0,1]
    'calinski': min(calinski / 10000, 1.0),  # Cap at 1.0
    'davies': 1 - min(davies / 3.0, 1.0),    # Invert (lower=better)
    'sdbw': 1 - min(sdbw / 2.0, 1.0)         # Invert (lower=better)
}
```

## Auto-Detect Optimal K
```python
# Iterate k=2 to k=10, pick highest silhouette
for k in range(2, 11):
    labels = KMeans(n_clusters=k).fit_predict(data)
    score = silhouette_score(data, labels)
    if score > best_score:
        best_k = k
```

---

# Slide 12: Interactive Features

## Brushing & Linking
| Feature | Implementation | Purpose |
|---------|---------------|---------|
| Shift+Drag | D3 Brush | Select points in region |
| Hover | Linked highlighting | Show same point in both views |
| Click Glyph | Detail expansion | Deep-dive into cluster |

## Density Visualization (KDE)
```javascript
// Kernel Density Estimation with D3
d3.contourDensity()
  .bandwidth(22)  // Smoothing factor
  .thresholds(20) // Number of contour levels
```
*Think: Drop sand on each point → color = height of sand pile*

## Feature Selection
- Features ranked by variance
- User selects 3-5 for glyph display
- Rank-based normalization for visual bars

---

# Slide 13: Live Demo 🖥️

## Demo Datasets

### 1. Palmer Penguins (Baseline)
- **Purpose:** Familiar, well-separated clusters
- **Show:** Basic workflow, glyph interpretation
- **Story:** "Which features distinguish penguin species?"

### 2. Wisconsin Breast Cancer (Domain)
- **Purpose:** Real-world medical diagnostic
- **Show:** Clinical decision support, pattern verification
- **Story:** "Can we visually identify malignant vs. benign?"

### 3. TMDB 5000 Movies (Generalization)
- **Purpose:** Diverse, entertainment domain
- **Show:** Semantic interpretation (Blockbusters vs. Indies)
- **Story:** "What makes a movie successful?"

---

# Slide 14: Storytelling Demo Flow

## 🎬 Opening: The Problem
> "Imagine you're a data scientist at a hospital. You have 30 features per patient. Before building a classifier, you need to know: *Is this data learnable?*"

## 📊 Act 1: Overview with BarDar
1. Upload Wisconsin Breast Cancer dataset
2. Show BarDar → "UMAP scores highest, but let's verify"
3. Explain radar metrics → "See how methods trade off"

## 🔍 Act 2: Deep-dive with DimCompare
1. Switch to DimCompare (PCA vs. t-SNE)
2. Enable glyphs → "This cluster has high 'Mean Area'"
3. Hover outlier → "Same point visible in both → real anomaly"

## ✨ Act 3: Insight
> "We now know: The data has two separable groups. Features like 'Concave Points' and 'Texture' drive the separation. We can confidently proceed to train a model."

---

# Slide 15: Evaluation Approach

## User Study Design
| Aspect | Details |
|--------|---------|
| **Task 1** | "Find the faulty batch" (pattern identification) |
| **Task 2** | "Select the best projection" (method selection) |
| **Task 3** | "Explain why this cluster is different" (interpretation) |

## Metrics
- **Time-to-Insight:** Seconds to complete task
- **Accuracy:** Correct identification rate
- **Confidence:** User self-reported (1-5 scale)
- **Qualitative:** Think-aloud protocol

## Comparison
| Condition A | Condition B |
|-------------|-------------|
| DatasetWiz | Standard Jupyter + Matplotlib |

---

# Slide 16: Limitations & Future Work

## Current Limitations
| Limitation | Details |
|------------|---------|
| **Scalability** | Best for <10k rows |
| **Randomness** | t-SNE/UMAP may vary between runs |
| **Interpretability** | Non-linear methods less explainable |
| **Metrics** | Calinski-Harabasz can be highly skewed |

## Future Work
- 🔄 More algorithms: HDBSCAN, DBSCAN, LLE, Isomap
- 📁 Export/Import session state
- 👥 Multi-user collaboration
- 📓 Jupyter Notebook integration
- ♿ Accessibility improvements

---

# Slide 17: Summary — Contributions

## Novel Visualization Techniques
1. **Cluster Annotation Glyphs** → Solve interpretability gap
2. **DimCompare (Dual CMV)** → Solve trust/verification gap
3. **BarDar Chart** → Solve metric comparison gap

## Design Principles Applied
- Munzner: Position, Length, Color channels
- Shneiderman: Overview → Zoom → Details
- CMV: Linked highlighting, synchronized interaction

## Validated Through
- Multiple datasets (industrial, medical, entertainment)
- User study design
- A/B testing of visualization alternatives

---

# Slide 18: Conclusion

## 🎯 Research Questions Answered

| RQ | Answer |
|----|--------|
| **RQ1** | Glyphs reveal feature contributions at cluster level |
| **RQ2** | Dual-view enables side-by-side DR comparison |
| **RQ3** | BarDar visualizes multiple conflicting metrics |
| **RQ4** | Linked highlighting triangulates real vs. artifact |

## 📦 Deliverables
- Open-source web framework (Django + D3.js)
- Three novel visualization components
- Technical documentation and codebase

## 💡 Key Insight
> By bridging mathematical projection and human interpretation, DatasetWiz empowers data scientists to make **informed decisions** about data quality before the modeling phase.

---

# Slide 19: Thank You & Questions

## Thank You! 🙏

### Demo Available
`http://localhost:8000`

### Code Repository
[GitHub Link]

### Contact
[Email]

---

## Questions? 🤔

*Ready to demonstrate any specific feature or dataset*


