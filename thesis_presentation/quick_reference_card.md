# DatasetWiz Quick Reference Card
*Print this for your thesis defense*

---

## 🎯 Research Questions → Contributions

| RQ | Question | Contribution |
|----|----------|--------------|
| **RQ1** | Which features drive cluster formation? | **Cluster Annotation Glyphs** |
| **RQ2** | How to compare DR methods? | **DimCompare (Dual CMV)** |
| **RQ3** | How to handle conflicting metrics? | **BarDar (Bar + Radar)** |
| **RQ4** | Real pattern vs. artifact? | **Verification Workflow** |

---

## 📊 Metrics at a Glance

| Metric | Measures | Raw Range | Better | Normalized |
|--------|----------|-----------|--------|------------|
| **Silhouette** | Cohesion vs Separation | [-1, 1] | Higher | (s+1)/2 |
| **Calinski-Harabasz** | Variance ratio | [0, ∞) | Higher | min(c/10000, 1) |
| **Davies-Bouldin** | Cluster similarity | [0, ∞) | Lower | 1 - min(d/3, 1) |
| **S-Dbw** | Scatter + Density | [0, ∞) | Lower | 1 - min(s/2, 1) |

**After normalization**: ALL are [0, 1] where **higher = better**

---

## 🔧 DR Methods Comparison

| Method | Type | Preserves | Speed |
|--------|------|-----------|-------|
| **PCA** | Linear | Global variance | ⚡ Fast |
| **t-SNE** | Non-linear | Local structure | 🐢 Slow |
| **UMAP** | Non-linear | Local + Global | 🏃 Medium |
| **MDS** | Non-linear | Distances | 🐢 Slow |

---

## 📐 Key Formulas

**Z-score**: `z = (x - μ) / σ`

**Glyph %**: `diff = [(μ_cluster - μ_other) / |μ_other|] × 100`

**Silhouette**: `s(i) = (b - a) / max(a, b)`

**Log scale**: `bar_length = log₁₀(|value| + 1)`

---

## 🖥️ Data Flow

```
CSV Upload
    ↓
Numeric Column Detection
    ↓
NaN Handling (fill with mean)
    ↓
Z-score Standardization → scaled_data
    ↓
K-Means on scaled_data → clusters
    ↓
DR on scaled_data → reduced_data (2D)
    ↓
Metrics on reduced_data + clusters
    ↓
Visualization
```

---

## 🔑 Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Cluster on HIGH-D | Fair comparison across DR methods |
| Fixed normalization | Consistent metrics between views |
| Log scale glyphs | Show +1000% and +20% together |
| Top 4 features | Cognitive limit ~4 items |
| Centroid placement | Glyph at cluster center of mass |

---

## 🎨 Visualization Principles Applied

**Munzner**:
- Position (most effective) → Scatter plots
- Length → Bar charts in glyphs
- Juxtaposition → Dual-view comparison

**Shneiderman**:
- Overview → BarDar
- Zoom/Filter → DimCompare brushing
- Details → Click-to-expand glyphs

---

## 📁 Code Locations

| What | Where |
|------|-------|
| DR/Metrics | `views.py` |
| Glyphs | `dimcompare.js` |
| BarDar | `bardar.js` |
| S-Dbw | `sdbw.py` |
| Auto-K | `utils.py` |

---

## ⚠️ Gotchas

| Issue | Answer |
|-------|--------|
| "Why different metrics in DimCompare vs BarDar?" | Same now! Fixed clustering + normalization |
| "Negative bar = negative value?" | No! Below average |
| "t-SNE distances?" | NOT meaningful |
| "Calinski = 1.0?" | Capped; check raw value |

---

## 🗣️ Demo Key Phrases

> "Is this data learnable?"

> "Instant insight without looking at tables"

> "If it appears in both views, it's real"

> "Minutes, not hours"

---

*Fold this card and keep it at the podium*


