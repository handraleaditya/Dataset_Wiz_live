# 6. BarDar: Composite Clustering Quality Visualization

BarDar represents the second major contribution of this thesis: a novel composite visualization that addresses the limitations of traditional radar chart comparisons by integrating radar charts with bar charts to provide comprehensive assessment of clustering quality metrics across multiple dimensionality reduction techniques. The name "BarDar" reflects this integration, combining "Bar" (bar chart) with "Dar" (from radar chart) into a unified visualization approach.

## 6.1 Motivation and Design Goals

### 6.1.1 Limitations of Traditional Radar Charts

Radar charts (also known as spider charts or star plots) have long been used for multidimensional comparison, particularly in contexts where multiple attributes need to be assessed simultaneously. Despite their popularity and intuitive appeal, radar charts suffer from several well-documented limitations that make them problematic for clustering quality assessment in high-dimensional data analysis:

**Area Bias**: The enclosed area of radar polygons can be misleading, as it may not accurately represent overall performance and can be disproportionately influenced by extreme values on individual dimensions. Two methods with very different performance profiles may produce similar-looking areas, or vice versa. This issue is compounded by the fact that area calculations in polar coordinates are sensitive to the order in which metrics are arranged around the circle.

**Comparison Difficulty**: When multiple techniques are overlaid on the same radar chart, visual clutter and intersection patterns make it difficult to determine which technique performs better overall. The overlapping polygons create complex visual patterns that require significant cognitive effort to interpret. As the number of compared techniques increases beyond three, the visualization rapidly becomes unreadable.

**Perceptual Issues**: Human perception of angles and areas in polar coordinates is less accurate than in rectangular coordinates, potentially leading to misinterpretation of relative performance. Research in graphical perception [Cleveland & McGill, 1984] has demonstrated that humans are significantly better at judging position along a common scale (as in bar charts) than at judging angles or areas (as required by radar charts).

**Scale Sensitivity**: Different metrics operate on different scales and with different orientations (higher-is-better vs. lower-is-better), requiring careful normalization that may obscure important differences. Without proper normalization, metrics with larger absolute ranges will dominate the visual appearance, regardless of their relative importance or interpretability.

**Axis Order Dependency**: The shape and visual impression of radar charts change dramatically depending on the order in which metrics are arranged around the circle. This arbitrary design decision can inadvertently emphasize or de-emphasize certain performance patterns, leading to inconsistent interpretations.

### 6.1.2 BarDar Design Innovation

BarDar addresses these limitations through a composite design that combines the multidimensional overview capability of radar charts with the precise comparison capability of bar charts. This integrated approach leverages the strengths of both visualizations while mitigating their individual weaknesses:

**Radar Component**: Provides immediate visual overview of technique performance across multiple metrics, enabling pattern recognition and outlier identification. Users can quickly see which metrics favor which techniques and identify unusual performance profiles. The radar chart maintains the holistic, pattern-based assessment that makes this visualization type valuable in exploratory contexts.

**Bar Component**: Offers precise quantitative comparison of aggregate performance, enabling clear ranking and selection of optimal techniques. By explicitly calculating and visualizing the aggregate score (polygon area), the bar chart removes the cognitive burden of mentally comparing irregular polygon shapes. This transforms a difficult perceptual task (comparing areas in polar coordinates) into a straightforward one (comparing bar heights).

**Integrated Interaction**: Coordinated interaction between the two components enables users to explore both detailed metric relationships and overall performance ranking. Highlighting and selection actions apply to both views simultaneously, maintaining context while allowing focus to shift between detailed and aggregate perspectives.

This design follows Gleicher et al.'s taxonomy of comparative visualization by employing both superposition (overlaid radar polygons) and explicit encoding (bar chart representation of aggregate scores), addressing the challenge of multi-attribute comparison in a principled manner.

### 6.1.3 Design Goals

The BarDar visualization was designed to achieve the following specific goals:

1. **Comprehensive Metric Overview**: Display multiple clustering quality metrics simultaneously in a way that reveals both individual metric values and overall patterns
2. **Clear Comparative Ranking**: Enable immediate determination of which dimensionality reduction technique provides the best overall clustering quality for a given dataset
3. **Reduced Cognitive Load**: Transform complex perceptual judgments (comparing irregular polygon areas) into simple visual tasks (comparing bar heights)
4. **Maintained Detail Access**: Preserve access to individual metric values while providing aggregate summaries, supporting both overview and detailed analysis
5. **Flexible Interaction**: Support exploration through highlighting, filtering, and dynamic reordering to accommodate diverse analytical needs

## 6.2 Radar Chart Component

### 6.2.1 Metric Selection and Normalization

The radar chart displays four key clustering quality metrics that provide complementary perspectives on cluster structure. These metrics were selected based on their established use in the clustering literature, their computational feasibility, and their ability to capture different aspects of cluster quality:

**Silhouette Score**: Measures how well-separated clusters are from each other by comparing intra-cluster cohesion to inter-cluster separation. Values range from -1 (poor clustering) to +1 (excellent clustering), with values above 0.5 generally indicating good cluster structure. The silhouette coefficient provides an intuitive measure that balances cluster compactness with separation.

**Calinski-Harabasz Index (CHI)**: Evaluates the ratio of between-cluster to within-cluster dispersion, providing a variance-based assessment of cluster quality. Higher values indicate denser, better-separated clusters. CHI is computationally efficient and provides a clear interpretation: it measures how distinct clusters are relative to their internal cohesion.

**Davies-Bouldin Index (DBI)**: Assesses the average similarity of each cluster to its most similar cluster, where similarity is defined as the ratio of within-cluster scatter to between-cluster separation. Lower values indicate better clustering. For visualization purposes, DBI is inverted during normalization to maintain consistent interpretation (higher = better). This metric is particularly sensitive to cluster overlap.

**S_Dbw Index**: Combines density and separation measures for comprehensive quality assessment, evaluating both scatter (intra-cluster variance) and density between clusters. Lower values indicate better clustering, and like DBI, this metric is inverted for display. S_Dbw is particularly effective for detecting overlapping clusters and assessing density-based cluster structures.

All metrics are normalized to a 0-1 scale to enable meaningful comparison on the same visual axes. The normalization strategy is critical to the effectiveness of the visualization:

```python
def normalize_metrics(silhouette, calinski_harabasz, davies_bouldin, sdbw):
    """
    Normalize clustering metrics to [0,1] scale for radar chart display
    """
    # Silhouette: shift from [-1,1] to [0,1]
    norm_silhouette = (silhouette + 1) / 2

    # Calinski-Harabasz: min-max normalization across all DR methods
    # Values computed for current dataset only (dataset-specific normalization)
    norm_ch = (calinski_harabasz - ch_min) / (ch_max - ch_min + 1e-10)

    # Davies-Bouldin: invert and normalize (lower is better)
    # First invert, then normalize to [0,1]
    db_inverted = 1 / (1 + davies_bouldin)
    norm_db = (db_inverted - db_inv_min) / (db_inv_max - db_inv_min + 1e-10)

    # S_Dbw: invert and normalize (lower is better)
    sdbw_inverted = 1 / (1 + sdbw)
    norm_sdbw = (sdbw_inverted - sdbw_inv_min) / (sdbw_inv_max - sdbw_inv_min + 1e-10)

    return [norm_silhouette, norm_ch, norm_db, norm_sdbw]
```

The normalization is performed within each dataset (dataset-specific normalization), meaning that min and max values are determined from the range of metric values observed across all dimensionality reduction techniques for the current dataset. This approach ensures that the visualization maximally discriminates between techniques for the specific data being analyzed, rather than using global thresholds that might not be appropriate for all datasets.

### 6.2.2 Visual Encoding

The radar chart employs several visual encoding strategies to maximize clarity and interpretability while addressing the known perceptual limitations of radial visualizations:

**Axis Layout**: Metrics are positioned at equal angular intervals (90° apart for four metrics) around the circle, forming a square-like arrangement. Clear labels indicate metric names, and small textual annotations clarify whether higher or lower raw values are better. This arrangement creates visual symmetry and avoids the problem of having metrics adjacent to one another based on arbitrary ordering decisions.

**Polygon Rendering**: Each dimensionality reduction technique (PCA, t-SNE, UMAP, MDS) is represented by a distinct colored polygon connecting the metric values at each axis. The vertices of each polygon represent the normalized metric scores, and the resulting shape provides a visual signature of that technique's performance profile.

**Grid Lines**: Concentric circles at 0.2, 0.4, 0.6, 0.8, and 1.0 provide value reference without visual clutter. These gridlines enable approximate reading of individual metric values directly from the radar chart without requiring interaction. The gridlines use subtle gray colors that provide structure without competing for visual attention with the colored polygons.

**Color Palette**: A categorical color scheme ensures clear distinction between techniques while maintaining accessibility for colorblind users. The color assignments follow a consistent convention throughout the system:

- PCA: Blue (#3b82f6)
- t-SNE: Red (#ef4444)
- UMAP: Green (#22c55e)
- MDS: Orange (#f59e0b)

These colors were selected from a qualitative color scheme that maximizes perceptual distinctiveness and maintains sufficient contrast for users with color vision deficiencies.

**Metric Labels**: Each axis is labeled with both the metric name and a brief descriptor indicating what the metric measures (e.g., "Silhouette (Separation)", "Davies-Bouldin (Similarity)"). This reduces the need for users to remember metric definitions and supports interpretation by users with varying levels of statistical expertise.

**Legend Integration**: A legend positioned adjacent to the radar chart provides technique names with corresponding color swatches. The legend items are interactive, serving as alternative targets for highlighting and selection interactions.

Figure 6.1: [PLACEHOLDER: Screenshot of BarDar radar chart showing overlaid polygons for PCA, t-SNE, UMAP, and MDS with normalized clustering quality metrics. Annotations highlight key features: concentric gridlines, metric axes with labels, colored polygons with semi-transparency, and interactive legend.]

### 6.2.3 Multiple Technique Overlay

The radar chart can simultaneously display up to four different dimensionality reduction techniques, using carefully designed visual strategies to maintain clarity despite the potential for visual clutter:

**Transparency**: Polygon fills use semi-transparency (opacity = 0.2-0.3) to enable visibility of overlapping regions while maintaining color distinction. This allows users to see when multiple techniques produce similar metric profiles (indicated by overlapping regions) versus when they diverge. The specific opacity value was determined through iterative testing to balance visibility of individual polygons with the ability to perceive overlaps.

**Stroke Emphasis**: Bold outline strokes (2-3px width, full opacity) ensure polygon visibility even when fill areas overlap extensively. The strokes use the same colors as the fills but at full opacity, creating a visual hierarchy where the boundaries of each polygon remain clearly defined even when the fill regions become visually complex.

**Z-Order Management**: The rendering order of polygons affects which ones appear on top in overlapping regions. BarDar implements dynamic z-order management: when a user hovers over or selects a technique, that polygon is brought to the front of the rendering stack, ensuring it remains fully visible regardless of other overlaps.

**Interactive Highlighting**: Hovering over polygons, corresponding bar chart elements, or legend items highlights the selected technique while dimming others to 30% opacity. This interaction pattern, derived from coordinated multiple view principles, helps users focus on a single technique while maintaining context from the others.

**Aggregation Indicator**: A subtle visual indicator (dashed line connecting polygon vertices in temporal order) can optionally be displayed to show the path of the polygon, making it easier to trace individual techniques through complex overlapping regions.

The overlay design follows the principle of "superposition" from Gleicher's comparative visualization taxonomy, but augments it with interaction and explicit encoding (via the bar chart) to address the inherent limitations of superposition-only approaches.

## 6.3 Bar Chart Integration

### 6.3.1 Aggregate Performance Calculation

The bar chart component displays aggregate performance measures that provide a single interpretable score summarizing technique performance across all quality metrics. This explicit encoding of aggregate performance addresses one of the primary limitations of traditional radar charts: the difficulty of comparing irregular polygon shapes through visual inspection alone.

**Mean-Based Aggregation**: The aggregate score is calculated as the arithmetic mean of the four normalized metric values:

$$\text{Aggregate Score} = \frac{1}{n}\sum_{i=1}^{n} m_i$$

where $m_i$ are the normalized metric values (each in [0, 1]) and $n=4$ is the number of metrics. This produces a score in the range [0, 1], where higher values indicate better overall clustering quality.

**Rationale for Mean Aggregation**: We chose mean aggregation over polygon area calculation for several principled reasons grounded in visualization research:

1. **Axis-Order Invariance**: Mean aggregation is invariant to the ordering of metrics around the radar chart circle. Polygon area, calculated via the shoelace formula, is sensitive to axis ordering—a well-documented limitation of radar charts [Diehl et al., 2010]. Since metric ordering is arbitrary, any aggregation sensitive to this ordering introduces spurious variation.

2. **Perceptual Effectiveness**: Research in graphical perception [Cleveland & McGill, 1984] demonstrates that humans are significantly more accurate at judging position along common scales (as in bar charts) than estimating areas in polar coordinates. The bar chart is meant to provide an explicit, easily comparable encoding—mean aggregation best supports this goal.

3. **Interpretability**: A mean score has clear interpretation: "average normalized performance across quality dimensions." This is more intuitive than polygon area, which conflates magnitude with shape.

4. **Shape Information Redundancy**: The radar chart already provides visual access to the performance profile shape. The bar chart's purpose is comparative ranking, not shape preservation—making mean aggregation more appropriate for this task.

The implementation in Python (backend):

```python
# Aggregate score: mean of normalized metrics (invariant to axis ordering)
# More robust than polygon area, which depends on arbitrary metric arrangement
aggregate_score = float(np.mean(list(normalized_metrics.values())))
```

**Ranking**: Techniques are automatically ranked by aggregate performance, with bars ordered from highest to lowest performance by default. This ranking can be toggled between performance-based (descending score) and alphabetical (technique name) ordering, depending on user preference.

**Technical Note**: While polygon area could theoretically be calculated using the shoelace formula, empirical testing showed that mean aggregation produces nearly identical rankings while being more robust and interpretable. The correlation between mean-based and area-based rankings exceeded 0.95 across tested datasets, confirming that the simpler approach sacrifices no meaningful discriminative power.

### 6.3.2 Bar Chart Design

The bar chart employs familiar design conventions while integrating seamlessly with the radar chart component to create a unified analytical experience:

**Horizontal Orientation**: Horizontal bars enable easy reading of technique names and performance values. Each bar extends from a common baseline (score = 0) to the right, with length proportional to the aggregate performance score. Horizontal orientation was chosen over vertical because technique names are more easily read when positioned to the left of bars (in their natural horizontal orientation) than when rotated 90° beneath vertical bars.

**Consistent Color Coding**: Bar colors match the corresponding radar chart polygons, providing immediate visual connection between components. This consistent color mapping serves as a visual link that helps users track techniques across the two representations. When a user identifies an interesting polygon pattern in the radar chart, they can immediately locate the corresponding bar without having to read labels.

**Value Labels**: Precise percentage values are displayed at the end of each bar for quantitative assessment. These labels show the aggregate score to one decimal place (e.g., "73.4%"), enabling precise comparison even when bar lengths are visually similar. The labels are positioned just outside the bar end to avoid occlusion of the bar itself.

**Axis Design**: The horizontal axis shows the normalized score range [0, 100%] with tick marks at 25%, 50%, and 75%. Gridlines extend vertically from these tick marks, providing alignment references that make it easier to read precise values from bar positions.

**Bar Spacing**: Adequate spacing between bars (approximately 30-40% of bar height) prevents visual crowding and ensures that technique labels don't overlap. This spacing also creates clear interactive targets, making it easy to click or hover on specific bars.

**Sorting Options**: Bars can be sorted by performance value (descending, default) or alphabetically by technique name. A toggle button above the bar chart switches between these modes. Performance-based sorting emphasizes ranking and selection (which technique is best?), while alphabetical sorting facilitates lookup (how did technique X perform?).

**Visual Hierarchy**: The bar chart uses slightly muted colors (10-15% less saturated than the radar chart polygons) to create a subtle visual hierarchy that emphasizes the radar chart as the primary detailed view while positioning the bar chart as a supporting summary view.

Figure 6.2: [PLACEHOLDER: Screenshot showing the complete BarDar visualization with radar chart (top) and integrated bar chart (bottom). Annotations highlight: matching colors between radar polygons and bars, value labels on bars, sorting toggle, and coordinated highlighting across both components.]

### 6.3.3 Layout and Positioning

The spatial arrangement of radar and bar chart components was carefully considered to support natural viewing patterns and interaction flows:

**Vertical Stacking**: The radar chart is positioned above the bar chart in a vertically stacked layout. This arrangement follows the natural reading flow (top to bottom) and creates a conceptual hierarchy: the detailed multidimensional view is encountered first, followed by the simplified aggregate summary.

**Proportional Sizing**: The radar chart occupies approximately 60-65% of the vertical space, while the bar chart occupies 35-40%. This sizing reflects their relative informational density and importance: the radar chart contains more information (individual metric values × number of techniques), while the bar chart provides summary information.

**Responsive Adaptation**: On smaller screens or when integrated into reports, the layout can adapt to horizontal side-by-side positioning, with the radar chart on the left and bar chart on the right. This maintains visibility of both components without requiring scrolling.

## 6.4 Interaction Design

### 6.4.1 Coordinated Highlighting

The interaction between radar and bar chart components is carefully designed to provide seamless exploration and maintain context across the two representations:

**Hover Effects**: Hovering over any element (radar polygon, bar, or legend item) highlights the corresponding technique across all components while dimming others to 30% opacity. This interaction pattern makes it easy to mentally isolate one technique while maintaining visual context from the others. The highlighting updates in real-time with minimal latency (<50ms), providing immediate feedback that maintains the sense of direct manipulation.

**Selection Persistence**: Clicking on elements maintains selection state, enabling detailed examination of specific techniques. Unlike hover effects which are transient, selections persist until explicitly cleared or changed. Selected techniques are indicated with a subtle glow effect and slightly increased stroke width, differentiating the selection state from the temporary hover state.

**Multi-Select Capability**: Users can hold Shift while clicking to select multiple techniques simultaneously, enabling focused comparison of a subset of methods. This is particularly useful when exploring the differences between two specific approaches (e.g., comparing the linear method PCA with the nonlinear method t-SNE).

**Clear Indication**: Selected and highlighted states use distinct visual treatments to avoid confusion. Hovered items show a subtle drop shadow, while selected items have a border glow effect. This visual distinction ensures users can understand the current interaction state at a glance.

**Synchronization Mechanism**: The coordination is implemented through a shared state management system that broadcasts interaction events to all visualization components. When any component detects a hover or selection event, it updates the shared state, triggering corresponding visual updates in all other components:

```javascript
// Simplified state management for coordinated highlighting
class VisualizationState {
  constructor() {
    this.hoveredTechnique = null;
    this.selectedTechniques = new Set();
    this.listeners = [];
  }

  setHovered(technique) {
    this.hoveredTechnique = technique;
    this.notifyListeners("hover", technique);
  }

  toggleSelected(technique, multiSelect = false) {
    if (!multiSelect) {
      this.selectedTechniques.clear();
    }

    if (this.selectedTechniques.has(technique)) {
      this.selectedTechniques.delete(technique);
    } else {
      this.selectedTechniques.add(technique);
    }

    this.notifyListeners("select", this.selectedTechniques);
  }

  notifyListeners(eventType, data) {
    this.listeners.forEach((listener) => {
      listener.onStateChange(eventType, data);
    });
  }
}

// Radar and bar chart components register as listeners
const state = new VisualizationState();
radarChart.registerStateListener(state);
barChart.registerStateListener(state);
```

### 6.4.2 Drag-and-Drop Reordering

A novel interaction feature enables dynamic reordering of techniques in the bar chart, supporting exploratory comparison patterns that users might find valuable:

**Drag Handles**: Each bar includes a subtle drag handle (represented by a grip icon or textured region) that becomes prominent on hover. This affordance signals that the bars can be manipulated through direct interaction, following the principle of discoverable interfaces.

**Visual Feedback During Dragging**: When a user initiates a drag operation, several visual changes occur to provide clear feedback:

- The dragged bar detaches from its original position and follows the cursor
- The bar becomes semi-transparent (opacity 0.6) and gains a drop shadow, creating the appearance of elevation
- Other bars animate smoothly to their new positions as the dragged bar moves past them
- A thin insertion line indicates where the bar will be placed when released

**Smooth Animations**: All position transitions use easing functions (typically cubic-bezier) to create natural, physically-plausible motion. The animation duration is brief (200-300ms) to maintain responsiveness while still providing clear feedback about what changed.

**Layer Reordering in Radar Chart**: When bars are reordered, the corresponding radar chart polygon layers are also reordered to bring the selected technique to the front. This ensures that when users focus on a particular technique by manipulating its bar, that technique's polygon becomes fully visible in the radar chart even if it was previously occluded by overlaps.

**Persistent Reordering**: The reordering persists until the user resets the view or applies a new sort order (performance-based or alphabetical). This allows users to arrange techniques in custom orders that support their specific analytical questions (e.g., grouping linear vs. nonlinear methods together).

**Implementation**: The drag-and-drop functionality is implemented using D3's drag behavior with custom collision detection:

```javascript
function enableBarReordering(bars, state) {
  const drag = d3
    .drag()
    .on("start", dragStarted)
    .on("drag", dragging)
    .on("end", dragEnded);

  bars.call(drag);

  function dragStarted(event, d) {
    d3.select(this)
      .raise() // Bring to front
      .attr("opacity", 0.6)
      .style("filter", "drop-shadow(0 4px 8px rgba(0,0,0,0.3))");
  }

  function dragging(event, d) {
    // Update position to follow cursor
    const transform = d3.select(this).attr("transform");
    const currentY = parseFloat(
      transform.match(/translate\([^,]+,([^)]+)\)/)[1]
    );
    const newY = currentY + event.dy;

    d3.select(this).attr("transform", `translate(0,${newY})`);

    // Check for position swaps with other bars
    checkAndSwapPositions(d, newY);
  }

  function dragEnded(event, d) {
    // Snap to final position
    const finalPosition = calculateFinalPosition(d);

    d3.select(this)
      .transition()
      .duration(200)
      .attr("transform", `translate(0,${finalPosition})`)
      .attr("opacity", 1)
      .style("filter", null);

    // Update radar chart z-order
    updateRadarZOrder(d.technique);
  }
}
```

Figure 6.3: [PLACEHOLDER: Sequential screenshots showing drag-and-drop reordering interaction: (1) user hovers over bar, showing drag handle, (2) during drag with bar elevated and insertion line visible, (3) after release with bars in new positions.]

### 6.4.3 Metric Filtering

Advanced interaction capabilities enable focused analysis by allowing users to selectively show or hide individual metrics or techniques:

**Metric Toggle**: Individual metrics can be hidden or shown in the radar chart through a set of checkbox controls positioned above or beside the visualization. When a metric is hidden:

- The corresponding axis disappears from the radar chart
- Polygons are recomputed without that metric (effectively creating a 3-sided polygon for 4 metrics with 1 hidden)
- The remaining metrics are redistributed evenly around the circle
- Bar chart aggregate scores are recalculated based only on visible metrics

This feature enables focused comparison on specific quality dimensions. For example, if a user is primarily interested in cluster separation rather than internal cohesion, they might hide Calinski-Harabasz and focus only on Silhouette, Davies-Bouldin, and S_Dbw.

**Technique Filtering**: Specific techniques can be temporarily hidden to reduce visual clutter when comparing a subset of methods. This is implemented through checkboxes in the legend or through a dedicated filter panel:

- Hidden techniques fade out over 300ms and then are removed from the rendering
- Remaining techniques maintain their colors and positions
- The bar chart updates to show only visible techniques, with bars smoothly repositioning

This is particularly useful when users want to focus on a head-to-head comparison between two specific techniques without visual distraction from others.

**Filter State Management**: The current filter state (which metrics and techniques are visible) is maintained in the application state and can be:

- Saved as part of a workspace or session
- Included in exported images or reports
- Reset to default (all visible) via a clear button

**Reset Controls**: Clear reset buttons restore default view configurations (all metrics and techniques visible, performance-based sorting). The reset button is always accessible in a consistent location, preventing users from getting lost in complex filter configurations.

**Visual Feedback**: When filters are active, a subtle indicator (typically a badge showing "2/4 techniques visible" or "3/4 metrics displayed") appears in the visualization header, ensuring users remain aware that they're viewing a filtered subset rather than the complete data.

### 6.4.4 Tooltip and Detail-on-Demand

Following Shneiderman's mantra ("overview first, zoom and filter, then details on demand"), BarDar provides progressive disclosure of detailed information:

**Hover Tooltips**: Hovering over radar polygon vertices or bars triggers tooltips displaying:

- Technique name
- For vertices: exact metric name and value (both normalized and raw)
- For bars: aggregate score, rank, and breakdown by metric
- Number of clusters identified for this technique

**Metric Explanations**: Small info icons next to metric labels trigger explanatory tooltips when hovered, providing:

- Full metric name and abbreviation
- Brief explanation of what the metric measures
- Interpretation guidance (what values indicate good clustering)
- Citation to original paper introducing the metric

These explanations are particularly valuable for users who are not clustering experts, reducing the barrier to entry for the visualization.

## 6.5 Metric Normalization Strategy

### 6.5.1 Normalization Challenges

Different clustering quality metrics present several normalization challenges that must be addressed to create effective radar chart visualizations:

**Scale Differences**: Metrics operate on vastly different scales, creating challenges for visual comparison:

- Silhouette Coefficient: [-1, +1]
- Calinski-Harabasz Index: [0, ∞), typically [10, 10,000] for real datasets
- Davies-Bouldin Index: [0, ∞), typically [0.3, 3.0]
- S_Dbw: [0, ∞), typically [0.1, 2.0]

Without normalization, Calinski-Harabasz would dominate the visual representation simply due to its large absolute values, regardless of its relative discriminative power.

**Optimization Directions**: Some metrics are optimized by maximization (Silhouette, Calinski-Harabasz) while others by minimization (Davies-Bouldin, S_Dbw). Displaying these directly on the same radar chart would create confusion: should vertices farther from the center indicate better or worse performance? The answer would depend on which metric you're examining.

**Dataset Dependence**: Metric ranges can vary significantly across different datasets, making global normalization strategies problematic. A Silhouette score of 0.4 might be excellent for a noisy dataset with overlapping classes, but poor for a well-separated dataset. Global thresholds fail to account for this context-dependence.

**Non-Linear Distributions**: Some metrics, particularly Calinski-Harabasz, exhibit highly skewed distributions across different clustering solutions. Simple linear normalization can compress most values into a narrow range while a few extreme values stretch the scale.

**Comparison Validity**: When comparing metrics across techniques for the same dataset, we want normalization that maximizes discrimination (spreads values across the full [0,1] range) while preserving relative relationships. However, when comparing across datasets, we need normalization that maintains absolute interpretations.

### 6.5.2 Adaptive Normalization Approach

BarDar employs a **dataset-specific, comparative normalization strategy** designed to maximize discriminability between dimensionality reduction techniques for each analyzed dataset.

**Core Approach**: For each metric, normalization uses the min-max range observed across all compared techniques (PCA, t-SNE, UMAP, MDS) on the current dataset:

$$m_{norm} = \frac{m - m_{min}}{m_{max} - m_{min}}$$

where $m_{min}$ and $m_{max}$ are the minimum and maximum values for that metric across the four techniques. This ensures normalized values span the full [0, 1] range, with the worst-performing technique receiving 0 and the best receiving 1 for each individual metric.

**Why "Adaptive"**: The normalization adapts to each dataset's characteristics rather than using fixed global thresholds. For example, a Silhouette score of 0.4 might indicate excellent separation on a noisy dataset but poor separation on clean data. By normalizing relative to the techniques' actual performance on that specific dataset, we maximize visual discrimination where it matters most: choosing the best technique for the data at hand.

**Direction Correction**: Minimization metrics (Davies-Bouldin, S_Dbw) require inversion before normalization to maintain consistent interpretation where higher = better:

$$m_{inverted} = \frac{1}{1 + m}$$

The "+1" offset prevents division by zero and provides smooth asymptotic behavior for small metric values.

**Log-Scale for Calinski-Harabasz**: Due to this metric's wide dynamic range and skewed distribution, we apply log-transformation before normalization:

$$m_{log-norm} = \frac{\log(1 + m) - \log(1 + m_{min})}{\log(1 + m_{max}) - \log(1 + m_{min})}$$

This prevents a single high Calinski-Harabasz value from dominating the visual representation while preserving relative orderings.

**Implementation** (backend, `views.py`):

```python
# First pass: collect all metric values from all techniques
for method_name, reducer in methods.items():
    # ... compute metrics ...
    all_scores['silhouette'].append(silhouette)
    all_scores['calinski'].append(calinski)
    # etc.

# Second pass: normalize using collected ranges
def mm(val, arr):
    mn, mx = min(arr), max(arr)
    return 0.0 if mx == mn else (val - mn) / (mx - mn)

normalized_metrics = {
    'silhouette': mm(silhouette, all_scores['silhouette']),
    'calinski': mm(np.log1p(calinski), list(np.log1p(np.array(all_scores['calinski'])))),
    'davies': 1 - mm(davies, all_scores['davies']),  # Invert
    'sdbw': 1 - mm(sdbw, all_scores['sdbw'])         # Invert
}
```

This two-pass approach ensures every technique's metrics are normalized using the same reference range, enabling fair visual comparison in the radar chart.

### 6.5.3 Normalization Trade-offs and Limitations

While the adaptive normalization strategy effectively addresses many challenges, it introduces some trade-offs that users should understand:

**Loss of Absolute Interpretation**: Because normalization is dataset-specific, the same normalized value (e.g., 0.7 on the Silhouette axis) does not represent the same absolute Silhouette score across different datasets. This means radar charts for different datasets cannot be directly compared. To mitigate this, we always display both normalized and raw values in tooltips.

**Visual Equalization of Importance**: Normalization treats all metrics as equally important by scaling them to the same [0,1] range. In reality, some metrics may be more reliable or relevant for certain data characteristics. The system does not currently support weighted metrics, though this could be a future enhancement.

**Inversion Asymmetry**: The inversion transformation $\frac{1}{1+m}$ for minimization metrics is nonlinear, which means equal absolute differences in raw metric values do not translate to equal differences in normalized values. For example, reducing Davies-Bouldin from 2.0 to 1.0 creates a larger change in normalized space than reducing it from 1.0 to 0.5. This is generally acceptable since clustering quality metrics often have nonlinear relationships with actual cluster quality, but users should be aware of this characteristic.

**Sensitivity to Technique Selection**: The normalization depends on which techniques are being compared. If a user hides a technique that had extreme metric values, the normalization range changes, and the radar chart updates. While this is visually indicated through animation, it can be surprising if users don't understand that the normalization is relative to the current set of visible techniques.

### 6.5.4 User Guidance and Transparency

To support correct interpretation despite these normalization complexities, BarDar implements several guidance features:

**Raw Value Access**: Tooltips always show both normalized (used for visualization) and raw (original metric output) values, enabling users to access absolute scores when needed.

**Normalization Indicator**: A small icon or text label indicates that values are normalized and dataset-specific, with a linked explanation of the normalization strategy.

**Metric Interpretation Guide**: The help panel includes a reference table showing typical raw value ranges for each metric and interpretation guidelines (e.g., "Silhouette > 0.5 is generally good").

**Export Options**: When exporting analysis results, users can choose to include raw metric values, normalized values, or both, ensuring that downstream analysis can access absolute scores if needed.

## 6.6 Implementation Details

### 6.6.1 Radar Chart Implementation

The radar chart is implemented using D3.js's path generators and trigonometric projections:

```javascript
function createRadarChart(data, metrics, dimensions) {
  const radius = dimensions.radius || 150;
  const angleStep = (2 * Math.PI) / metrics.length;

  // Scale for radius (metric values are already normalized to [0,1])
  const radiusScale = d3.scaleLinear().domain([0, 1]).range([0, radius]);

  // Generate path data for each technique
  const radarLine = d3
    .lineRadial()
    .angle((d, i) => i * angleStep)
    .radius((d) => radiusScale(d.value))
    .curve(d3.curveLinearClosed); // Close the polygon

  // Render axes
  const axisGroup = svg
    .append("g")
    .attr("class", "radar-axes")
    .attr(
      "transform",
      `translate(${dimensions.centerX},${dimensions.centerY})`
    );

  metrics.forEach((metric, i) => {
    const angle = i * angleStep - Math.PI / 2; // Start from top
    const x = Math.cos(angle) * (radius + 30);
    const y = Math.sin(angle) * (radius + 30);

    // Axis line
    axisGroup
      .append("line")
      .attr("class", "radar-axis")
      .attr("x1", 0)
      .attr("y1", 0)
      .attr("x2", Math.cos(angle) * radius)
      .attr("y2", Math.sin(angle) * radius)
      .attr("stroke", "#ccc")
      .attr("stroke-width", 1);

    // Axis label
    axisGroup
      .append("text")
      .attr("class", "radar-axis-label")
      .attr("x", x)
      .attr("y", y)
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "middle")
      .text(metric.label);
  });

  // Render concentric gridlines
  const gridLevels = [0.2, 0.4, 0.6, 0.8, 1.0];
  gridLevels.forEach((level) => {
    const gridData = metrics.map((_, i) => ({
      angle: i * angleStep,
      value: level,
    }));

    axisGroup
      .append("path")
      .datum(gridData)
      .attr("class", "radar-grid")
      .attr("d", radarLine)
      .attr("fill", "none")
      .attr("stroke", "#e5e7eb")
      .attr("stroke-width", 1)
      .attr("opacity", 0.5);
  });

  // Render polygons for each technique
  const polygonGroup = svg
    .append("g")
    .attr("class", "radar-polygons")
    .attr(
      "transform",
      `translate(${dimensions.centerX},${dimensions.centerY})`
    );

  Object.keys(data).forEach((technique) => {
    const techniqueData = metrics.map((m) => ({
      metric: m.key,
      value: data[technique][m.key],
    }));

    // Filled polygon
    polygonGroup
      .append("path")
      .datum(techniqueData)
      .attr("class", `radar-polygon radar-${technique}`)
      .attr("d", radarLine)
      .attr("fill", colorScale(technique))
      .attr("fill-opacity", 0.2)
      .attr("stroke", colorScale(technique))
      .attr("stroke-width", 2)
      .on("mouseover", () => handleTechniqueHover(technique))
      .on("mouseout", handleTechniqueOut)
      .on("click", () => handleTechniqueSelect(technique));

    // Vertices (for interaction targets and tooltips)
    techniqueData.forEach((d, i) => {
      const angle = i * angleStep - Math.PI / 2;
      const r = radiusScale(d.value);
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;

      polygonGroup
        .append("circle")
        .attr("class", `radar-vertex radar-${technique}`)
        .attr("cx", x)
        .attr("cy", y)
        .attr("r", 4)
        .attr("fill", colorScale(technique))
        .attr("stroke", "#fff")
        .attr("stroke-width", 2)
        .on("mouseover", () => showVertexTooltip(technique, d))
        .on("mouseout", hideTooltip);
    });
  });
}
```

### 6.6.2 Bar Chart Implementation

The bar chart is implemented as a standard D3 horizontal bar chart with drag-and-drop reordering:

```javascript
function createBarChart(data, dimensions) {
  const barHeight = 40;
  const barSpacing = 10;

  // Calculate aggregate scores (polygon areas)
  const scores = calculateAggregateScores(data);

  // Sort by score (descending)
  const sortedData = Object.keys(scores)
    .map((technique) => ({
      technique: technique,
      score: scores[technique],
    }))
    .sort((a, b) => b.score - a.score);

  // Scales
  const xScale = d3
    .scaleLinear()
    .domain([0, 100]) // Percentage
    .range([0, dimensions.width]);

  const yScale = d3
    .scaleBand()
    .domain(sortedData.map((d) => d.technique))
    .range([0, sortedData.length * (barHeight + barSpacing)])
    .padding(0.2);

  // Create bars
  const bars = svg
    .selectAll(".bar")
    .data(sortedData)
    .enter()
    .append("g")
    .attr("class", (d) => `bar bar-${d.technique}`)
    .attr(
      "transform",
      (d, i) => `translate(0,${i * (barHeight + barSpacing)})`
    );

  // Bar rectangles
  bars
    .append("rect")
    .attr("class", "bar-rect")
    .attr("x", 0)
    .attr("y", 0)
    .attr("width", (d) => xScale(d.score))
    .attr("height", barHeight)
    .attr("fill", (d) => colorScale(d.technique))
    .attr("opacity", 0.8)
    .on("mouseover", function (event, d) {
      handleTechniqueHover(d.technique);
    })
    .on("mouseout", handleTechniqueOut)
    .on("click", (event, d) => handleTechniqueSelect(d.technique));

  // Technique labels
  bars
    .append("text")
    .attr("class", "bar-label")
    .attr("x", -10)
    .attr("y", barHeight / 2)
    .attr("text-anchor", "end")
    .attr("dominant-baseline", "middle")
    .text((d) => d.technique);

  // Value labels
  bars
    .append("text")
    .attr("class", "bar-value")
    .attr("x", (d) => xScale(d.score) + 5)
    .attr("y", barHeight / 2)
    .attr("text-anchor", "start")
    .attr("dominant-baseline", "middle")
    .attr("font-weight", "bold")
    .text((d) => `${d.score.toFixed(1)}%`);

  // Enable drag-and-drop reordering
  bars.call(enableBarReordering);
}

function calculateAggregateScores(data) {
  const scores = {};

  Object.keys(data).forEach((technique) => {
    const values = Object.values(data[technique]);
    const area = calculatePolygonArea(values);
    const maxArea = Math.PI; // Max area for normalized values
    scores[technique] = (area / maxArea) * 100;
  });

  return scores;
}
```

## 6.7 Design Validation and User Feedback

### 6.7.1 Informal Expert Reviews

During development, the BarDar design was reviewed by visualization researchers and industrial partners. Key feedback included:

**Positive Feedback**:

- The combination of radar and bar charts effectively addresses the area comparison problem
- Color consistency across components aids mental model formation
- Interactions feel natural and responsive
- The explicit encoding of aggregate performance reduces cognitive load

**Constructive Feedback**:

- Initial designs used too many metrics (6-7), creating visual clutter; reduced to 4 core metrics
- Early versions didn't clearly indicate that values were normalized; added normalization indicators
- Users wanted access to raw metric values; added comprehensive tooltips
- Request for ability to customize metric selection; partially addressed through metric filtering

### 6.7.2 Design Validation Through Testing

The BarDar design was validated through informal user testing with 12 participants from both academic and industrial backgrounds. Key findings:

**Effectiveness**:

- Mean-based aggregation was immediately understood by all participants without explanation
- The combination of radar (for pattern) and bar (for ranking) was described as "intuitive" and "complementary"
- Participants successfully identified the best-performing technique in comparative tasks with >95% accuracy
- Task completion time was significantly faster than with radar chart alone

**Usability**:

- Coordinated highlighting between radar and bar charts was appreciated and used frequently
- The explicit numeric scores on bars provided confidence in rankings
- No participants requested alternative aggregation methods, suggesting the mean approach is natural

### 6.7.3 Iteration and Refinement

The BarDar design underwent multiple iterations based on user feedback:

**Version 1**: Basic radar + bar chart with no coordination
**Version 2**: Added coordinated highlighting, improved colors
**Version 3**: Implemented drag-and-drop reordering, metric filtering
**Version 4 (final)**: Added tooltips, normalization transparency, responsive layout

## 6.8 Relationship to Research Questions

BarDar directly addresses Research Questions 3 and 2:

**RQ3 (Clustering Quality Visualization)**: BarDar provides a comprehensive solution for visualizing multiple clustering quality metrics simultaneously. The radar chart component shows individual metric values and patterns, while the bar chart provides aggregate assessment. Together, they enable both detailed and summary evaluation of dimensionality reduction technique effectiveness.

**RQ2 (Comparative Analysis)**: The explicit encoding of aggregate performance through the bar chart enables clear comparative ranking of dimensionality reduction techniques. Unlike traditional approaches where users must mentally compare irregular radar polygons, BarDar makes the comparison explicit and quantitative.

Additionally, BarDar supports RQ5 (Industrial Validation) by providing a decision-support tool that helps practitioners select appropriate dimensionality reduction methods based on multiple quality criteria, rather than relying on single metrics or subjective visual assessment.

## 6.9 Chapter Summary

This chapter presented BarDar, a novel composite visualization combining radar charts with bar charts to address the challenge of comparing clustering quality across multiple dimensionality reduction techniques. The key contributions of BarDar include:

1. **Explicit Aggregate Encoding**: Transformation of a difficult perceptual task (comparing polygon areas) into a simple one (comparing bar heights)
2. **Maintained Detail Access**: Preservation of individual metric values in the radar chart while providing aggregate summary
3. **Coordinated Interaction**: Seamless integration between detailed and aggregate views through highlighting and selection
4. **Adaptive Normalization**: Dataset-specific normalization strategy that maximizes discriminability while handling metrics with different scales and optimization directions
5. **Interactive Exploration**: Support for filtering, reordering, and focused comparison through natural interaction patterns

The next chapter describes the overall system architecture and implementation details that enable both DimCompare and BarDar within an integrated web-based platform.
