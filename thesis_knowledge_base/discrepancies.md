# Discrepancies Report

This document outlines inconsistencies between the thesis draft/transcripts and the actual code implementation in `DatasetWiz`.

## 1. Clustering Algorithms
- **Thesis**: Mentions **HDBSCAN** as a key clustering algorithm, particularly for its ability to handle noise and varying densities.
- **Code**: Only **k-Means** is implemented in `dashboard/views.py` (`KMeans` from `sklearn`). There is no import or usage of `hdbscan`.

## 2. Metrics
- **Thesis**: Mentions "Number of Outliers" as a quality metric.
- **Code**: No explicit outlier detection or counting metric is implemented in the backend `compute_dimcompare` or `compute_bardar` functions.
- **Thesis**: Mentions "Bhattacharya distance" and "Jeffreys Matusita distance".
- **Code**: These are not implemented in the current `views.py`.

## 3. Visualization Details
- **Thesis**: Describes "DimCompare" as having *synchronized* dual views.
- **Code**: While `dimcompare.js` has zoom/pan logic, explicit cross-view synchronization (e.g., panning one view pans the other) needs to be verified. The current code seems to handle them as independent instances (`dimcompareViz1`, `dimcompareViz2`).
- **Thesis**: Mentions "floating bar charts" as a *novel* contribution.
- **Code**: The implementation exists, but the visual design (vertical bars with arrows) should be cross-referenced with any specific design claims in the thesis (e.g., "diverging" or specific color encodings) to ensure full alignment.

## 4. Terminology
- **Thesis**: Uses terms like "Data Gateway".
- **Code**: Project is named `DatasetWiz`. (Minor, but worth noting).

## 5. Missing Features
- **Thesis**: Discusses "Pattern Identification" and "Industrial Validation".
- **Code**: These are likely conceptual or process-oriented, but there are no specific "pattern detection" algorithms beyond standard clustering.
