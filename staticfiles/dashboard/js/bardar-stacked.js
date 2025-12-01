console.log('Loading bardar-stacked.js file...');

// Color scheme for metrics - colorful and easy to read
const stackedMetricColors = {
    'silhouette': '#2563eb',  // Blue
    'calinski': '#16a34a',    // Green
    'davies': '#f59e0b',      // Amber/Orange
    'sdbw': '#8b5cf6'         // Purple
};

// BarDarStacked visualization class
console.log('Defining BarDarStacked class...');
class BarDarStacked {
    constructor(container, data) {
        this.container = d3.select(container);
        const bbox = this.container.node().getBoundingClientRect();
        this.width = Math.max(500, bbox.width);
        this.height = Math.max(600, bbox.height);

        this.margin = {
            top: 20,
            right: 120,
            bottom: 20,
            left: 60
        };

        this.chartWidth = this.width - this.margin.left - this.margin.right;
        this.chartHeight = this.height - this.margin.top - this.margin.bottom;

        this.colors = {
            'pca': '#4e79a7',
            'tsne': '#f28e2c',
            'umap': '#59a14f'
        };

        // Initialize with data if provided
        if (data) {
            this.data = data;
            this.methodOrder = data.methods || ['pca', 'tsne', 'umap', 'mds'];
        } else {
            this.methodOrder = ['pca', 'tsne', 'umap', 'mds'];
        }
        
        // Track visible methods for checkbox functionality
        this.visibleMethods = new Set(this.methodOrder);

        // Initialize drag behavior
        this.drag = d3.drag()
            .on('start', this.dragStarted.bind(this))
            .on('drag', this.dragged.bind(this))
            .on('end', this.dragEnded.bind(this));

        this.initSVG();

        // Draw charts if data is available
        if (data) {
            this.drawRadarChart();
            this.drawStackedBarChart();
        }
    }

    // Use the SAME normalization formulas as the backend for consistency
    // These match exactly what compute_bardar() in views.py uses
    normalizeMetric(value, metricName) {
        if (value === undefined || value === null) return 0;

        switch (metricName) {
            case 'silhouette':
                // Map [-1, 1] to [0, 1]
                return (value + 1) / 2;
            case 'calinski':
                // Divide by 10000, cap at 1.0 (same as backend)
                return Math.min(value / 10000.0, 1.0);
            case 'davies':
                // Invert and cap at 3.0 (same as backend)
                return 1 - Math.min(value / 3.0, 1.0);
            case 'sdbw':
                // Invert and cap at 2.0 (same as backend)
                return 1 - Math.min(value / 2.0, 1.0);
            default:
                return value;
        }
    }

    initSVG() {
        this.container.selectAll('*').remove();

        // Create main container with two-column layout and generous padding
        const mainContainer = this.container.append('div')
            .style('width', '100%')
            .style('height', '100%')
            .style('min-height', '500px')
            .style('display', 'flex')
            .style('gap', '40px')
            .style('padding', '10px 20px');

        // Left column: Radar chart (50% width)
        const radarContainer = mainContainer.append('div')
            .style('width', '50%')
            .style('min-width', '400px')
            .style('height', '100%')
            .style('display', 'flex')
            .style('flex-direction', 'column');

        radarContainer.append('h3')
            .style('margin', '0 0 15px 0')
            .style('text-align', 'center')
            .style('font-size', '16px')
            .style('font-weight', 'bold')
            .style('color', '#374151')
            .text('Method Comparison (Radar)');

        // Create radar chart SVG - center it properly
        this.radarSvg = radarContainer.append('svg')
            .attr('width', '100%')
            .attr('height', 'calc(100% - 30px)')
            .style('background-color', 'white')
            .append('g')
            .attr('transform', `translate(240, 200)`);  // Fixed centering for larger radar

        // Right column: Stacked bar chart (50% width)
        const barContainer = mainContainer.append('div')
            .style('width', '50%')
            .style('min-width', '400px')
            .style('height', '100%')
            .style('display', 'flex')
            .style('flex-direction', 'column')
            .style('padding-right', '20px');

        barContainer.append('h3')
            .style('margin', '0 0 15px 0')
            .style('text-align', 'center')
            .style('font-size', '16px')
            .style('font-weight', 'bold')
            .style('color', '#374151')
            .text('Metric Breakdown');

        // Measure bar column for robust sizing
        const barBox = barContainer.node().getBoundingClientRect();
        this.barColumnWidth = Math.max(350, barBox.width);
        this.barColumnHeight = Math.max(350, barBox.height);

        // Create stacked bar chart SVG with extra width for sum column
        this.barSvg = barContainer.append('svg')
            .attr('width', '100%')
            .attr('height', 'calc(100% - 30px)')
            .style('background-color', 'white')
            .style('overflow', 'visible')
            .append('g')
            .attr('transform', `translate(${this.margin.left + 10},${this.margin.top + 20})`);
    }

    updateData(data) {
        if (!data || !data.metrics || !data.methods) {
            console.error('Invalid data format:', data);
            return;
        }
        this.data = data;
        
        // Reset visibility to include all new methods
        const methods = this.data.methods || ['pca', 'tsne', 'umap', 'mds'];
        this.visibleMethods = new Set(methods);
        this.methodOrder = methods;
        
        this.drawRadarChart();
        this.drawStackedBarChart();
    }

    drawRadarChart() {
        // Get the methods and metrics from the data
        const methods = this.methodOrder || this.data.methods || ['pca', 'tsne', 'umap', 'mds'];
        const metricNames = this.data.metric_names || ['silhouette', 'calinski', 'davies', 'sdbw'];

        // Define method colors
        const methodColors = {
            'pca': '#4e79a7',
            'tsne': '#f28e2c',
            'umap': '#59a14f',
            'mds': '#e15759'
        };

        // Define method names for display
        const methodDisplayNames = {
            'pca': 'PCA',
            'tsne': 't-SNE',
            'umap': 'UMAP',
            'mds': 'MDS'
        };

        const angleSlice = (Math.PI * 2) / metricNames.length;
        // Larger radar chart for better visibility
        const maxRadius = 120;  // Fixed size for consistent display

        const rScale = d3.scaleLinear()
            .domain([0, 1])
            .range([0, maxRadius]);

        // Clear existing content
        this.radarSvg.selectAll('*').remove();

        // Draw circular grid and scale
        const gridLevels = 5;
        for (let level = 1; level <= gridLevels; level++) {
            const radius = (maxRadius * level) / gridLevels;
            const scale = (level / gridLevels).toFixed(1);

            // Draw grid circle
            this.radarSvg.append('circle')
                .attr('cx', 0)
                .attr('cy', 0)
                .attr('r', radius)
                .attr('fill', 'none')
                .attr('stroke', '#e5e7eb')
                .attr('stroke-width', 1)
                .attr('stroke-dasharray', '2,2');

            // Add scale label
            this.radarSvg.append('text')
                .attr('x', 2)
                .attr('y', -radius)
                .attr('fill', '#6b7280')
                .style('font-size', '10px')
                .text(scale);
        }

        // Draw axes with improved label positioning
        metricNames.forEach((metric, i) => {
            const angle = angleSlice * i - Math.PI / 2;

            // Draw axis line
            this.radarSvg.append('line')
                .attr('x1', 0)
                .attr('y1', 0)
                .attr('x2', Math.cos(angle) * maxRadius)
                .attr('y2', Math.sin(angle) * maxRadius)
                .attr('stroke', '#e5e7eb')
                .attr('stroke-width', 1);

            // Format the metric name
            const formattedName = this.formatMetricName(metric);

            // Calculate label position with balanced distance
            const labelDistance = maxRadius * 1.4;
            const labelX = Math.cos(angle) * labelDistance;
            const labelY = Math.sin(angle) * labelDistance;

            // Determine text anchor based on position
            let textAnchor = 'middle';
            if (labelX < -maxRadius * 0.1) textAnchor = 'end';
            else if (labelX > maxRadius * 0.1) textAnchor = 'start';

            // Add a background rectangle for better visibility
            const textNode = this.radarSvg.append('text')
                .attr('x', labelX)
                .attr('y', labelY)
                .attr('text-anchor', textAnchor)
                .attr('dominant-baseline', 'middle')
                .attr('fill', '#374151')
                .style('font-size', '12px')
                .style('font-weight', 'bold')
                .text(formattedName);

            // Add a white background to make text more readable
            const bbox = textNode.node().getBBox();
            this.radarSvg.insert('rect', 'text')
                .attr('x', bbox.x - 2)
                .attr('y', bbox.y - 2)
                .attr('width', bbox.width + 4)
                .attr('height', bbox.height + 4)
                .attr('fill', 'white')
                .attr('fill-opacity', 0.7)
                .attr('rx', 2);

            // Bring text to front
            textNode.raise();
        });

        // Draw radar areas in reverse order (last method on top)
        [...methods].reverse().forEach((method, index) => {
            // Skip if method is hidden
            if (!this.visibleMethods.has(method)) return;
            
            const methodData = this.data.metrics[method];
            if (!methodData) return;

            const points = metricNames.map((metric, i) => {
                const angle = angleSlice * i - Math.PI / 2;
                // Use backend's normalized_metrics for consistency with standard view
                let normalizedValue;
                if (methodData.normalized_metrics && methodData.normalized_metrics[metric] !== undefined) {
                    normalizedValue = methodData.normalized_metrics[metric];
                } else if (methodData.raw_metrics) {
                    // Fallback to local normalization if normalized_metrics not available
                    const rawValue = methodData.raw_metrics[metric];
                    normalizedValue = this.normalizeMetric(rawValue, metric);
                } else {
                    normalizedValue = 0;
                }
                // Clamp to valid range
                normalizedValue = Math.max(0, Math.min(1, normalizedValue));
                return {
                    x: Math.cos(angle) * rScale(normalizedValue),
                    y: Math.sin(angle) * rScale(normalizedValue)
                };
            });

            const lineGenerator = d3.line()
                .x(d => d.x)
                .y(d => d.y)
                .curve(d3.curveLinearClosed);

            this.radarSvg.append('path')
                .datum(points)
                .attr('d', lineGenerator)
                .attr('stroke', methodColors[method])
                .attr('fill', methodColors[method])
                .attr('fill-opacity', 0.2 + (index * 0.1)) // Increase opacity for methods on top
                .attr('stroke-width', 2);
        });

        // Add a legend below the radar chart (horizontal layout) - with more spacing
        const legendY = maxRadius + 70;  // More space below radar
        const legendWidth = methods.length * 70;
        const legendStartX = -legendWidth / 2;

        methods.forEach((method, i) => {
            const legendGroup = this.radarSvg.append('g')
                .attr('transform', `translate(${legendStartX + i * 70}, ${legendY})`);

            legendGroup.append('rect')
                .attr('width', 14)
                .attr('height', 14)
                .attr('fill', methodColors[method])
                .attr('rx', 2);

            legendGroup.append('text')
                .attr('x', 18)
                .attr('y', 11)
                .attr('fill', '#374151')
                .style('font-size', '12px')
                .style('font-weight', 'bold')
                .text(methodDisplayNames[method]);
        });
    }

    formatMetricName(name) {
        // Shorter names for better fit in radar chart
        const specialNames = {
            'silhouette': 'Silhouette',
            'calinski': 'Calinski',
            'davies': 'Davies',
            'sdbw': 'S-Dbw'
        };
        return specialNames[name] || name.charAt(0).toUpperCase() + name.slice(1);
    }

    drawStackedBarChart() {
        // Clear existing content
        this.barSvg.selectAll('*').remove();

        if (!this.data || !this.data.metrics) {
            console.error('No data available for bar chart');
            return;
        }

        // Get methods from data
        const methods = this.methodOrder || this.data.methods || ['pca', 'tsne', 'umap'];
        const metricNames = this.data.metric_names || ['silhouette', 'calinski', 'davies', 'sdbw'];

        // Define method colors (including MDS)
        const methodColors = {
            'pca': '#4e79a7',
            'tsne': '#f28e2c',
            'umap': '#59a14f',
            'mds': '#e15759'
        };

        // Define method names for display
        const methodDisplayNames = {
            'pca': 'PCA',
            'tsne': 't-SNE',
            'umap': 'UMAP',
            'mds': 'MDS'
        };

        const barHeight = 42;
        const barSpacing = 12;
        // Wider bars for better visibility of small metric segments
        const availableWidth = 260;

        // Prepare data for stacked bars - use backend's normalized_metrics for consistency
        const stackedData = methods.map(method => {
            const methodData = this.data.metrics[method];
            const metrics = {};
            let sum = 0;

            metricNames.forEach(metric => {
                let normalizedValue = 0;
                if (methodData && methodData.normalized_metrics && methodData.normalized_metrics[metric] !== undefined) {
                    // Use backend's pre-calculated normalized metrics
                    normalizedValue = methodData.normalized_metrics[metric];
                } else if (methodData && methodData.raw_metrics) {
                    // Fallback to local normalization
                    const rawValue = methodData.raw_metrics[metric];
                    normalizedValue = this.normalizeMetric(rawValue, metric);
                }
                metrics[metric] = normalizedValue;
                sum += normalizedValue;
            });

            return {
                method: method,
                displayName: methodDisplayNames[method],
                metrics: metrics,
                sum: sum
            };
        });

        // Create scales - domain is 0-4 since we're stacking 4 metrics (each 0-1)
        const maxPossibleSum = 4.0;  // 4 metrics × 1.0 max each
        const xScale = d3.scaleLinear()
            .domain([0, maxPossibleSum])
            .range([0, availableWidth]);

        // Method colors for stacked view (use different variable name to avoid conflict)
        const barMethodColors = {
            'pca': '#4e79a7',
            'tsne': '#f28e2c',
            'umap': '#59a14f',
            'mds': '#e15759'
        };

        // Draw stacked bars
        stackedData.forEach((methodData, i) => {
            const barGroup = this.barSvg.append('g')
                .attr('class', 'stacked-bar-group')
                .attr('transform', `translate(90,${i * (barHeight + barSpacing)})`)
                .datum(methodData.method)
                .style('cursor', 'grab')
                .call(this.drag);

            // Add Checkbox (same as standard view)
            const isVisible = this.visibleMethods.has(methodData.method);
            const checkboxGroup = barGroup.append('g')
                .attr('class', 'checkbox')
                .attr('transform', 'translate(-85, 0)')
                .style('cursor', 'pointer')
                .on('click', (event) => {
                    if (this.visibleMethods.has(methodData.method)) {
                        this.visibleMethods.delete(methodData.method);
                    } else {
                        this.visibleMethods.add(methodData.method);
                    }
                    this.drawRadarChart();
                    this.drawStackedBarChart();
                    event.stopPropagation();
                });

            checkboxGroup.append('rect')
                .attr('width', 18)
                .attr('height', 18)
                .attr('y', (barHeight - 18) / 2)
                .attr('rx', 4)
                .attr('fill', isVisible ? barMethodColors[methodData.method] : 'white')
                .attr('stroke', isVisible ? barMethodColors[methodData.method] : '#d1d5db')
                .attr('stroke-width', 2);

            if (isVisible) {
                checkboxGroup.append('path')
                    .attr('d', 'M4 9 L7 12 L14 5')
                    .attr('transform', `translate(0, ${(barHeight - 18) / 2})`)
                    .attr('fill', 'none')
                    .attr('stroke', 'white')
                    .attr('stroke-width', 2)
                    .attr('stroke-linecap', 'round')
                    .attr('stroke-linejoin', 'round');
            }

            // Add method name label outside the bar (between checkbox and bar)
            barGroup.append('text')
                .attr('x', -60)
                .attr('y', barHeight / 2)
                .attr('dominant-baseline', 'middle')
                .attr('text-anchor', 'start')
                .attr('fill', barMethodColors[methodData.method])
                .style('font-weight', 'bold')
                .style('font-size', '12px')
                .text(methodData.displayName);

            // Draw stacked segments
            let currentX = 0;
            metricNames.forEach(metric => {
                const value = methodData.metrics[metric];
                const segmentWidth = xScale(value);

                barGroup.append('rect')
                    .attr('x', currentX)
                    .attr('y', 2)
                    .attr('width', segmentWidth)
                    .attr('height', barHeight - 4)
                    .attr('fill', stackedMetricColors[metric])
                    .on('mouseover', function (event) {
                        // Show tooltip with metric details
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
                            <strong>${metric.charAt(0).toUpperCase() + metric.slice(1)}</strong><br/>
                            Method: ${methodData.displayName}<br/>
                            Normalized: ${value.toFixed(3)}
                        `)
                            .style('left', (event.pageX + 10) + 'px')
                            .style('top', (event.pageY - 28) + 'px');
                    })
                    .on('mouseout', function () {
                        d3.selectAll('.metric-tooltip').remove();
                    });

                currentX += segmentWidth;
            });

            // Method name is now shown via the checkbox label, no need for duplicate inside bar
            
            // Add sum label clearly outside the bar (with generous spacing)
            barGroup.append('text')
                .attr('x', availableWidth + 15)
                .attr('y', barHeight / 2)
                .attr('dominant-baseline', 'middle')
                .attr('text-anchor', 'start')
                .attr('fill', '#374151')
                .style('font-weight', 'bold')
                .style('font-size', '13px')
                .text(methodData.sum.toFixed(2));
        });

        // Add title for sum column (aligned with sum values)
        this.barSvg.append('text')
            .attr('x', availableWidth + 35)
            .attr('y', -15)
            .attr('text-anchor', 'middle')
            .attr('fill', '#374151')
            .style('font-size', '12px')
            .style('font-weight', 'bold')
            .text('Sum');

        // Add legend for metrics below the bars
        const legendY = stackedData.length * (barHeight + barSpacing) + 25;
        const legendGroup = this.barSvg.append('g')
            .attr('transform', `translate(0, ${legendY})`);

        const metricDisplayNames = {
            'silhouette': 'Silhouette',
            'calinski': 'Calinski',
            'davies': 'Davies',
            'sdbw': 'Sdbw'
        };

        metricNames.forEach((metric, i) => {
            const legendItem = legendGroup.append('g')
                .attr('transform', `translate(${i * 75}, 0)`);

            legendItem.append('rect')
                .attr('width', 14)
                .attr('height', 14)
                .attr('fill', stackedMetricColors[metric])
                .attr('rx', 2);

            legendItem.append('text')
                .attr('x', 18)
                .attr('y', 11)
                .attr('fill', '#374151')
                .style('font-size', '11px')
                .style('font-weight', 'bold')
                .text(metricDisplayNames[metric]);
        });
    }

    dragStarted(event, d) {
        const group = d3.select(event.sourceEvent.target.closest('.stacked-bar-group'));
        group.raise().style('cursor', 'grabbing');
        
        // Store the initial Y position from transform
        const transform = group.attr('transform');
        const match = transform.match(/translate\((\d+),\s*(-?\d+\.?\d*)\)/);
        this.dragStartY = match ? parseFloat(match[2]) : 0;
        this.dragOffsetY = event.y - this.dragStartY;
    }

    dragged(event) {
        const draggedGroup = d3.select(event.sourceEvent.target.closest('.stacked-bar-group'));
        // Calculate new Y position relative to drag start
        const newY = event.y - this.dragOffsetY;
        draggedGroup.attr('transform', `translate(30,${newY})`);
    }

    dragEnded(event) {
        const barHeight = 42;
        const barSpacing = 12;

        // Get all bar groups and their current positions
        const positions = [];
        this.barSvg.selectAll('.stacked-bar-group').each(function () {
            const transform = d3.select(this).attr('transform');
            const match = transform.match(/translate\((\d+),\s*(-?\d+\.?\d*)\)/);
            const y = match ? parseFloat(match[2]) : 0;
            positions.push({
                element: this,
                y: y,
                method: d3.select(this).datum()
            });
        });

        // Sort by vertical position
        positions.sort((a, b) => a.y - b.y);

        // Update method order
        this.methodOrder = positions.map(p => p.method);

        // Animate bars back to ordered positions
        positions.forEach((pos, i) => {
            d3.select(pos.element)
                .transition()
                .duration(300)
                .attr('transform', `translate(30,${i * (barHeight + barSpacing)})`)
                .style('cursor', 'grab');
        });

        // Redraw radar chart with new order
        this.drawRadarChart();
    }
}

// Make BarDarStacked available globally
console.log('Making BarDarStacked available globally...');
if (typeof window !== 'undefined') {
    window.BarDarStacked = BarDarStacked;
    console.log('BarDarStacked assigned to window. Type:', typeof window.BarDarStacked);
} else {
    console.error('Window is not available!');
}

