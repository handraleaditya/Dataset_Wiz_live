# Presentation Outline: DatasetWiz

## 1. Introduction
*   **Topic:** "DatasetWiz: A Visual Analytics Framework for Feature Space Quality Assessment."
*   **Motivation:**
    *   Industrial ML pipelines suffer from "Garbage In, Garbage Out."
    *   High-dimensional data (e.g., manufacturing sensors) is opaque.
    *   Need for a "Data Gateway" to assess quality *before* training.
*   **Problem:**
    *   Current tools are "Black Boxes" (t-SNE blobs have no meaning).
    *   Lack of trust (Is this cluster real or an artifact?).
    *   Conflicting metrics (Silhouette vs. Density).

## 2. Research Questions
*   **RQ1: Feature Relationship Understanding**
    *   *Question:* How can interactive visualization reveal which features drive cluster formation across different dimensionality reduction techniques?
    *   *Solution:* **Cluster Annotation Glyphs** (visualizing feature variance).
*   **RQ2: Comparative Analysis of Dimensionality Reduction**
    *   *Question:* How can we effectively enable side-by-side comparison of different dimensionality reduction results to support algorithm selection and validation?
    *   *Solution:* **DimCompare** (Dual-view CMV with linked highlighting).
*   **RQ3: Clustering Quality Evaluation and Visualization**
    *   *Question:* How can multiple clustering quality metrics be visualized simultaneously to provide balanced assessment of each dimensionality reduction method’s effectiveness?
    *   *Solution:* **BarDar** (Bar + Radar chart for metric trade-offs).
*   **RQ4: Pattern Identification Across DR Techniques**
    *   *Question:* How can visualization tools help identify meaningful patterns, outliers, and structural relationships that are persistent or different across multiple dimensionality reduction techniques?
    *   *Solution:* **Verification Workflow** (using DimCompare to distinguish artifacts from anomalies).

## 3. Methodology (Visualization Techniques)
*   **Why these techniques?**
    *   **Cluster Annotation Glyphs:** Chosen to solve RQ1 (Interpretability). Uses *Position/Length* (Munzner’s top channel) for precise feature comparison.
    *   **DimCompare (CMV):** Chosen to solve RQ2 & RQ4 (Comparison & Verification). Uses *Linked Highlighting* to triangulate structure across linear (PCA) and non-linear (t-SNE) views.
    *   **BarDar:** Chosen to solve RQ3 (Evaluation). Visualizes metric trade-offs (Shape vs. Density) to support evidence-based decisions.

## 4. Use Cases (Live Demo)
*   **Dataset 1: Material Science (Superconductivity)**
    *   *Goal:* Show **Semantic Interpretation** (RQ1). Glyphs reveal "High Critical Temp" clusters instantly.
*   **Dataset 2: Industrial Manufacturing (Semiconductor)**
    *   *Goal:* Show **Pattern Identification** (RQ4). DimCompare proves a "fault" is real, not a t-SNE artifact. Traceability links to specific wafers.
*   **Dataset 3: Entertainment (Movies)**
    *   *Goal:* Show **Generalizability**. Framework handles diverse domains. Glyphs explain "Blockbuster" vs. "Indie" clusters.

## 5. Evaluation Strategy (Discussion)
*   *Proposed Strategy:* Comparative User Study.
    *   **Task:** Users identify outliers/clusters with and without DatasetWiz.
    *   **Metrics:** Accuracy, Time-to-Insight, User Confidence.
    *   **Discussion:** Which specific tasks should we focus on? (e.g., "Find the faulty batch" vs. "Select the best projection").
