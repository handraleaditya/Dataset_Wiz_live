console.log('Loading bardar-stacked.js file...');

// Color scheme for metrics
const metricColors = {
    'silhouette': '#ff6b6b',  // Red
    'calinski': '#4ecdc4',    // Teal
    'davies': '#ffd93d',      // Yellow
    'sdbw': '#95a5a6'         // Gray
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
            this.methodOrder = data.methods || ['pca', 'tsne', 'umap'];
        } else {
            this.methodOrder = ['pca', 'tsne', 'umap'];
        }
        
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

    normalizeMetric(value, metricName) {
        if (value === undefined || value === null) return 0;

        switch(metricName) {
            case 'silhouette':
                // Silhouette ranges from -1 to 1, normalize to 0-1
                return (value + 1) / 2;
            case 'calinski':
                // Match the exact normalization from dimcompare.js
                return Math.min(Math.log(value + 1) / Math.log(1000), 1);
            case 'davies':
                // Davies-Bouldin: lower is better, invert and cap
                return Math.max(0, 1 - (value / 2));
            case 'sdbw':
                // S-Dbw: lower is better, invert and cap
                return Math.max(0, 1 - (value / 2));
            default:
                return value;
        }
    }

    initSVG() {
        this.container.selectAll('*').remove();

        // Create main container with two-column layout
        const mainContainer = this.container.append('div')
            .style('width', '100%')
            .style('height', '100%')
            .style('display', 'flex')
            .style('gap', '20px');

        // Left column: Radar chart
        const radarContainer = mainContainer.append('div')
            .style('width', '55%')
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

        // Measure radar column to center neatly
        const radarBox = radarContainer.node().getBoundingClientRect();
        this.radarWidth = Math.max(300, radarBox.width);
        this.radarHeight = Math.max(300, radarBox.height);

        // Create radar chart SVG with more space for labels and proper padding
        this.radarSvg = radarContainer.append('svg')
            .attr('width', '100%')
            .attr('height', 'calc(100% - 30px)')
            .style('background-color', 'white')
            .append('g')
            .attr('transform', `translate(${this.radarWidth / 2},${this.radarHeight * 0.36})`);

        // Right column: Stacked bar chart
        const barContainer = mainContainer.append('div')
            .style('width', '45%')
            .style('height', '100%')
            .style('display', 'flex')
            .style('flex-direction', 'column');

        barContainer.append('h3')
            .style('margin', '0 0 15px 0')
            .style('text-align', 'center')
            .style('font-size', '16px')
            .style('font-weight', 'bold')
            .style('color', '#374151')
            .text('Metric Breakdown');

        // Measure bar column for robust sizing
        const barBox = barContainer.node().getBoundingClientRect();
        this.barColumnWidth = Math.max(300, barBox.width);
        this.barColumnHeight = Math.max(300, barBox.height);

        // Create stacked bar chart SVG with matching height
        this.barSvg = barContainer.append('svg')
            .attr('width', '100%')
            .attr('height', 'calc(100% - 30px)')
            .style('background-color', 'white')
            .append('g')
            .attr('transform', `translate(${this.margin.left},${this.margin.top + 10})`);
    }

    updateData(data) {
        if (!data || !data.metrics || !data.methods) {
            console.error('Invalid data format:', data);
            return;
        }
        this.data = data;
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
        const maxRadius = Math.min(this.width * 0.12, this.height * 0.25);
        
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
            const angle = angleSlice * i - Math.PI/2;
            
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
            const methodData = this.data.metrics[method];
            if (!methodData || !methodData.normalized_metrics) return;
            
            const points = metricNames.map((metric, i) => {
                const angle = angleSlice * i - Math.PI/2;
                // Use backend's min-max normalized values (0=worst, 1=best across techniques)
                const normalizedValue = methodData.normalized_metrics[metric] ?? 0;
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
        
        // Add a legend below the radar chart with proper spacing
        const legendY = maxRadius + 60; // Increased spacing
        const legendStartX = -(methods.length * 70) / 2; // Center the legend with more space
        
        methods.forEach((method, i) => {
            const legendGroup = this.radarSvg.append('g')
                .attr('transform', `translate(${legendStartX + i * 80}, ${legendY})`);
            
            legendGroup.append('rect')
                .attr('width', 15)
                .attr('height', 15)
                .attr('fill', methodColors[method])
                .attr('rx', 2);
            
            legendGroup.append('text')
                .attr('x', 20)
                .attr('y', 12)
                .attr('fill', '#374151')
                .style('font-size', '12px')
                .style('font-weight', 'bold')
                .text(methodDisplayNames[method]);
        });
    }

    formatMetricName(name) {
        const specialNames = {
            'silhouette': 'Silhouette',
            'calinski': 'Calinski Harabasz',
            'davies': 'Davies Bouldin',
            'sdbw': 'S-Dbw Index'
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
        
        // Define method colors
        const methodColors = {
            'pca': '#4e79a7',
            'tsne': '#f28e2c',
            'umap': '#59a14f'
        };
        
        // Define method names for display
        const methodDisplayNames = {
            'pca': 'PCA',
            'tsne': 't-SNE',
            'umap': 'UMAP'
        };
        
        const barHeight = 34;
        const barSpacing = 16;
        const columnWidth = this.barColumnWidth || (this.chartWidth * 0.45);
        // Allocate generous width to bars while reserving space on the right for the Sum column
        const availableWidth = Math.max(280, Math.min(460, columnWidth - 140));
        
        // Prepare data for stacked bars (use backend normalized metrics if available)
        const stackedData = methods.map(method => {
            const methodData = this.data.metrics[method];
            const metrics = {};
            let sum = 0;
            
            metricNames.forEach(metric => {
                if (methodData && methodData.normalized_metrics) {
                    const normalizedValue = methodData.normalized_metrics[metric];
                    metrics[metric] = normalizedValue ?? 0;
                    sum += normalizedValue ?? 0;
                } else {
                    metrics[metric] = 0;
                }
            });
            
            return {
                method: method,
                displayName: methodDisplayNames[method],
                metrics: metrics,
                sum: sum
            };
        });
        
        // Create scales
        const xScale = d3.scaleLinear()
            .domain([0, 1]) // Normalized metrics are 0-1
            .range([0, availableWidth]);
        
        // Draw stacked bars
        stackedData.forEach((methodData, i) => {
            const barGroup = this.barSvg.append('g')
                .attr('class', 'stacked-bar-group')
                .attr('transform', `translate(0,${i * (barHeight + barSpacing)})`)
                .datum(methodData.method)
                .style('cursor', 'grab')
                .call(this.drag);
            
            // Draw background
            barGroup.append('rect')
                .attr('x', 0)
                .attr('y', 0)
                .attr('width', availableWidth)
                .attr('height', barHeight)
                .attr('fill', '#f3f4f6')
                .attr('rx', 4);
            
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
                    .attr('fill', metricColors[metric])
                    .attr('rx', 2)
                    .on('mouseover', function(event) {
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
                    .on('mouseout', function() {
                        d3.selectAll('.metric-tooltip').remove();
                    });
                
                currentX += segmentWidth;
            });
            
            // Add method label
            barGroup.append('text')
                .attr('x', 10)
                .attr('y', barHeight / 2)
                .attr('dominant-baseline', 'middle')
                .attr('fill', 'white')
                .style('font-weight', 'bold')
                .style('font-size', '12px')
                .text(methodData.displayName);
            
            // Add sum label well to the right of the bar
            barGroup.append('text')
                .attr('x', availableWidth + 70)
                .attr('y', barHeight / 2)
                .attr('dominant-baseline', 'middle')
                .attr('text-anchor', 'start')
                .attr('fill', '#374151')
                .style('font-weight', 'bold')
                .style('font-size', '13px')
                .text(methodData.sum.toFixed(2));
        });
        
        // Add title for sum column
        this.barSvg.append('text')
            .attr('x', availableWidth + 70)
            .attr('y', -10)
            .attr('text-anchor', 'start')
            .attr('fill', '#374151')
            .style('font-size', '12px')
            .style('font-weight', 'bold')
            .text('Sum');
        
        // Add legend for metrics below the bars
        const legendY = stackedData.length * (barHeight + barSpacing) + 20;
        const legendGroup = this.barSvg.append('g')
            .attr('transform', `translate(0, ${legendY})`);
        
        metricNames.forEach((metric, i) => {
            const legendItem = legendGroup.append('g')
                .attr('transform', `translate(${i * 80}, 0)`);
            
            legendItem.append('rect')
                .attr('width', 12)
                .attr('height', 12)
                .attr('fill', metricColors[metric])
                .attr('rx', 2);
            
            legendItem.append('text')
                .attr('x', 16)
                .attr('y', 9)
                .attr('fill', '#374151')
                .style('font-size', '10px')
                .style('font-weight', 'bold')
                .text(metric.charAt(0).toUpperCase() + metric.slice(1));
        });
    }

    dragStarted(event, d) {
        d3.select(event.sourceEvent.target.closest('.stacked-bar-group'))
            .raise()
            .style('cursor', 'grabbing');
    }

    dragged(event) {
        const draggedGroup = d3.select(event.sourceEvent.target.closest('.stacked-bar-group'));
        draggedGroup.attr('transform', `translate(0,${event.y})`);
    }

    dragEnded(event) {
        const barHeight = 40;
        const barSpacing = 20;
        
        // Get all bar groups and their current positions
        const positions = [];
        this.barSvg.selectAll('.stacked-bar-group').each(function() {
            const transform = d3.select(this).attr('transform');
            const y = parseFloat(transform.split(',')[1].slice(0, -1));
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
                .attr('transform', `translate(0,${i * (barHeight + barSpacing)})`)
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

