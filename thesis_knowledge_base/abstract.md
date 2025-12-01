NEW ABSTRACT DRAFT
Abstract
Context & Motivation Dimensionality Reduction (DR) techniques, such as t-SNE, UMAP, and PCA, are fundamental for exploring high-dimensional datasets in domains ranging from bioinformatics to industrial manufacturing. However, these algorithms often function as "black boxes," producing low-dimensional projections that can distort local neighborhoods or creating clusters that lack semantic meaning.

Problem Statement Practitioners frequently struggle to interpret why specific clusters form, often relying on trial-and-error to select algorithms without fully understanding the trade-offs between preserving global structure versus local density. Furthermore, quantitative evaluation metrics (e.g., Silhouette Score, Davies-Bouldin Index) often yield conflicting results, making it difficult to objectively assess projection quality.

Proposed Solution This thesis presents DimCompare, an interactive visual analytics framework designed to bring transparency to the dimensionality reduction process. The system introduces a novel Coordinated Multiple Views (CMV) architecture that enables the side-by-side comparison of different reduction techniques. Key innovations include feature-centric glyphs that visualize the specific attributes driving cluster formation, and BarDar, a composite visualization technique that aggregates conflicting clustering quality metrics into a unified radar-bar chart interface.

Methodology & Results The utility of the framework was evaluated through a comparative user study and an industrial case study involving high-dimensional manufacturing quality data. Results demonstrate that juxtaposing projections with linked feature explanations significantly improves user confidence in algorithm selection. Additionally, the visualization of conflicting metrics allowed users to make more nuanced decisions, moving beyond single-score reliance to a holistic understanding of projection topology.

Conclusion By bridging the gap between mathematical projection and human interpretation, this research contributes a validated design framework for Explanatory Dimensionality Reduction (XDR), offering a robust tool for data scientists working in complex, high-stakes feature spaces.
\



# Abstract

**Title:** DatasetWiz: A Visual Analytics Framework for Feature Space Quality Assessment in Industrial Machine Learning

**Abstract:**

In industrial machine learning pipelines, the quality of the feature space is a critical determinant of model performance. The "Garbage In, Garbage Out" principle dictates that training models on datasets with poor separability, hidden artifacts, or undefined outliers leads to wasted computational resources and unreliable predictions. While quantitative metrics exist to assess data quality, they often fail to provide the interpretability required for root-cause analysis. A metric may indicate *that* a dataset is problematic, but not *why*.

This thesis presents **DatasetWiz**, a novel visual analytics framework designed to bridge the gap between automated quality metrics and human intuition. Acting as a "Data Gateway," the framework enables data scientists to explore, verify, and understand high-dimensional tabular data before the modeling phase.

The primary contribution of this work is the design and implementation of three novel visualization techniques grounded in information visualization theory:
1.  **Cluster Annotation Glyphs:** To address the "interpretation gap" of dimensionality reduction scatter plots, we introduce a glyph-based visualization that overlays cluster centroids. Using variance-sorted vertical bars, these glyphs provide an immediate, in-situ explanation of the feature distributions that define each cluster, allowing users to distinguish between semantic groups and noise without consulting raw tables.
2.  **DimCompare:** To address the "trust gap" inherent in projection algorithms, we propose a dual-view interface that facilitates side-by-side comparison of different dimensionality reduction techniques (e.g., PCA vs. t-SNE). Through linked highlighting and synchronized interaction, users can triangulate structural patterns and identify artifacts specific to a single projection method.
3.  **BarDar:** To address the "selection gap," we introduce a hybrid Bar-Radar chart that visualizes multidimensional quality metrics (e.g., Silhouette Score, S-Dbw). This design allows for the objective ranking of projection methods based on their preservation of global and local structures.

The framework is validated through a series of industrial and open-source use cases, demonstrating its efficacy in identifying anomalies in semiconductor manufacturing data, revealing physical properties in material science datasets, and explaining semantic groupings in high-dimensional media collections. The results show that DatasetWiz significantly enhances the interpretability of feature spaces, empowering domain experts to make informed decisions about data suitability and ensuring a robust foundation for downstream machine learning tasks.
