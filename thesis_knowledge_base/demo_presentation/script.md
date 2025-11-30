# Presentation Script: DatasetWiz

## Slide 1: Title & Introduction
**Speaker:** "Good morning, Professor Heinzl. Today I want to present the final evolution of my master's thesis: 'DatasetWiz'. It has evolved significantly from my initial work at Bosch."

## Slide 2: The Pivot (The "Why")
**Speaker:** "As you know, I started this journey at Bosch focusing on *quantitative metrics* for AI feature spaces. We wanted to answer: 'Is this dataset good enough to train a model?'"

**Speaker:** "But we hit a wall. A metric might say 'Quality: Low', but it doesn't tell us *why*. Is it noise? Is it a data collection error? Or is it just a complex manifold?"

**Speaker:** "I realized that metrics are blind without visualization. We needed a *Human-in-the-Loop* approach. We needed to see the data to trust it. That's why I pivoted to building **DatasetWiz**: a framework to give the 'Data Gateway' eyes."

## Slide 3: The Problem with High-Dimensional Data
**Speaker:** "The core challenge is that high-dimensional CSV data—whether it's sensor readings or financial logs—is abstract. We use dimensionality reduction like t-SNE, but that introduces new problems:
1.  **Loss of Meaning:** We see blobs, but we don't know *what* they represent.
2.  **Distortion:** We don't know if a cluster is real or just a t-SNE artifact.
3.  **Selection:** We don't know which method (PCA, UMAP, t-SNE) is telling the truth."

## Slide 4: DatasetWiz - Novel Contributions
**Speaker:** "To solve this, I developed three novel visualization components, grounded in the principles of Munzner and Shneiderman."

### 1. Cluster Annotation Glyphs
**Speaker:** "First, to solve 'Loss of Meaning', I created **Cluster Annotation Glyphs**. Instead of just coloring points, I place a glyph at the centroid.
- **Design:** It uses vertical bars to show the top 4 features that make this cluster unique.
- **Why this design?** I chose position and length over color because, as Munzner states, they are the most accurate channels for quantitative data.
- **Value:** Now, a user can instantly see: 'Ah, this cluster is defined by High Pressure and Low Temperature'."

### 2. DimCompare (Dual-View)
**Speaker:** "Second, to solve 'Distortion', I built **DimCompare**.
- **Concept:** It's a side-by-side view of two different projections (e.g., PCA vs. t-SNE).
- **Interaction:** I implemented *linked highlighting*. If you hover over an outlier in t-SNE, it lights up in PCA.
- **Why?** If a point is an outlier in *both* views, it's likely a real anomaly. If only in one, it's an artifact. This builds trust."

### 3. BarDar (Metric Visualization)
**Speaker:** "Third, to solve 'Selection', I created **BarDar**.
- **Concept:** It combines a Radar chart (for shape comparison) and a Bar chart (for area/magnitude).
- **Why?** Calculating the 'area' of a radar chart mentally is hard. The bar chart makes the ranking explicit. It tells you objectively: 'UMAP is the best representation for this specific dataset'."

## Slide 5: Live Demo (The Story)
**Speaker:** "I'd like to demonstrate this with three new datasets that highlight different aspects of the tool."

**(Transition to Demo)**

### Case 1: Material Science (Superconductivity)
**Speaker:** "Here we have a dataset of superconductors.
- **Glyphs:** Notice this cluster. The glyph shows a huge positive bar for 'Critical Temperature'. This immediately identifies the high-performance materials without looking at a single row of data."

### Case 2: Industrial (Semiconductor Manufacturing)
**Speaker:** "This is sensor data from a fab.
- **DimCompare:** It looks messy in PCA. But in t-SNE, we see a small island.
- **Validation:** Is it real? I hover over it. It highlights in PCA as a tight group too. It's a real anomaly, likely a machine fault.
- **Traceability:** I check the tooltip. 'Sample ID: 402'. I can now go to the factory floor and check that specific wafer."

### Case 3: Entertainment (Movies)
**Speaker:** "Finally, a fun example: Movie data.
- **Story:** Why are these movies grouped? The glyph shows 'High Budget' and 'Action'. It's the Blockbuster cluster.
- **Contrast:** This other cluster has 'High Vote Average' but 'Low Budget'. These are the Indie darlings."

## Slide 6: Conclusion
**Speaker:** "In conclusion, DatasetWiz is more than just a plotter. It's a *reasoning tool*. It allows data scientists to:
1.  **Explain** clusters (Glyphs).
2.  **Verify** structures (DimCompare).
3.  **Rank** methods (BarDar).
4.  **Trace** data (Tooltips).

**Speaker:** "This fulfills the 'Data Gateway' vision: ensuring that only high-quality, understood data enters the AI training pipeline."
