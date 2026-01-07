// Color scheme for clusters - Sleek Monochrome/Slate Palette
const colors = [
    '#111827', // Obsidian (Black)
    '#4b5563', // Dark Gray
    '#9ca3af', // Medium Gray
    '#cbd5e1', // Light Slate
    '#64748b', // Slate
    '#374151', // Charcoal
    '#94a3b8', // Cool Gray
    '#1f2937', // Midnight
    '#e2e8f0', // Very Light Slate
    '#000000'  // Pure Black
];

// Add this at the top of the file with other constants
const dimMetricColors = {
    'Silhouette': '#111827',  // Black
    'Calinski': '#4b5563',    // Dark Gray
    'Davies': '#9ca3af',      // Medium Gray
    'S-Dbw': '#d1d5db'        // Light Gray
};

const palettes = {
    'monochrome': {
        metrics: dimMetricColors,
        clusters: ['#111827', '#4b5563', '#9ca3af', '#cbd5e1', '#64748b', '#374151', '#94a3b8', '#1f2937', '#e2e8f0', '#000000']
    },
    'blue-orange': {
        metrics: dimMetricColors,
        clusters: ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b', '#e377c2', '#7f7f7f', '#bcbd22', '#17becf']
    },
    'viridis': {
        metrics: dimMetricColors,
        clusters: ['#440154', '#482878', '#3e4989', '#31688e', '#26828e', '#1f9e89', '#35b779', '#6ece58', '#b5de2b', '#fde725']
    },
    'plasma': {
        metrics: dimMetricColors,
        clusters: ['#0d0887', '#46039f', '#7201a8', '#9c179e', '#bd3786', '#d8576b', '#ed7953', '#fb9f3a', '#fdca26', '#f0f921']
    },
    'magma': {
        metrics: dimMetricColors,
        clusters: ['#000004', '#140e36', '#3b0f70', '#641a80', '#8c2981', '#b73779', '#de4968', '#f7705c', '#fe9f6d', '#fcfdbf']
    },
    'inferno': {
        metrics: dimMetricColors,
        clusters: ['#000004', '#160b39', '#420a68', '#6a176e', '#932667', '#bc3754', '#dd513a', '#f37819', '#fca50a', '#fcffa4']
    },
    'cividis': {
        metrics: dimMetricColors,
        clusters: ['#00204d', '#002c69', '#003986', '#0045a5', '#0051c6', '#3363d6', '#5876e6', '#7a8af5', '#9ca0ff', '#c0b8ff']
    },
    'turbo': {
        metrics: dimMetricColors,
        clusters: ['#30123b', '#4145ab', '#4675ed', '#39a2fc', '#1bcfd4', '#24f898', '#7cfc56', '#c6e728', '#f6b61a', '#f86c10']
    }
};

// Main visualization class
class DimCompare {

    constructor(container, controlsPrefix) {
        this.container = d3.select(container);
        this.controlsPrefix = controlsPrefix; // '1' or '2'
        this.container = d3.select(container);
        this.controlsPrefix = controlsPrefix; // '1' or '2'
        this.currentPalette = palettes['monochrome']; // Default palette
        this.clusterColors = this.currentPalette.clusters;

        // Make instance available globally for palette updates
        if (!window.dimCompareInstances) window.dimCompareInstances = {};
        window.dimCompareInstances[controlsPrefix] = this;

        // Selection state
        this.selectionMode = false;
        this.selectedPoints = new Set();
        this.brush = null;
        this.brushGroup = null;

        // Get the container dimensions
        const bbox = this.container.node().getBoundingClientRect();
        this.width = Math.max(bbox.width, 800);  // Minimum width
        this.height = Math.max(bbox.height, 600); // Minimum height

        this.margin = { top: 10, right: 10, bottom: 30, left: 40 };  // Reduced margins

        // Initialize scales
        this.xScale = d3.scaleLinear()
            .range([this.margin.left, this.width - this.margin.right])
            .domain([-10, 10]);

        this.yScale = d3.scaleLinear()
            .range([this.height - this.margin.bottom, this.margin.top])
            .domain([-10, 10]);

        // Initialize axes
        this.xAxis = d3.axisBottom(this.xScale);
        this.yAxis = d3.axisLeft(this.yScale);

        this.initZoom();
        this.initSVG();
        this.initTooltip();
        this.initAxes();
        this.initBrush();
        this.addZoomControls();

        this.selectedGlyphs = new Set();
        this.data = null;

        // Add event listeners for this instance's controls
        const glyphsCheckbox = document.querySelector(`#showGlyphs${this.controlsPrefix}`);
        const hullsCheckbox = document.querySelector(`#showHulls${this.controlsPrefix}`);
        const pointsCheckbox = document.querySelector(`#showPoints${this.controlsPrefix}`);

        if (glyphsCheckbox) glyphsCheckbox.addEventListener('change', () => this.render());
        if (hullsCheckbox) hullsCheckbox.addEventListener('change', () => this.render());
        if (pointsCheckbox) pointsCheckbox.addEventListener('change', () => this.render());

        if (glyphsCheckbox) glyphsCheckbox.addEventListener('change', () => this.render());
        if (hullsCheckbox) hullsCheckbox.addEventListener('change', () => this.render());
        if (pointsCheckbox) pointsCheckbox.addEventListener('change', () => this.render());

        // Initialize metrics visualization in the correct container
        this.metricsContainer = d3.select(`#metricsViz${this.controlsPrefix}`);
        this.initMetricsViz();
    }

    setPalette(paletteName) {
        if (palettes[paletteName]) {
            this.currentPalette = palettes[paletteName];
            this.clusterColors = this.currentPalette.clusters;
            if (this.data) {
                this.render(); // Re-render clusters with new colors
            }
        }
    }

    initAxes() {
        // Add x-axis
        this.gx = this.svg.append('g')
            .attr('class', 'x axis')
            .attr('transform', `translate(0,${this.height - this.margin.bottom})`)
            .call(this.xAxis);

        // Add y-axis
        this.gy = this.svg.append('g')
            .attr('class', 'y axis')
            .attr('transform', `translate(${this.margin.left},0)`)
            .call(this.yAxis);
    }

    initZoom() {
        this.zoom = d3.zoom()
            .scaleExtent([0.5, 20])
            .on('zoom', (event) => {
                this.g.attr('transform', event.transform);
                this.gx.call(this.xAxis.scale(event.transform.rescaleX(this.xScale)));
                this.gy.call(this.yAxis.scale(event.transform.rescaleY(this.yScale)));

                // Call the new method to update scaled elements
                this.updateScaledElements(event.transform);
            });
    }
    initSVG() {
        // Clear any existing SVG
        this.container.selectAll('svg').remove();

        // Create new SVG with responsive sizing
        this.svg = this.container.append('svg')
            .style('width', '100%')
            .style('height', '100%')
            .attr('viewBox', `0 0 ${this.width} ${this.height}`)
            .attr('preserveAspectRatio', 'xMidYMid meet')
            .call(this.zoom);

        // Add clip path
        this.svg.append('defs').append('clipPath')
            .attr('id', `clip-${this.controlsPrefix}`)
            .append('rect')
            .attr('x', this.margin.left)
            .attr('y', this.margin.top)
            .attr('width', this.width - this.margin.left - this.margin.right)
            .attr('height', this.height - this.margin.top - this.margin.bottom);

        // Create main group element
        this.g = this.svg.append('g')
            .attr('clip-path', `url(#clip-${this.controlsPrefix})`);
    }

    initBrush() {
        const self = this;

        // Create brush behavior
        this.brush = d3.brush()
            .extent([[this.margin.left, this.margin.top],
            [this.width - this.margin.right, this.height - this.margin.bottom]])
            .on('start', function () {
                if (!self.selectionMode) return;
                self.selectedPoints.clear();
            })
            .on('brush', function (event) {
                if (!self.selectionMode || !event.selection) return;

                const [[x0, y0], [x1, y1]] = event.selection;
                const transform = d3.zoomTransform(self.svg.node());

                // Find points within brush rectangle
                // We need to account for the zoom transform
                // The points are rendered at transform.apply(scale(value))
                // The brush selection is in screen coordinates (relative to SVG)

                self.selectedPoints.clear();
                self.data.points.forEach((d, i) => {
                    // Calculate the actual screen position of the point
                    const screenX = transform.applyX(self.xScale(d.x));
                    const screenY = transform.applyY(self.yScale(d.y));

                    if (screenX >= x0 && screenX <= x1 && screenY >= y0 && screenY <= y1) {
                        self.selectedPoints.add(i);
                    }
                });

                // Update visual feedback
                self.updateSelectionFeedback();
            })
            .on('end', function (event) {
                if (!self.selectionMode) return;

                if (self.selectedPoints.size > 0) {
                    // Re-render to show custom glyph
                    self.render();

                    // Sync selection to other view
                    self.syncSelectionToOtherView();

                    // Auto-exit selection mode
                    self.toggleSelectionMode();

                    // Clear the brush overlay immediately
                    self.brushGroup.call(self.brush.move, null);
                } else {
                    // If no points selected, just clear the brush overlay
                    self.brushGroup.call(self.brush.move, null);
                }
            });

        // Create brush group (initially hidden)
        this.brushGroup = this.svg.append('g')
            .attr('class', 'brush')
            .style('display', 'none');
    }

    toggleSelectionMode() {
        this.selectionMode = !this.selectionMode;

        // Update button UI
        if (this.selectionBtn) {
            if (this.selectionMode) {
                this.selectionBtn
                    .style('background-color', '#e5e7eb')
                    .style('border-color', '#000')
                    .html('<span style="font-size: 14px;">⛝</span> Cancel');
            } else {
                this.selectionBtn
                    .style('background-color', null)
                    .style('border-color', null)
                    .html('<span style="font-size: 14px;">⛝</span> Select');
            }
        }

        if (this.selectionMode) {
            // Enable brush
            this.brushGroup.style('display', null).call(this.brush);

            // Disable zoom while selecting
            this.svg.on('.zoom', null);

            // Change cursor
            this.svg.style('cursor', 'crosshair');
        } else {
            // Disable brush
            this.brushGroup.style('display', 'none');
            this.brushGroup.call(this.brush.move, null);

            // Re-enable zoom
            this.svg.call(this.zoom);

            // Reset cursor
            this.svg.style('cursor', 'default');
        }
    }

    updateSelectionFeedback() {
        const transform = d3.zoomTransform(this.svg.node());

        this.g.selectAll('.point')
            .attr('stroke', (d, i) => this.selectedPoints.has(i) ? '#f59e0b' : 'none')
            .attr('stroke-width', (d, i) => this.selectedPoints.has(i) ? 2 / transform.k : 0)
            .attr('opacity', (d, i) => this.selectedPoints.has(i) ? 1 : 0.5);
    }

    clearSelection() {
        this.selectedPoints.clear();

        // Clear brush
        if (this.brushGroup) {
            this.brushGroup.call(this.brush.move, null);
        }

        // Re-render
        this.render();

        // Also clear selection in other view
        this.syncSelectionToOtherView();
    }

    syncSelectionToOtherView() {
        // Get the other view's instance
        const otherPrefix = this.controlsPrefix === '1' ? '2' : '1';
        const otherInstance = window.dimCompareInstances[otherPrefix];

        if (otherInstance && otherInstance.data) {
            // Copy selection to other view
            otherInstance.selectedPoints = new Set(this.selectedPoints);
            // Re-render the other view to show the custom glyph
            otherInstance.render();
        }
    }

    // Update the zoom handling to properly transform glyphs
    updateScaledElements(transform) {
        // Update points size based on zoom level
        this.g.selectAll('.point')
            .attr('r', 3 / Math.sqrt(transform.k))
            .attr('stroke-width', 1 / transform.k);

        // Reset any previously highlighted points to normal size
        this.g.selectAll('.point.highlighted')
            .classed('highlighted', false)
            .attr('r', 3 / Math.sqrt(transform.k));

        // Update glyphs size and visibility based on zoom level
        const glyphs = this.g.selectAll('.glyph');

        // Base dimensions
        const baseGlyphWidth = 100;
        const baseGlyphHeight = 130;

        // Store reference to scales for use in the each function
        const xScale = this.xScale;
        const yScale = this.yScale;

        glyphs.each(function (d) {
            const glyph = d3.select(this);

            // Calculate scaled dimensions - inverse to zoom level
            // As zoom increases, glyph size decreases
            const scaleFactor = 1 / Math.sqrt(transform.k);
            const glyphWidth = baseGlyphWidth * scaleFactor;
            const glyphHeight = baseGlyphHeight * scaleFactor;

            // Get the transformed position of the centroid
            const centroidX = xScale(d.x);
            const centroidY = yScale(d.y);

            // Center the glyph on the centroid
            glyph.attr('transform', `translate(${centroidX - (glyphWidth / 2)}, ${centroidY - (glyphHeight / 2)}) scale(${scaleFactor})`);

            // Adjust visibility based on zoom level
            if (transform.k < 0.7) {
                // When zoomed out too far, hide feature labels but keep bars and headers
                glyph.selectAll('.feature-label')
                    .style('visibility', 'hidden');
                glyph.selectAll('.glyph-text:not(.feature-label)')
                    .style('visibility', 'visible');
                glyph.selectAll('.bar')
                    .style('visibility', 'visible');
            } else if (transform.k > 5) {
                // When zoomed in very far, keep feature labels and bars but hide headers
                glyph.selectAll('.feature-label')
                    .style('visibility', 'visible');
                glyph.selectAll('.bar')
                    .style('visibility', 'visible');
                // Keep the n= text visible but hide other headers
                glyph.selectAll('.glyph-text:not(.feature-label)')
                    .style('visibility', 'visible');
            } else {
                // Normal zoom level - show everything
                glyph.selectAll('text, .bar')
                    .style('visibility', 'visible');
            }

            // Adjust background opacity based on zoom, but keep a minimum opacity
            glyph.select('rect')
                .attr('opacity', Math.max(0.3, Math.min(0.85, 1.5 / transform.k)));
        });

        // Update hull stroke width
        this.g.selectAll('.density-hull path')
            .attr('stroke-width', 0.5 / transform.k);
    }


    initTooltip() {
        // Remove any existing tooltip
        d3.select(`#tooltip-${this.controlsPrefix}`).remove();

        // Create new tooltip
        this.tooltip = d3.select('body').append('div')
            .attr('id', `tooltip-${this.controlsPrefix}`)
            .attr('class', 'tooltip')
            .style('opacity', 0)
            .style('position', 'absolute')
            .style('background-color', 'white')
            .style('border', '1px solid #ddd')
            .style('padding', '10px')
            .style('border-radius', '5px')
            .style('pointer-events', 'none')
            .style('box-shadow', '0 2px 4px rgba(0,0,0,0.1)')
            .style('font-size', '12px')
            .style('z-index', 1000)
            .style('color', '#333')  // Added text color
            .style('background', 'rgba(255, 255, 255, 0.95)')  // Slightly transparent background
            .style('min-width', '150px')  // Minimum width
            .style('backdrop-filter', 'blur(2px)')  // Blur effect behind tooltip
            .style('border', '1px solid rgba(0,0,0,0.1)')  // Subtle border
            .style('font-family', 'system-ui, -apple-system, sans-serif');  // Modern font

        // Add CSS to ensure tooltip text is visible
        this.tooltip.append('style').text(`
            #tooltip-${this.controlsPrefix} {
                color: #333;
            }
            #tooltip-${this.controlsPrefix} .font-bold {
                font-weight: 600;
                color: #000;
                margin-bottom: 4px;
            }
            #tooltip-${this.controlsPrefix} .font-medium {
                font-weight: 500;
                color: #666;
            }
        `);
    }

    updateData(data) {
        if (!data || !data.points || data.points.length === 0) {
            console.error('Invalid or empty data received');
            return;
        }

        this.data = data;

        // Update scales with new data
        const xExtent = d3.extent(data.points, d => d.x);
        const yExtent = d3.extent(data.points, d => d.y);

        // Add padding to the extents
        const xPadding = (xExtent[1] - xExtent[0]) * 0.05;
        const yPadding = (yExtent[1] - yExtent[0]) * 0.05;

        this.xScale.domain([xExtent[0] - xPadding, xExtent[1] + xPadding]);
        this.yScale.domain([yExtent[0] - yPadding, yExtent[1] + yPadding]);

        this.render();

        // Update metrics if they're included in the response
        if (data.metrics) {
            this.updateMetrics(data.metrics);
        }
    }

    render() {
        if (!this.data) return;

        // Save current zoom transform before clearing
        const currentTransform = d3.zoomTransform(this.svg.node());

        // Clear previous rendering
        this.g.selectAll('*').remove();

        // Add axes
        this.gx.call(this.xAxis);
        this.gy.call(this.yAxis);

        // Draw hulls first if enabled
        const showHulls = document.querySelector(`#showHulls${this.controlsPrefix}`).checked;
        if (showHulls) {
            this.renderHulls();
        }

        // Render scatter points if enabled
        const showPoints = document.querySelector(`#showPoints${this.controlsPrefix}`).checked;
        if (showPoints) {
            this.renderScatter();
        }

        // Render glyphs if enabled
        const showGlyphs = document.querySelector(`#showGlyphs${this.controlsPrefix}`).checked;
        if (showGlyphs) {
            this.renderGlyphs();
        }

        // Restore zoom transform after rendering
        if (currentTransform && (currentTransform.k !== 1 || currentTransform.x !== 0 || currentTransform.y !== 0)) {
            this.g.attr('transform', currentTransform);
            this.updateScaledElements(currentTransform);
        }
    }

    renderHulls() {
        // Group points by cluster
        const clusters = d3.group(this.data.points, d => d.cluster);

        clusters.forEach((points, cluster) => {
            // Create density data for the cluster
            const densityData = d3.contourDensity()
                .x(d => this.xScale(d.x))
                .y(d => this.yScale(d.y))
                .size([
                    this.width - this.margin.left - this.margin.right,
                    this.height - this.margin.top - this.margin.bottom
                ])
                .bandwidth(22)  // Adjust this value to control smoothing
                .thresholds(20)  // Number of density levels
                (points);

            // Create color scale for this cluster's density levels
            const colorScale = d3.scaleLinear()
                .domain([0, d3.max(densityData, d => d.value)])
                .range([
                    d3.color(this.clusterColors[cluster % this.clusterColors.length]).copy({ opacity: 0.0 }),  // Transparent
                    d3.color(this.clusterColors[cluster % this.clusterColors.length]).copy({ opacity: 0.4 })   // Semi-opaque
                ]);

            // Draw density contours
            this.g.append('g')
                .attr('class', 'density-hull')
                .selectAll('path')
                .data(densityData)
                .enter()
                .append('path')
                .attr('d', d3.geoPath())
                .attr('fill', d => colorScale(d.value))
                .attr('stroke', this.clusterColors[cluster % this.clusterColors.length])
                .attr('stroke-opacity', 0.3)
                .attr('stroke-width', 0.5);
        });
    }

    addZoomControls() {
        const controlsContainer = this.container
            .append('div')
            .attr('class', 'zoom-controls')
            .style('position', 'absolute')
            .style('bottom', '10px')
            .style('left', '50%')
            .style('transform', 'translateX(-50%)')
            .style('display', 'flex')
            .style('gap', '8px')
            .style('background-color', 'white')
            .style('padding', '8px')
            .style('border-radius', '6px')
            .style('box-shadow', '0 1px 3px rgba(0,0,0,0.1)');

        // Zoom In button
        controlsContainer.append('button')
            .attr('class', 'zoom-in px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-md border border-gray-300')
            .text('+')
            .on('click', () => {
                this.svg.transition()
                    .duration(300)
                    .call(this.zoom.scaleBy, 1.3);
            });

        // Zoom Out button
        controlsContainer.append('button')
            .attr('class', 'zoom-out px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-md border border-gray-300')
            .text('−')
            .on('click', () => {
                this.svg.transition()
                    .duration(300)
                    .call(this.zoom.scaleBy, 0.7);
            });

        // Reset button
        controlsContainer.append('button')
            .attr('class', 'zoom-reset px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-md border border-gray-300')
            .text('Reset')
            .on('click', () => {
                this.svg.transition()
                    .duration(300)
                    .call(this.zoom.transform, d3.zoomIdentity);

                // Also clear selection on reset
                this.clearSelection();
            });

        // Selection Toggle Button (New)
        this.selectionBtn = controlsContainer.append('button')
            .attr('class', 'selection-toggle px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-md border border-gray-300 flex items-center gap-1')
            .html('<span style="font-size: 14px;">⛝</span> Select')
            .on('click', () => {
                this.toggleSelectionMode();
            });
    }

    renderGlyphs() {
        if (!this.data || !this.data.points) return;

        const glyphWidth = 120;
        const glyphHeight = 150;  // Further increased for vertical labels
        const margin = { top: 22, right: 10, bottom: 48, left: 15 };  // Increased bottom margin
        const contentWidth = glyphWidth - margin.left - margin.right;
        const contentHeight = glyphHeight - margin.top - margin.bottom;

        const centroids = this.calculateCentroids();

        const glyphs = this.g.selectAll('.glyph')
            .data(centroids)
            .enter()
            .append('g')
            .attr('class', 'glyph')
            .attr('transform', d => {
                const x = this.xScale(d.x) - glyphWidth / 2;
                const y = this.yScale(d.y) - glyphHeight / 2;
                return `translate(${x},${y})`;
            });

        // Add sleek background (fully opaque for better visibility when zoomed)
        const backgrounds = glyphs.append('rect')
            .attr('class', 'glyph-bg')
            .attr('width', glyphWidth)
            .attr('height', glyphHeight)
            .attr('fill', 'rgba(255, 255, 255, 1.0)')
            .attr('rx', 8)
            .attr('stroke', d => this.clusterColors[d.cluster % this.clusterColors.length])
            .attr('stroke-opacity', 0.5)
            .attr('stroke-width', 2)
            .style('filter', 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))');

        // Add hover effect for glyph backgrounds
        // On hover, make fully opaque (override zoom-based opacity)
        glyphs.on('mouseenter', function () {
            d3.select(this).select('.glyph-bg')
                .transition()
                .duration(150)
                .attr('fill', 'rgba(255, 255, 255, 1.0)')
                .attr('opacity', 1.0);  // Override zoom opacity
        }).on('mouseleave', function () {
            // On leave, restore zoom-based opacity
            const transform = d3.zoomTransform(d3.select(this.closest('svg')).node());
            const zoomOpacity = Math.max(0.3, Math.min(0.85, 1.5 / transform.k));
            d3.select(this).select('.glyph-bg')
                .transition()
                .duration(150)
                .attr('fill', 'rgba(255, 255, 255, 0.95)')
                .attr('opacity', zoomOpacity);
        });

        // Add cluster header
        glyphs.append('text')
            .attr('x', 10)
            .attr('y', 12)
            .attr('font-size', '10px')
            .attr('font-weight', '600')
            .attr('fill', '#111827')
            .text(d => `Cluster ${d.cluster + 1} (n=${d.size})`);

        // Add subtitle explaining relative comparison
        glyphs.append('text')
            .attr('x', 10)
            .attr('y', 20)
            .attr('font-size', '7px')
            .attr('fill', '#6b7280')
            .text('vs. other clusters');

        // Store reference to clusterColors for use in the each function
        const clusterColors = this.clusterColors;

        // Add vertical diverging bars
        glyphs.each(function (d) {
            const g = d3.select(this);
            const features = Object.entries(d.features).slice(0, 4); // Show top 4 features
            const barWidth = 14;  // Narrower bars
            const barSpacing = 8;  // Reduced spacing
            const startX = margin.left + (contentWidth - (features.length * barWidth + (features.length - 1) * barSpacing)) / 2;
            const baselineY = margin.top + contentHeight / 2;
            const maxBarLength = (contentHeight / 2) - 8;

            // Baseline (0 line)
            g.append('line')
                .attr('x1', margin.left)
                .attr('x2', glyphWidth - margin.right)
                .attr('y1', baselineY)
                .attr('y2', baselineY)
                .attr('stroke', '#374151') // Darker gray (gray-700)
                .attr('stroke-width', 1.5); // Thinner line as requested

            // "avg" label on baseline with tooltip
            const avgLabel = g.append('text')
                .attr('x', margin.left - 3)
                .attr('y', baselineY)
                .attr('text-anchor', 'end')
                .attr('dominant-baseline', 'middle')
                .attr('font-size', '8px')
                .attr('font-weight', '700') // Bolder text
                .attr('fill', '#374151') // Darker text
                .style('cursor', 'help')
                .text('avg');

            avgLabel.append('title')
                .text('0 line = Global Average. Bars show % difference.');

            // Log scale label
            g.append('text')
                .attr('x', glyphWidth - margin.right)
                .attr('y', baselineY - 4)
                .attr('text-anchor', 'end')
                .attr('font-size', '6px')
                .attr('fill', '#9ca3af')
                .style('font-style', 'italic')
                .text('(log scale)');

            features.forEach(([feature, value], i) => {
                const x = startX + (i * (barWidth + barSpacing));
                const isPositive = value >= 0;

                // Logarithmic Scale Implementation
                // Use log10(|value| + 1) to compress range
                // Domain max set to ~2000% (log10(2001) ≈ 3.3)
                const logValue = Math.log10(Math.abs(value) + 1);
                const maxLogValue = Math.log10(2001); // Cap at 2000%

                // Calculate bar length based on log scale
                let barLength = Math.min((logValue / maxLogValue) * maxBarLength, maxBarLength);

                // Safeguard against negative lengths
                if (barLength < 0 || isNaN(barLength)) {
                    // console.warn('Invalid bar length:', barLength, 'Value:', value);
                    barLength = 0;
                }

                // Bar group
                const barGroup = g.append('g')
                    .attr('class', 'bar-group')
                    .style('cursor', 'pointer');

                // The Bar (vertical, sharp corners)
                barGroup.append('rect')
                    .attr('x', x)
                    .attr('y', isPositive ? baselineY - barLength : baselineY)
                    .attr('width', barWidth)
                    .attr('height', barLength)
                    .attr('fill', clusterColors[d.cluster % clusterColors.length])
                    .attr('opacity', 0.8);  // No rx attribute = sharp corners

                // Feature Label (vertical orientation)
                barGroup.append('text')
                    .attr('x', x + barWidth / 2)
                    .attr('y', glyphHeight - margin.bottom + 4)
                    .attr('text-anchor', 'start')
                    .attr('font-size', '8px')
                    .attr('fill', '#4b5563')
                    .style('writing-mode', 'vertical-rl')
                    .text(feature);  // Full feature name, no truncation

                // Value Tooltip (visible on hover)
                const tooltip = g.append('text')
                    .attr('x', x + barWidth / 2)
                    .attr('y', isPositive ? baselineY - barLength - 4 : baselineY + barLength + 10)
                    .attr('text-anchor', 'middle')
                    .attr('font-size', '9px')
                    .attr('font-weight', 'bold')
                    .attr('fill', '#111827')
                    .text(`${value > 0 ? '+' : ''}${value.toFixed(1)}%`)
                    .attr('opacity', 0);

                // Hover effects
                barGroup.on('mouseover', function () {
                    d3.select(this).select('rect').attr('opacity', 1);
                    tooltip.attr('opacity', 1);
                }).on('mouseout', function () {
                    d3.select(this).select('rect').attr('opacity', 0.8);
                    tooltip.attr('opacity', 0);
                });
            });
        });

        // Add click handlers
        glyphs.style('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                this.toggleDetailedGlyph(d);
            });

        // Render custom selection glyph if points are selected
        if (this.selectedPoints.size > 0) {
            this.renderCustomSelectionGlyph();
        }
    }

    renderCustomSelectionGlyph() {
        // Get selected points data
        const selectedData = Array.from(this.selectedPoints).map(i => this.data.points[i]);

        // Calculate centroid
        const centroidX = d3.mean(selectedData, d => d.x);
        const centroidY = d3.mean(selectedData, d => d.y);

        // Calculate feature differences
        const features = this.calculateCustomClusterFeatures(selectedData);

        const glyphWidth = 120;
        const glyphHeight = 150;
        const margin = { top: 22, right: 10, bottom: 48, left: 15 };
        const contentWidth = glyphWidth - margin.left - margin.right;
        const contentHeight = glyphHeight - margin.top - margin.bottom;

        const customGlyph = this.g.append('g')
            .attr('class', 'custom-glyph')
            .attr('transform', `translate(${this.xScale(centroidX) - glyphWidth / 2}, ${this.yScale(centroidY) - glyphHeight / 2})`);

        // Distinct background styling
        customGlyph.append('rect')
            .attr('width', glyphWidth)
            .attr('height', glyphHeight)
            .attr('fill', 'rgba(255, 255, 255, 0.95)')
            .attr('rx', 8)
            .attr('stroke', '#f59e0b')
            .attr('stroke-opacity', 0.8)
            .attr('stroke-width', 2.5)
            .attr('stroke-dasharray', '5,5')
            .style('filter', 'drop-shadow(0 2px 4px rgba(245, 158, 11, 0.3))');

        // Close button (X)
        const closeBtn = customGlyph.append('g')
            .attr('class', 'close-btn')
            .style('cursor', 'pointer')
            .on('click', (e) => {
                e.stopPropagation();
                this.clearSelection();
            });

        closeBtn.append('circle')
            .attr('cx', glyphWidth - 12)
            .attr('cy', 12)
            .attr('r', 8)
            .attr('fill', '#fff')
            .attr('stroke', '#f59e0b')
            .attr('stroke-width', 1);

        closeBtn.append('text')
            .attr('x', glyphWidth - 12)
            .attr('y', 12)
            .attr('text-anchor', 'middle')
            .attr('dominant-baseline', 'central')
            .attr('font-size', '10px')
            .attr('font-weight', 'bold')
            .attr('fill', '#f59e0b')
            .text('✕');

        // Header
        customGlyph.append('text')
            .attr('x', 10)
            .attr('y', 12)
            .attr('font-size', '10px')
            .attr('font-weight', '600')
            .attr('fill', '#f59e0b')
            .text(`Custom Selection (n=${selectedData.length})`);

        // Subtitle
        customGlyph.append('text')
            .attr('x', 10)
            .attr('y', 20)
            .attr('font-size', '7px')
            .attr('fill', '#92400e')
            .text('vs. other points');

        // Render bars (similar to regular glyphs)
        const featureEntries = Object.entries(features).slice(0, 4);
        const barWidth = 14;
        const barSpacing = 8;
        const startX = margin.left + (contentWidth - (featureEntries.length * barWidth + (featureEntries.length - 1) * barSpacing)) / 2;
        const baselineY = margin.top + contentHeight / 2;
        const maxBarLength = (contentHeight / 2) - 8;

        // Baseline
        customGlyph.append('line')
            .attr('x1', margin.left)
            .attr('x2', glyphWidth - margin.right)
            .attr('y1', baselineY)
            .attr('y2', baselineY)
            .attr('stroke', '#f59e0b')
            .attr('stroke-width', 1.5) // Thinner
            .attr('stroke-opacity', 0.8); // More opaque

        // "0" label
        customGlyph.append('text')
            .attr('x', margin.left - 3)
            .attr('y', baselineY)
            .attr('text-anchor', 'end')
            .attr('dominant-baseline', 'middle')
            .attr('font-size', '8px')
            .attr('font-weight', '700')
            .attr('fill', '#92400e')
            .style('cursor', 'help')
            .text('avg')
            .append('title')
            .text('0 line = Global Average. Bars show % difference.');

        // Log scale label
        customGlyph.append('text')
            .attr('x', glyphWidth - margin.right)
            .attr('y', baselineY - 4)
            .attr('text-anchor', 'end')
            .attr('font-size', '6px')
            .attr('fill', '#9ca3af')
            .style('font-style', 'italic')
            .text('(log scale)');

        featureEntries.forEach(([feature, value], i) => {
            const x = startX + (i * (barWidth + barSpacing));
            const isPositive = value >= 0;
            let barLength = Math.min(Math.abs(value) / 100 * maxBarLength, maxBarLength);

            if (barLength < 0 || isNaN(barLength)) barLength = 0;

            // Bar group for hover effects
            const barGroup = customGlyph.append('g')
                .attr('class', 'bar-group')
                .style('cursor', 'pointer');

            // Bar
            barGroup.append('rect')
                .attr('x', x)
                .attr('y', isPositive ? baselineY - barLength : baselineY)
                .attr('width', barWidth)
                .attr('height', barLength)
                .attr('fill', '#f59e0b')
                .attr('opacity', 0.8);

            // Feature label (vertical)
            barGroup.append('text')
                .attr('x', x + barWidth / 2)
                .attr('y', glyphHeight - margin.bottom + 4)
                .attr('text-anchor', 'start')
                .attr('font-size', '8px')
                .attr('fill', '#92400e')
                .style('writing-mode', 'vertical-rl')
                .text(feature);

            // Value Tooltip (visible on hover)
            const tooltip = customGlyph.append('text')
                .attr('x', x + barWidth / 2)
                .attr('y', isPositive ? baselineY - barLength - 4 : baselineY + barLength + 10)
                .attr('text-anchor', 'middle')
                .attr('font-size', '9px')
                .attr('font-weight', 'bold')
                .attr('fill', '#92400e')
                .text(`${value > 0 ? '+' : ''}${value.toFixed(1)}%`)
                .attr('opacity', 0);

            // Hover effects
            barGroup.on('mouseover', function () {
                d3.select(this).select('rect').attr('opacity', 1);
                tooltip.attr('opacity', 1);
            }).on('mouseout', function () {
                d3.select(this).select('rect').attr('opacity', 0.8);
                tooltip.attr('opacity', 0);
            });
        });
    }

    calculateCustomClusterFeatures(selectedData) {
        const features = Object.keys(selectedData[0].features);
        const otherPoints = this.data.points.filter((p, i) => !this.selectedPoints.has(i));

        const differences = {};
        features.forEach(feature => {
            const selectedMean = d3.mean(selectedData, d => d.features[feature]);
            const otherMean = d3.mean(otherPoints, d => d.features[feature]);

            if (otherMean !== 0) {
                differences[feature] = ((selectedMean - otherMean) / Math.abs(otherMean)) * 100;
            } else {
                differences[feature] = selectedMean === 0 ? 0 : 100;
            }
        });

        return differences;
    }

    toggleDetailedGlyph(glyphData) {
        console.log('Toggling glyph:', glyphData);

        const detailSection = document.getElementById('detailedGlyphsContainer');

        if (this.selectedGlyphs.has(glyphData.cluster)) {
            this.selectedGlyphs.delete(glyphData.cluster);
            if (this.selectedGlyphs.size === 0) {
                detailSection.classList.add('hidden');
            }
        } else if (this.selectedGlyphs.size < 2) {
            this.selectedGlyphs.add(glyphData.cluster);
            detailSection.classList.remove('hidden');
        }

        this.renderDetailedGlyphs();
    }

    renderDetailedGlyphs() {
        console.log('Rendering detailed glyphs. Selected:', Array.from(this.selectedGlyphs));

        const detailContent = document.getElementById('detailedGlyphsContent');
        detailContent.innerHTML = '';

        if (this.selectedGlyphs.size === 0) return;

        // Define constants for detailed glyphs
        const width = 240;
        const height = 240;
        const margin = 20;
        const maxBarLength = 40;
        const barWidth = 10;
        const arrowSize = 6;
        const centerY = height / 2;

        Array.from(this.selectedGlyphs).forEach(clusterId => {
            console.log('Processing cluster:', clusterId);

            // Get cluster data
            const cluster = this.data.points.filter(p => p.cluster === clusterId);
            const glyphData = {
                cluster: clusterId,
                features: this.calculateClusterFeatures(cluster),
                size: cluster.length
            };

            // Create container for this glyph
            const glyphDiv = document.createElement('div');
            glyphDiv.className = 'bg-gray-50 rounded-lg p-6 shadow-sm';
            glyphDiv.style.minWidth = '300px';

            // Add title
            const title = document.createElement('h4');
            title.className = 'text-sm font-semibold mb-3';
            title.textContent = `Cluster ${clusterId + 1}`;
            glyphDiv.appendChild(title);

            // Create SVG
            const svgNS = "http://www.w3.org/2000/svg";
            const svg = document.createElementNS(svgNS, "svg");
            svg.setAttribute('width', width.toString());
            svg.setAttribute('height', height.toString());

            // Create group for translations
            const g = document.createElementNS(svgNS, "g");
            g.setAttribute('transform', `translate(${margin},${margin})`);

            // Background rectangle
            const rect = document.createElementNS(svgNS, "rect");
            rect.setAttribute('width', (width - 2 * margin).toString());
            rect.setAttribute('height', (height - 2 * margin).toString());
            rect.setAttribute('fill', 'white');
            rect.setAttribute('stroke', this.clusterColors[glyphData.cluster % this.clusterColors.length]);
            rect.setAttribute('stroke-width', '2');
            rect.setAttribute('rx', '8');
            g.appendChild(rect);

            // Reference line
            const line = document.createElementNS(svgNS, "line");
            line.setAttribute('x1', '20');
            line.setAttribute('x2', width - 60);
            line.setAttribute('y1', centerY.toString());
            line.setAttribute('y2', centerY.toString());
            line.setAttribute('stroke', '#ccc');
            line.setAttribute('stroke-width', '1');
            g.appendChild(line);

            // Reference line label
            const refLabel = document.createElementNS(svgNS, "text");
            refLabel.setAttribute('x', '15');
            refLabel.setAttribute('y', centerY.toString());
            refLabel.setAttribute('text-anchor', 'end');
            refLabel.setAttribute('alignment-baseline', 'middle');
            refLabel.setAttribute('font-size', '10px');
            refLabel.setAttribute('fill', '#666');
            refLabel.textContent = 'avg';
            g.appendChild(refLabel);

            // Draw feature bars
            const featureNames = Object.keys(glyphData.features);
            const barSpacing = (width - 80) / (featureNames.length - 1);  // Adjusted spacing calculation

            featureNames.forEach((feature, i) => {
                const x = 40 + (i * barSpacing);  // Adjusted x position calculation
                const value = glyphData.features[feature];
                const rawBarLength = Math.abs(value) / 100 * maxBarLength;
                const exceedsLimit = rawBarLength > maxBarLength;
                const barLength = exceedsLimit ? maxBarLength : rawBarLength;
                const isPositive = value >= 0;

                // Bar
                const bar = document.createElementNS(svgNS, "rect");
                bar.setAttribute('x', x - barWidth / 2);
                bar.setAttribute('y', isPositive ? centerY - barLength : centerY);
                bar.setAttribute('width', barWidth);
                bar.setAttribute('height', barLength);
                bar.setAttribute('fill', this.clusterColors[glyphData.cluster % this.clusterColors.length]);
                bar.setAttribute('opacity', '0.8');
                g.appendChild(bar);

                // Add arrow cap if value exceeds limit
                if (exceedsLimit) {
                    const arrowY = isPositive ? centerY - barLength - arrowSize : centerY + barLength + arrowSize;
                    const arrowPoints = isPositive ?
                        `${x - arrowSize},${arrowY + arrowSize} ${x},${arrowY} ${x + arrowSize},${arrowY + arrowSize}` :
                        `${x - arrowSize},${arrowY - arrowSize} ${x},${arrowY} ${x + arrowSize},${arrowY - arrowSize}`;

                    const arrow = document.createElementNS(svgNS, "polygon");
                    arrow.setAttribute('points', arrowPoints);
                    arrow.setAttribute('fill', this.clusterColors[glyphData.cluster % this.clusterColors.length]);
                    arrow.setAttribute('opacity', '0.8');
                    g.appendChild(arrow);
                }

                // Feature label
                const featureLabel = document.createElementNS(svgNS, "text");
                featureLabel.setAttribute('x', x.toString());
                featureLabel.setAttribute('y', height - 60);
                featureLabel.setAttribute('text-anchor', 'middle');
                featureLabel.setAttribute('font-size', '12px');
                featureLabel.setAttribute('transform', `rotate(45, ${x}, ${height - 60})`);
                featureLabel.style.dominantBaseline = 'middle';
                featureLabel.textContent = feature;
                g.appendChild(featureLabel);

                // Value label
                const valueLabel = document.createElementNS(svgNS, "text");
                valueLabel.setAttribute('x', x.toString());
                valueLabel.setAttribute('y', (isPositive ? centerY - barLength - 10 : centerY + barLength + 20).toString());
                valueLabel.setAttribute('text-anchor', 'middle');
                valueLabel.setAttribute('font-size', '12px');
                valueLabel.setAttribute('font-weight', 'bold');
                valueLabel.textContent = `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
                g.appendChild(valueLabel);
            });

            svg.appendChild(g);
            glyphDiv.appendChild(svg);
            detailContent.appendChild(glyphDiv);
        });

        // Make sure the detailed glyphs container is visible
        document.getElementById('detailedGlyphsContainer').classList.remove('hidden');
    }

    calculateClusterFeatures(clusterPoints) {
        const features = Object.keys(clusterPoints[0].features);
        const otherPoints = this.data.points.filter(p =>
            !clusterPoints.includes(p));

        const differences = {};
        features.forEach(feature => {
            const clusterMean = d3.mean(clusterPoints, d => d.features[feature]);
            const otherMean = d3.mean(otherPoints, d => d.features[feature]);

            if (otherMean !== 0) {
                differences[feature] = ((clusterMean - otherMean) / Math.abs(otherMean)) * 100;
            } else {
                differences[feature] = clusterMean === 0 ? 0 : 100;
            }
        });

        return differences;
    }
    renderScatter() {
        if (!this.data || !this.data.points) return;

        const points = this.g.selectAll('.point')
            .data(this.data.points)
            .enter()
            .append('circle')
            .attr('class', 'point')
            .attr('cx', d => this.xScale(d.x))
            .attr('cy', d => this.yScale(d.y))
            .attr('r', 3)
            .attr('fill', d => this.clusterColors[d.cluster % this.clusterColors.length])
            .attr('data-index', (d, i) => i)  // Store index for cross-view highlighting
            .style('opacity', 0.7)
            .on('mouseover', (event, d) => {
                const pointIndex = d3.select(event.target).attr('data-index');

                // Get the current zoom transform
                const transform = d3.zoomTransform(this.svg.node());

                // Enlarge and highlight the point
                d3.select(event.target)
                    .classed('highlighted', true)
                    .attr('r', 6 / Math.sqrt(transform.k))
                    .attr('stroke', '#ff0000')
                    .attr('stroke-width', 2 / transform.k)
                    .raise();

                // Highlight in the other view
                this.highlightInOtherView(pointIndex, true);

                this.tooltip
                    .html(this.formatTooltipContent(d))
                    .style('opacity', 1)
                    .style('left', (event.pageX + 10) + 'px')
                    .style('top', (event.pageY - 10) + 'px');
            })
            .on('mouseout', (event, d) => {
                const pointIndex = d3.select(event.target).attr('data-index');

                // Get the current zoom transform
                const transform = d3.zoomTransform(this.svg.node());

                // Reset to normal size based on current zoom level
                d3.select(event.target)
                    .classed('highlighted', false)
                    .attr('r', 3 / Math.sqrt(transform.k))
                    .attr('stroke', 'none')
                    .attr('stroke-width', 0);

                // Remove highlight from other view
                this.highlightInOtherView(pointIndex, false);

                this.tooltip
                    .style('opacity', 0);
            });
    }

    formatTooltipContent(d) {
        let content = `<div class="font-bold mb-1">Cluster ${d.cluster}</div>`;

        // Add sample ID if available
        if (d.id !== undefined) {
            content += `<div class="text-sm text-gray-600 mb-2">Sample ID: ${d.id}</div>`;
        }

        // Add feature values if available
        if (d.features) {
            content += '<div class="space-y-1">';
            Object.entries(d.features).forEach(([feature, value]) => {
                content += `
                <div>
                    <span class="font-medium">${feature}:</span> 
                    <span>${typeof value === 'number' ? value.toFixed(2) : value}</span>
                </div>`;
            });
            content += '</div>';
        }

        return content;
    }

    highlightInOtherView(pointIndex, highlight) {
        // Get the other view instance
        const otherPrefix = this.controlsPrefix === '1' ? '2' : '1';
        const otherInstance = window.dimCompareInstances[otherPrefix];

        if (!otherInstance) return;

        // Find the point in the other view
        const otherPoint = otherInstance.g.select(`.point[data-index="${pointIndex}"]`);

        if (otherPoint.empty()) return;

        const transform = d3.zoomTransform(otherInstance.svg.node());

        if (highlight) {
            // Add pulsing red circle
            otherPoint
                .attr('r', 6 / Math.sqrt(transform.k))
                .attr('stroke', '#ff0000')
                .attr('stroke-width', 2 / transform.k)
                .classed('cross-highlighted', true);
        } else {
            // Remove highlight
            otherPoint
                .attr('r', 3 / Math.sqrt(transform.k))
                .attr('stroke', 'none')
                .attr('stroke-width', 0)
                .classed('cross-highlighted', false);
        }
    }

    renderDensity() {
        // Create density data
        const densityData = d3.contourDensity()
            .x(d => this.xScale(d.x))
            .y(d => this.yScale(d.y))
            .size([this.width - this.margin.left - this.margin.right,
            this.height - this.margin.top - this.margin.bottom])
            .bandwidth(30)
            (this.data.points);

        // Color scale for density
        const densityColor = d3.scaleSequential(d3.interpolateBlues)
            .domain([0, d3.max(densityData, d => d.value)]);

        // Render density contours
        this.g.append('g')
            .selectAll('path')
            .data(densityData)
            .enter().append('path')
            .attr('d', d3.geoPath())
            .attr('fill', d => densityColor(d.value))
            .attr('opacity', 0.15);
    }

    calculateCentroids() {
        if (!this.data || !this.data.points) return [];

        // Group points by cluster
        const clusters = d3.group(this.data.points, d => d.cluster);

        // Calculate centroids for each cluster
        const centroids = Array.from(clusters, ([cluster, points]) => {
            const x = d3.mean(points, d => d.x);
            const y = d3.mean(points, d => d.y);

            // Calculate features for the cluster
            const features = this.calculateClusterFeatures(points);

            return {
                cluster: parseInt(cluster),
                x: x,
                y: y,
                features: features,
                size: points.length
            };
        });

        return centroids;
    }

    initMetricsViz() {
        // Clear any existing content
        this.metricsContainer.selectAll('*').remove();

        // Get the container width from the parent container
        const containerWidth = this.metricsContainer.node().parentNode.getBoundingClientRect().width;
        const metricsHeight = 250;

        this.metricsSvg = this.metricsContainer.append('svg')
            .attr('width', containerWidth)
            .attr('height', metricsHeight)
            .style('display', 'block'); // Ensure SVG is block-level
    }

    updateMetrics(metrics) {
        if (!metrics) return;

        // Clear existing content
        this.metricsSvg.selectAll('*').remove();

        const margin = { top: 40, right: 60, bottom: 80, left: 70 };
        const containerWidth = this.metricsContainer.node().parentNode.getBoundingClientRect().width;
        const width = containerWidth - margin.left - margin.right;
        const height = 130;

        // Create scales
        const xScale = d3.scaleBand()
            .domain(['Silhouette', 'Calinski', 'Davies', 'S-Dbw'])
            .range([margin.left, width + margin.left])
            .padding(0.3);

        const yScale = d3.scaleLinear()
            .domain([0, 1])
            .range([height + margin.top, margin.top]);

        // Add y-axis label
        this.metricsSvg.append('text')
            .attr('transform', 'rotate(-90)')
            .attr('x', -(height + margin.top) / 2)
            .attr('y', margin.left / 3)
            .attr('text-anchor', 'middle')
            .style('font-size', '12px')
            .text('Score (Normalized)');

        // Add axes
        this.metricsSvg.append('g')
            .attr('class', 'x-axis')
            .attr('transform', `translate(0,${height + margin.top})`)
            .call(d3.axisBottom(xScale))
            .selectAll('text')
            .style('font-size', '12px')
            .attr('transform', 'rotate(-25)')
            .style('text-anchor', 'end');

        this.metricsSvg.append('g')
            .attr('class', 'y-axis')
            .attr('transform', `translate(${margin.left},0)`)
            .call(d3.axisLeft(yScale).ticks(5).tickFormat(d3.format('.2f')));

        // Prepare data with both raw and normalized values
        // Note: Backend normalizes all metrics to [0, 1] where higher = better
        // Same formulas are used in BarDar for consistency
        const metricData = [
            {
                name: 'Silhouette',
                raw: (metrics.silhouette || 0) * 2 - 1,  // Recover from [0,1] to [-1,1]
                value: metrics.silhouette || 0,  // Already normalized by backend
                description: 'Measures how similar points are to their own cluster compared to other clusters'
            },
            {
                name: 'Calinski',
                raw: (metrics.calinski_normalized || 0) * 10000,  // Recover approximate raw value
                value: metrics.calinski_normalized || 0,
                description: 'Ratio of between-cluster to within-cluster dispersion'
            },
            {
                name: 'Davies',
                raw: (1 - (metrics.davies_normalized || 0)) * 3,  // Recover approximate raw value (lower = better)
                value: metrics.davies_normalized || 0,  // Already inverted by backend: higher = better
                description: 'Average similarity ratio of each cluster to its most similar cluster (lower raw = better)'
            },
            {
                name: 'S-Dbw',
                raw: (1 - (metrics.sdbw_normalized || 0)) * 2,  // Recover approximate raw value (lower = better)
                value: metrics.sdbw_normalized || 0,  // Already inverted by backend: higher = better
                description: 'Measures both compactness and separation of clusters (lower raw = better)'
            }
        ];

        // Add bars
        const bars = this.metricsSvg.selectAll('.metric-bar')
            .data(metricData)
            .enter()
            .append('g')
            .attr('class', 'metric-bar');

        bars.append('rect')
            .attr('x', d => xScale(d.name))
            .attr('y', d => yScale(d.value))
            .attr('width', xScale.bandwidth())
            .attr('height', d => height + margin.top - yScale(d.value))
            .attr('fill', d => dimMetricColors[d.name]) // Reverted to static dimMetricColors
            .attr('opacity', 0.8);

        // Add value labels
        bars.append('text')
            .attr('x', d => xScale(d.name) + xScale.bandwidth() / 2)
            .attr('y', d => yScale(d.value) - 5)
            .attr('text-anchor', 'middle')
            .style('font-size', '11px')
            .style('font-weight', 'bold')
            .text(d => d.value.toFixed(3));

        // Add metric descriptions
        const descriptions = {
            'Silhouette': 'Cluster separation',
            'Calinski': 'Variance ratio',
            'Davies': 'Cluster similarity',
            'S-Dbw': 'Density & separation'
        };

        this.metricsSvg.selectAll('.metric-desc')
            .data(Object.entries(descriptions))
            .enter()
            .append('text')
            .attr('class', 'metric-desc')
            .attr('x', d => xScale(d[0]) + xScale.bandwidth() / 2)
            .attr('y', height + margin.top + 45)
            .attr('text-anchor', 'middle')
            .style('font-size', '10px')
            .style('fill', '#666')
            .text(d => d[1]);

        // Add note about metrics
        this.metricsSvg.append('text')
            .attr('x', width / 2 + margin.left)
            .attr('y', height + margin.top + 65)
            .attr('text-anchor', 'middle')
            .style('font-size', '10px')
            .style('fill', '#666')
            .text('Higher normalized values indicate better clustering quality');

        // Update tooltip to show both raw and normalized values
        bars.append('rect')
            .attr('x', d => xScale(d.name))
            .attr('y', d => yScale(d.value))
            .attr('width', xScale.bandwidth())
            .attr('height', d => height + margin.top - yScale(d.value))
            .attr('fill', d => this.currentPalette[d.name]) // Changed to use currentPalette
            .attr('opacity', 0.8)
            .on('mouseover', function (event, d) {
                const tooltip = d3.select('body').append('div')
                    .attr('class', 'metric-tooltip')
                    .style('position', 'absolute')
                    .style('background', 'white')
                    .style('padding', '8px')
                    .style('border-radius', '4px')
                    .style('box-shadow', '0 2px 4px rgba(0,0,0,0.1)')
                    .style('font-size', '12px')
                    .style('pointer-events', 'none')
                    .style('opacity', 0);

                tooltip.transition()
                    .duration(200)
                    .style('opacity', .9);

                tooltip.html(`
                    <strong>${d.name}</strong><br/>
                    Raw value: ${d.raw.toFixed(3)}<br/>
                    Normalized: ${d.value.toFixed(3)}<br/>
                    <small>${d.description}</small>
                `)
                    .style('left', (event.pageX + 10) + 'px')
                    .style('top', (event.pageY - 28) + 'px');
            })
            .on('mouseout', function (event, d) {
                // Remove all tooltips when mouse leaves the bar
                d3.selectAll('.metric-tooltip').remove();
            });
    }

    enhanceZoom() {
        // Update the zoom behavior to handle glyphs better
        this.zoom = d3.zoom()
            .scaleExtent([0.5, 20])
            .on('zoom', (event) => {
                // Apply transform to main group
                this.g.attr('transform', event.transform);

                // Update axes
                this.gx.call(this.xAxis.scale(event.transform.rescaleX(this.xScale)));
                this.gy.call(this.yAxis.scale(event.transform.rescaleY(this.yScale)));

                // Update scaled elements (points, glyphs, etc.)
                this.updateScaledElements(event.transform);
            });

        // Apply the updated zoom behavior
        this.svg.call(this.zoom);
    }
}
