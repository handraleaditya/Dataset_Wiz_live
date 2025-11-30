# Presentation Outline: DatasetWiz

## 1. The Pivot: From "Blind" Metrics to Visual Insight
- **Origin:** Started at Bosch with a focus on *quantitative* metrics for feature space quality (e.g., "Is this data good for training?").
- **The Realization:** Metrics alone are insufficient. A score of "0.7" doesn't tell you *why* the data is problematic. Is it noise? Mislabeled data? Artifacts?
- **The Shift:** We need a *Human-in-the-Loop* approach. We need to *see* the high-dimensional structure to understand it.
- **Goal:** Transform the "Data Gateway" from a black-box filter into an exploratory visual analytics tool.

## 2. Problem Statement & Research Gap
- **The Challenge:** High-dimensional data (CSV/Tabular) is abstract.
    - *Dimensionality Reduction (DR)* (t-SNE, UMAP) helps, but:
        1.  **Loss of Meaning:** "What does this blob represent?" (Interpretation Gap).
        2.  **Distortion:** "Is this cluster real or an artifact of t-SNE?" (Trust Gap).
        3.  **Selection:** "Which DR method should I use?" (Selection Gap).
- **Existing Tools:** TensorBoard, etc., show points but lack *explanation* (Why these points?) and *quantitative comparison* (Which view is better?).

## 3. DatasetWiz: A Novel Framework
*Introducing the framework that solves these gaps.*

### A. Explaining Clusters: The "Cluster Annotation Glyph" (Novelty #1)
- **Concept:** A visual summary placed *on top* of clusters.
- **Design:** Vertical bars showing the top 4 diverging features.
- **Value:** Instantly answers "Why is this cluster different?" without looking at raw tables.
- **Theory:** Based on Munzner’s principles (Position/Length > Color).

### B. Comparing Projections: "DimCompare" (Novelty #2)
- **Concept:** Side-by-side comparison of two DR methods (e.g., PCA vs. t-SNE).
- **Interaction:** Linked highlighting.
    - *Scenario:* Select an outlier in t-SNE. See where it lands in PCA. If it's an outlier in both -> Real. If only in one -> Artifact.

### C. Quantifying Quality: "BarDar" (Novelty #3)
- **Concept:** "Bar + Radar" chart.
- **Goal:** Objectively rank DR methods using metrics (Silhouette, S-Dbw).
- **Visual:** Radar for shape comparison, Bar for area (overall quality).

## 4. Academic & Industrial Value
- **Academic:**
    - Applies **Shneiderman’s Mantra**: Overview (Scatter), Zoom/Filter (Interactions), Details on Demand (Glyphs/Tooltips).
    - Fixes issues in static plots (overplotting, lack of context).
- **Industrial:**
    - **"Data Gateway":** Acts as a quality gate before expensive model training.
    - **Traceability:** Tooltips link back to original CSV Row IDs (crucial for debugging manufacturing data).

## 5. Live Demo (The "Story" of Analysis)
*Demonstrating the tool on diverse, high-dimensional datasets.*

1.  **Material Science (Superconductivity):**
    - *Goal:* Show how Glyphs reveal physical properties (e.g., "High Critical Temp" cluster vs. "Low").
2.  **Industrial (Semiconductor/Sensor):**
    - *Goal:* Spotting anomalies. Using DimCompare to validate if a "fault" is real or a projection error.
3.  **Entertainment (Movies):**
    - *Goal:* Fun/Relatable. "Why are these movies grouped?" -> Glyphs show "High Budget" + "Action Genre".

## 6. Conclusion
- **Summary:** DatasetWiz bridges the gap between *Automated Metrics* and *Human Intuition*.
- **Impact:** Empowers data scientists to *trust* their data before training.
