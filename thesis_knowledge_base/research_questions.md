# 1.2. Research Questions

This research addresses the interpretability challenge in high-dimensional feature spaces, focusing on understanding feature contributions, comparing reduction techniques, and evaluating clustering quality.

### RQ1: Feature Relationship Understanding
**How can interactive visualization reveal which features drive cluster formation across different dimensionality reduction techniques?**

*Context:* This question aims to address the interpretability challenge that is often posed in high-dimensional feature spaces, where understanding the feature contributions are essential for quality assessment and evaluation, but difficult to achieve with traditional visualization approaches.
*Contribution:* **Cluster Annotation Glyphs** (visualizing feature variance).

### RQ2: Comparative Analysis of Dimensionality Reduction
**How can we effectively enable side-by-side comparison of different dimensionality reduction results to support algorithm selection and validation?**

*Context:* This question focuses on the practical needs for practitioners to understand how different dimensionality reduction method choices affect representation of the data and its subsequent analysis.
*Contribution:* **DimCompare** (Dual-view CMV with linked highlighting).

### RQ3: Clustering Quality Evaluation and Visualization
**How can multiple clustering quality metrics be visualized simultaneously to provide balanced assessment of each dimensionality reduction method’s effectiveness?**

*Context:* This question addresses the problem of interpreting multiple, and potentially conflicting, quality measures in a visual framework.
*Contribution:* **BarDar** (Bar + Radar chart for metric trade-offs).

### RQ4: Pattern Identification Across DR Techniques
**How can visualization tools help identify meaningful patterns, outliers, and structural relationships that are persistent or different across multiple dimensionality reduction techniques?**

*Context:* This question explores the robustness of patterns that are discovered and also the identification of DR technique-specific artifacts.
*Contribution:* **DimCompare** (Verification workflow).
