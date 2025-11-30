# Demo Plan: DatasetWiz Live Walkthrough

## Preparation
1.  **Datasets:** Ensure the following are in `media/datasets/`:
    - `Superconductivity.csv` (Material Science)
    - `Semiconductor_Manufacturing.csv` (Industrial)
    - `TMDB_5000_Movies.csv` (Entertainment)
    *(Note: If these are not available, use the closest equivalents like `2018_Financial_Data.csv` for Industrial)*
2.  **Server:** Run `python manage.py runserver`.
3.  **Browser:** Open `http://localhost:8000/dashboard/`.

## Part 1: Material Science (Superconductivity)
*Goal: Show how Glyphs explain physical properties.*
1.  **Load Data:** Select `Superconductivity.csv`.
2.  **View:** DimCompare (PCA vs. UMAP).
3.  **Action:**
    - Zoom into a distinct cluster.
    - **Narrative:** "We see a cluster here. Why? Let's look at the Glyph."
    - **Highlight:** Point to the positive bar for `critical_temp`.
    - **Narrative:** "This glyph tells us this group has a significantly higher critical temperature. We've identified the high-performance materials instantly."

## Part 2: Industrial (Semiconductor/Financial)
*Goal: Show "Truth" via DimCompare and Traceability.*
1.  **Load Data:** Select `Semiconductor_Manufacturing.csv` (or `Financial`).
2.  **View:** DimCompare (PCA vs. t-SNE).
3.  **Action:**
    - Find a small outlier group in t-SNE.
    - **Narrative:** "Is this a real fault or a t-SNE artifact?"
    - **Interaction:** Hover over the group. Watch the PCA view.
    - **Observation:** "See? It highlights a tight group in PCA too. It's real."
    - **Traceability:** Hover to show Tooltip. "Sample ID: 5502. We can now trace this back to the specific machine log."

## Part 3: Entertainment (Movies)
*Goal: Relatability and "Fun" factor.*
1.  **Load Data:** Select `TMDB_5000_Movies.csv`.
2.  **View:** DimCompare (UMAP vs. t-SNE).
3.  **Action:**
    - Find the "Blockbuster" cluster.
    - **Glyph:** Show bars for `budget` (High) and `revenue` (High).
    - **Narrative:** "This is the Marvel/Star Wars cluster."
    - Find the "Indie" cluster.
    - **Glyph:** Show bars for `vote_average` (High) but `budget` (Low).
    - **Narrative:** "These are the critically acclaimed indie movies. The tool captures these cultural nuances purely from the data."

## Part 4: BarDar (The "Best Method" Selection)
*Goal: Quantitative justification.*
1.  **Tab:** Switch to **BarDar**.
2.  **Action:**
    - Compare the areas of PCA vs. UMAP.
    - **Narrative:** "Visually, UMAP looks better. But BarDar proves it. The bar for UMAP is 20% longer, meaning it has a better Silhouette and S-Dbw score. We should use UMAP for this report."
