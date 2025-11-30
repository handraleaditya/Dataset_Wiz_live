# Q&A Preparation: Anticipating Prof. Heinzl

## 1. "Why did you choose this Glyph design over a Radar chart or Pie chart?"
**Answer:**
- "I evaluated several options. Pie charts are poor for comparing magnitudes (angles are hard to judge). Radar charts suffer from occlusion when you have multiple clusters and the 'area' is misleading depending on the order of axes.
- I chose **Vertical Bars** because, according to **Tamara Munzner**, 'Position on a common scale' is the most accurate visual channel for quantitative data. It allows for precise comparison of positive and negative deviations (above/below mean)."

## 2. "Why do you need two views in DimCompare? Isn't one enough?"
**Answer:**
- "No single dimensionality reduction method is perfect. PCA preserves global structure but loses local detail. t-SNE preserves local clusters but distorts global distances.
- By showing them side-by-side with **Linked Highlighting**, we combine their strengths. We can verify if a local cluster in t-SNE is globally consistent in PCA. It's about **Triangulation** of the truth."

## 3. "What is the novelty here? People have done scatter plots before."
**Answer:**
- "The novelty isn't the scatter plot itself, but the **Contextual Layer** added to it:
    1.  **Glyphs:** Most tools just show points. We show *explanations* (feature variance) in-situ.
    2.  **BarDar:** Most tools give a table of metrics. We visualize the *trade-offs* between methods (Shape vs. Density metrics) in a unified view.
    3.  **Workflow:** We integrated 'Traceability' (Row IDs) which is critical for the industrial 'Data Gateway' use case, bridging the gap between abstract Viz and concrete Data Engineering."

## 4. "How does this scale? What if I have 100 clusters?"
**Answer:**
- "That's a valid concern. For 100 clusters, the screen would be cluttered.
- **Mitigation:** We implemented a 'Density' mode (Hulls) to reduce noise.
- **Future Work:** We could implement 'Semantic Zooming', where Glyphs only appear when you zoom in, or 'Top-K' filtering to only show the most significant clusters."

## 5. "Why did you use K-Means? Why not DBSCAN?"
**Answer:**
- "We started with K-Means for its simplicity and speed in the interactive loop.
- However, the framework is agnostic. We explored DBSCAN (as seen in the transcripts/code), but for the 'Glyph' visualization, K-Means centroids provide a cleaner anchor point. DBSCAN 'noise' points are harder to annotate with a single glyph."
