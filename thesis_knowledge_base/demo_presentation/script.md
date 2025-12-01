# Presentation Script: DatasetWiz

## Slide 1: Introduction
**Speaker:** "Good morning, Professor. Today I'd like to present the current state of my thesis: 'DatasetWiz: A Visual Analytics Framework for Feature Space Quality Assessment'."

**Speaker:** "The motivation comes from a critical problem in industrial ML: 'Garbage In, Garbage Out'. We often have high-dimensional data—like sensor logs from a factory—that is completely opaque. We don't know if it's good quality until we train a model and it fails."

**Speaker:** "We need a 'Data Gateway'—a way to assess quality *before* training. But current tools are black boxes. We see clusters in t-SNE, but we don't know *what* they mean or if we can *trust* them."

## Slide 2: Research Questions
**Speaker:** "My work tackles four key questions to solve this:"

1.  "**RQ1: Feature Relationship Understanding.** How can interactive visualization reveal which features drive cluster formation? (Addressing the interpretability challenge)."
2.  "**RQ2: Comparative Analysis of Dimensionality Reduction.** How can we effectively enable side-by-side comparison to support algorithm selection? (Addressing the practical need for validation)."
3.  "**RQ3: Clustering Quality Evaluation and Visualization.** How can multiple clustering quality metrics be visualized simultaneously for a balanced assessment? (Addressing conflicting metrics)."
4.  "**RQ4: Pattern Identification Across DR Techniques.** How can visualization tools help identify meaningful patterns and outliers that are persistent across techniques? (Addressing robustness and artifacts)."

## Slide 3: Methodology (The "Why")
**Speaker:** "To answer these, I implemented three specific visualization techniques. Here is *why* I chose them:"

1.  **Cluster Annotation Glyphs (for RQ1):**
    *   "I chose **Glyphs** with vertical bars because, according to Munzner, *Position on a common scale* is the most accurate channel for comparison. This allows users to instantly see 'This cluster has High Temperature'."
2.  **DimCompare (for RQ2 & RQ4):**
    *   "I chose a **Dual-View (CMV)** design with *Linked Highlighting*. This allows users to 'triangulate' the truth. If an outlier appears in both PCA (linear) and t-SNE (non-linear), it's real."
3.  **BarDar (for RQ3):**
    *   "I chose a **Bar+Radar** chart to visualize the trade-off between Shape metrics (Radar) and Density metrics (Bar), helping users make evidence-based decisions."

## Slide 4: Use Cases (Live Demo)
**Speaker:** "Let me demonstrate this with three diverse datasets."

**(Switch to Live Demo)**

### Case 1: Material Science (Superconductivity)
**Speaker:** "First, Superconductivity data.
*   **Goal:** Semantic Interpretation (RQ1).
*   **Action:** Look at this cluster. The Glyph shows a huge bar for 'Critical Temp'. We've instantly identified the high-performance materials without looking at a table."

### Case 2: Industrial Manufacturing (Semiconductor)
**Speaker:** "Second, Semiconductor sensor data.
*   **Goal:** Pattern Identification (RQ4).
*   **Action:** We see a weird group in t-SNE. Is it an artifact? I hover over it. It highlights in PCA too. It's a real fault. I check the tooltip: 'Wafer ID 502'. Now we can trace it."

### Case 3: Entertainment (Movies)
**Speaker:** "Third, a Movie dataset to show generalizability.
*   **Goal:** Domain Agnostic.
*   **Action:** Here's a cluster. The Glyph shows 'High Budget' and 'High Revenue'. It's the Blockbusters. This shows the tool works for any high-dimensional tabular data."

## Slide 5: Evaluation Strategy (Discussion)
**Speaker:** "Finally, for the evaluation, I propose a **Comparative User Study**."
*   "We would ask users to perform tasks (e.g., 'Find the outlier') using DatasetWiz vs. a standard Python Notebook."
*   "We measure **Time-to-Insight** and **Accuracy**."
*   "I'd like to discuss with you: which specific tasks would be most convincing for the thesis?"
