# DatasetWiz Thesis Defense — Speaker Script

## Timing Guide
| Slide | Time | Cumulative |
|-------|------|------------|
| 1-2   | 2 min | 2 min |
| 3     | 2 min | 4 min |
| 4     | 2 min | 6 min |
| 5-8   | 6 min | 12 min |
| 9-11  | 4 min | 16 min |
| 12    | 2 min | 18 min |
| 13-14 | 8 min | 26 min |
| 15-18 | 4 min | 30 min |

---

## Slide 1: Title

**[Stand confidently, make eye contact]**

> "Good morning everyone. Thank you for being here today. My name is [Name], and this is my master thesis defense on **DatasetWiz**: A Visual Analytics Framework for Comparative Analysis of Dimensionality Reduction and Clustering Quality."

**[Pause briefly, advance slide]**

---

## Slide 2: Motivation — The "Data Gateway" Problem

**[Gesture toward slide]**

> "Let me start with a scenario many data scientists face daily. You have a dataset with hundreds of features. Before you spend days training a deep learning model, you need to answer a fundamental question: **Is this data even learnable?**"

**[Point to "Context" section]**

> "This is the **'Garbage In, Garbage Out'** problem. If the data has no inherent structure, no amount of algorithmic sophistication will save us."

**[Point to "The Problem" section]**

> "Current tools give us **dimensionality reduction** plots — like t-SNE — that show colorful clusters. But there are three major gaps:
> 
> First, the **Black Box** problem. We see clusters, but we don't know *why* they form. What features make Cluster 1 different from Cluster 2?
>
> Second, the **Trust Gap**. Is that outlier in the corner a genuine anomaly in the data, or just an artifact of how t-SNE distorts distances?
>
> Third, the **Metric Conflict**. One metric says the clustering is great, another says it's terrible. How do we reconcile that?"

**[Gesture toward "Our Goal"]**

> "Our goal in this thesis is to create a **Data Gateway** — visual tools that bring transparency to high-dimensional feature spaces, enabling practitioners to understand, compare, and validate before they invest in model training."

---

## Slide 3: Research Questions

**[Transition smoothly]**

> "To address these gaps, I formulated four research questions, each with a corresponding visual contribution."

**[Point to RQ1]**

> "**RQ1** asks: How can we reveal *which features* drive cluster formation? This is the interpretability challenge. My answer is **Cluster Annotation Glyphs** — small bar charts placed directly on clusters."

**[Point to RQ2]**

> "**RQ2** asks: How can we enable side-by-side comparison of different DR methods? My answer is **DimCompare** — a dual-view interface with linked highlighting."

**[Point to RQ3]**

> "**RQ3** asks: How can we visualize multiple conflicting metrics simultaneously? My answer is **BarDar** — a hybrid bar-plus-radar chart."

**[Point to RQ4]**

> "And **RQ4** asks: How can we identify patterns that are robust versus artifacts? This is addressed through the **verification workflow** in DimCompare."

---

## Slide 4: Theoretical Foundation

**[Scholarly tone]**

> "Before diving into the tools, let me ground this work in established visualization theory."

**[Point to Munzner's section]**

> "Tamara Munzner's framework ranks visual channels by effectiveness. **Position** is the most accurate for quantitative data — that's why we use scatter plots for DR projections. **Length** is highly effective for comparison — that's why our glyphs use bar charts. We use **Juxtaposition** — putting two views side-by-side — for comparison."

**[Point to Shneiderman's section]**

> "Ben Shneiderman's Information Seeking Mantra says: **Overview first, zoom and filter, then details on demand**. In DatasetWiz:
> - BarDar provides the **overview** — quick ranking of all methods.
> - DimCompare allows **zoom and filter** — brushing, panning, selecting.
> - Clicking a glyph gives **details** — expanded feature statistics."

**[Point to CMV section]**

> "We also use **Coordinated Multiple Views** — linked highlighting ensures that hovering a point in one view highlights it in the other. This synchronization is key to the verification workflow."

---

## Slide 5: Cluster Annotation Glyphs

**[Enthusiastic tone]**

> "Now let's look at the first contribution: **Cluster Annotation Glyphs**."

**[Point to Problem section]**

> "The problem is that scatter plots show *where* clusters are, but not *why* they're different. Traditionally, you'd have to cross-reference a data table, which breaks your visual flow."

**[Point to diagram]**

> "Our solution is to place a small glyph directly at the **centroid** of each cluster — the geometric center of mass. The glyph shows the top 4 features that most distinguish this cluster from the rest of the dataset."

**[Trace through the diagram]**

> "Each bar represents the **percentage difference** from the global average. Bars above the baseline mean the cluster is *above* average for that feature; bars below mean *below* average."

**[Point to design decisions table]**

> "Key design decisions:
> - **Logarithmic scale** — so both +1000% and +20% differences are visible on the same bar.
> - **Top 4 features** — sorted by absolute magnitude, so we prioritize the most distinctive features."

---

## Slide 6: DimCompare

**[Transition]**

> "The second contribution is **DimCompare**, our dual-view comparison tool."

**[Point to Problem]**

> "The problem is that different DR methods show different structures. PCA preserves global variance but misses non-linear patterns. t-SNE emphasizes local structure but can create false clusters. Neither is 'correct' — they're different lenses."

**[Point to diagram]**

> "DimCompare places two projections side-by-side with synchronized interaction. When I hover a point on the left, the same point highlights on the right."

**[Point to Verification Workflow]**

> "This enables a **verification workflow**:
> - If a pattern appears in *both* PCA and t-SNE, it's likely real — driven by the data itself.
> - If it only appears in *one*, it's likely an artifact of that specific method."

**[Emphasize]**

> "This is crucial for building trust in your analysis."

---

## Slide 7: BarDar Chart

**[Transition]**

> "The third contribution addresses the metric conflict problem: **BarDar**, a hybrid visualization combining radar and bar charts."

**[Point to Problem]**

> "Radar charts are intuitive for showing multiple metrics, but comparing overlapping polygons is perceptually difficult. Especially when some metrics are 'higher is better' and others are 'lower is better'."

**[Point to diagram]**

> "BarDar solves this by juxtaposing two views:
> - The **radar** on the left shows the detailed shape of each method's performance.
> - The **bar** on the right aggregates everything into a single score for quick ranking."

**[Point to metrics table]**

> "We use four clustering quality metrics:
> - **Silhouette**: cohesion versus separation. Higher is better.
> - **Calinski-Harabasz**: ratio of between-cluster to within-cluster variance. Higher is better.
> - **Davies-Bouldin**: average cluster similarity. Lower is better, so we invert it.
> - **S-Dbw**: combines density and scatter. Lower is better, also inverted."

> "After normalization, all four are on a 0-1 scale where higher means better. The bar chart simply averages them."

---

## Slide 8: Stacked View

**[Quick transition]**

> "We also offer an alternative **Stacked View** for power users."

**[Point to diagram]**

> "Instead of a single aggregate bar, this shows **how much each metric contributes** to the total score. This helps answer: 'Why is UMAP ranked higher? Is it because of Silhouette or Calinski-Harabasz?'"

**[Point to Interaction section]**

> "You can hover for details, drag to reorder, and toggle visibility in the radar."

---

## Slide 9: System Architecture

**[Technical tone]**

> "Let me briefly cover the technical implementation."

**[Point to diagram]**

> "DatasetWiz is a classic three-tier architecture:
> - **Client**: Runs in the browser using D3.js for visualization and Tailwind CSS for styling.
> - **Server**: A Django application that handles API requests, routing, and computation.
> - **Data Layer**: Pandas and Scikit-learn for data processing, SQLite for metadata storage."

> "This design allows all computationally expensive operations — DR, clustering, metrics — to run server-side, while the client remains lightweight and responsive."

---

## Slide 10: Data Processing Pipeline

**[Continue technical discussion]**

> "Here's the data flow in more detail."

**[Point to each step]**

> "**Step 1**: User uploads a CSV. We auto-detect which columns are numeric versus categorical.
>
> **Step 2**: Preprocessing. We fill missing values with column means and apply **Z-score standardization**. This is critical because DR algorithms are sensitive to scale — a feature ranging 0-1000 would dominate one ranging 0-1.
>
> **Step 3**: We apply four DR methods. PCA is linear and fast. t-SNE and UMAP are non-linear and reveal local structure. MDS preserves distances."

---

## Slide 11: Clustering & Metrics

**[Emphasize this point]**

> "One crucial implementation detail: **we cluster on the original high-dimensional data**, not the 2D projection."

**[Point to code snippet]**

> "This ensures all four DR methods are evaluated against the **same ground-truth clusters**. Otherwise, if we clustered on each 2D projection separately, we wouldn't be comparing apples to apples."

**[Point to normalization]**

> "For normalization, we use **fixed formulas** rather than relative min-max. This ensures metrics are consistent between BarDar and DimCompare."

**[Point to auto-detect]**

> "The auto-detect feature uses **Silhouette Score** to find the optimal K. It iterates from 2 to 10 clusters and picks the K with the highest score."

---

## Slide 12: Interactive Features

**[Quicker pace]**

> "Interactivity is essential for exploratory analysis."

**[Point to table]**

> "**Brushing**: Shift-drag to select points. Creates a temporary 'custom selection' glyph.
>
> **Linking**: Hover highlights across views.
>
> **Density visualization**: Uses Kernel Density Estimation — imagine dropping sand on each point. Where points cluster, the sand piles up."

**[Prepare for demo transition]**

> "Let me show you how all this comes together in the live demo."

---

## Slide 13: Live Demo Slide

**[Stand, move toward computer]**

> "I've prepared three datasets to demonstrate the range of DatasetWiz."

**[Brief overview]**

> "**Palmer Penguins**: Our baseline. Small, well-separated, familiar clusters. I'll show the basic workflow.
>
> **Wisconsin Breast Cancer**: A real clinical decision-making scenario with 30 features.
>
> **TMDB 5000 Movies**: To show the tool generalizes beyond biomedical data."

---

## Slide 14: Demo Flow (Reference during demo)

**[During demo, follow this narrative]**

### Opening Script
> "Imagine you're a data scientist at a hospital. You have patient data with 30 features. Before building a classifier, you need to know: Is this data learnable?"

### BarDar Overview
1. Open Wisconsin Breast Cancer
2. Show BarDar view
3. Point at ranking: "UMAP scores 0.48, highest. But let's verify in DimCompare."
4. Show radar: "Notice how UMAP is strong in Silhouette but weaker in Davies-Bouldin. No method is universally best."

### DimCompare Deep-dive
1. Switch to DimCompare tab
2. Select PCA vs. t-SNE
3. Enable glyphs
4. Point at a glyph: "This cluster has +120% in 'Mean Concave Points'. These are the malignant tumors."
5. Hover an outlier: "See? Same point highlighted in both views. This isn't a t-SNE artifact — it's a genuine anomaly."

### Insight Conclusion
> "We now have confidence: The data is separable. The features driving separation are interpretable. We can proceed to train a classifier."

---

## Slide 15: Evaluation Approach

**[Return to podium]**

> "For evaluation, I propose a **comparative user study**."

**[Point to table]**

> "Users would perform three tasks:
> - Task 1: Find the faulty batch — pattern identification.
> - Task 2: Select the best projection — method selection.
> - Task 3: Explain why a cluster is different — interpretation."

**[Point to metrics]**

> "We measure time-to-insight, accuracy, and confidence. The comparison is DatasetWiz versus a standard Jupyter Notebook setup."

---

## Slide 16: Limitations

**[Honest tone]**

> "Like any system, DatasetWiz has limitations."

**[Point to table]**

> "**Scalability**: Performance is best under 10,000 rows. Larger datasets would need optimization or sampling.
>
> **Randomness**: t-SNE and UMAP can produce slightly different results each run. We use fixed random seeds for reproducibility.
>
> **Metrics**: Calinski-Harabasz can be highly skewed for certain data. We use capping to normalize, but interpretation requires care."

**[Point to future work]**

> "Future work includes adding more algorithms, export functionality, multi-user collaboration, and accessibility improvements."

---

## Slide 17: Summary

**[Confident, summarizing tone]**

> "To summarize the contributions:"

**[Point to each item]**

> "**Cluster Annotation Glyphs** solve the interpretability gap — we now know *why* clusters form.
>
> **DimCompare** solves the trust gap — we can verify patterns across methods.
>
> **BarDar** solves the metric comparison gap — we can objectively rank methods despite conflicting metrics."

> "These are grounded in Munzner's visual channels, Shneiderman's mantra, and CMV principles."

---

## Slide 18: Conclusion

**[Final statement]**

> "To conclude:"

**[Point to table]**

> "Each research question has been addressed with a concrete visual contribution."

**[Read key insight]**

> "The key insight is this: By bridging mathematical projection and human interpretation, DatasetWiz empowers data scientists to make **informed decisions** about data quality before the modeling phase."

> "We're not replacing algorithms. We're making them transparent."

---

## Slide 19: Thank You

**[Warm tone, make eye contact]**

> "Thank you for your attention. The demo is available at localhost:8000, and the code repository is [link]."

**[Pause]**

> "I'm happy to take any questions, or demonstrate any specific feature you'd like to see."

---

# Anticipated Questions & Answers

## Q: "Why not use HDBSCAN instead of K-Means?"
> "Great question. K-Means was chosen for its simplicity and interpretability. The silhouette-based auto-detect provides reasonable defaults. However, HDBSCAN is on the roadmap for future work, especially for datasets with noise and varying cluster densities."

## Q: "How do you handle categorical features?"
> "Currently, we focus on numeric features. Categorical columns are detected but excluded from DR. For future work, we could encode categoricals (one-hot or embedding) or add specialized views for mixed-type data."

## Q: "Why use S-Dbw? It's less common."
> "S-Dbw combines both density and scatter, capturing aspects that Silhouette and Davies-Bouldin miss. It's particularly useful for evaluating t-SNE and UMAP, which create density-based clusters."

## Q: "What if the user selects bad features for the glyph?"
> "The feature selection panel ranks features by variance, guiding users toward informative features. If a user selects low-variance features, the glyph bars will be small, visually indicating low discriminative power."

## Q: "How scalable is t-SNE for large datasets?"
> "Scikit-learn's t-SNE uses Barnes-Hut approximation, which is O(n log n). For truly large datasets (>50k), we'd recommend sampling or switching to UMAP, which is faster."

## Q: "Why normalize metrics differently?"
> "We use fixed normalization (e.g., Calinski capped at 10,000) rather than relative min-max because relative normalization would make the same score look different depending on which methods are being compared. Fixed normalization ensures consistency."

---

# Demo Troubleshooting Checklist

- [ ] Server running: `python manage.py runserver`
- [ ] Datasets pre-uploaded: Palmer Penguins, Wisconsin Breast Cancer, TMDB 5000
- [ ] Browser zoomed to 100%
- [ ] Dark mode off (for visibility)
- [ ] Console open for debugging (Cmd+Option+J)

# Backup Plan
If demo fails:
1. Have screenshots ready
2. Explain verbally: "As you can see in this screenshot..."
3. Offer to show working demo after presentation


