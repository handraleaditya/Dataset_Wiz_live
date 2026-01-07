class BarDar {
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
            'pca': '#4e79a7',   // Blue
            'tsne': '#f28e2c',  // Orange
            'umap': '#59a14f',  // Green
            'mds': '#e15759'    // Red
        };

        // Initialize with data if provided
        if (data) {
            this.data = data;
            this.methodOrder = data.methods || ['pca', 'tsne', 'umap'];
        } else {
            this.methodOrder = ['pca', 'tsne', 'umap'];
        }

        // Initialize visibility state (all enabled by default)
        this.visibleMethods = new Set(['pca', 'tsne', 'umap', 'mds']);

        // Initialize drag behavior
        this.drag = d3.drag()
            .on('start', this.dragStarted.bind(this))
            .on('drag', this.dragged.bind(this))
            .on('end', this.dragEnded.bind(this));

        this.initSVG();

        // Draw charts if data is available
        if (data) {
            this.drawRadarChart();
            this.drawBarChart();
        }
    }


    normalizeMetric(value, metricName, useRaw = true) {
        if (value === undefined || value === null) return 0;

        // If not using raw values (i.e., already normalized from backend), return as-is
        if (!useRaw) {
            return value;
        }

        switch (metricName) {
            case 'silhouette':
                // Silhouette ranges from -1 to 1, normalize to 0-1
                return (value + 1) / 2;
            case 'calinski':
                // Calinski-Harabasz: higher is better, use log scale for large values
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

        // Create radar chart SVG with more space for labels
        this.radarSvg = radarContainer.append('svg')
            .attr('width', '100%')
            .attr('height', 'calc(100% - 30px)')
            .style('background-color', 'white')
            .append('g')
            .attr('transform', `translate(${this.width * 0.275},${this.height * 0.35})`);

        // Right column: Bar chart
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
            .text('Performance Ranking');

        // Create bar chart SVG with matching height and proper vertical alignment
        this.barSvg = barContainer.append('svg')
            .attr('width', '100%')
            .attr('height', 'calc(100% - 30px)')
            .style('background-color', 'white')
            .append('g')
            .attr('transform', `translate(${this.margin.left + 20},${this.margin.top + 50})`); // Added 20px for checkboxes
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

        this.drawRadarChart();
        this.drawBarChart();
    }

    drawRadarChart() {
        // Get the methods and metrics from the data
        const methods = this.methodOrder || this.data.methods || ['pca', 'tsne', 'umap'];
        const metricNames = this.data.metric_names || ['silhouette', 'calinski', 'davies', 'sdbw'];

        // Define method colors
        // Define method colors
        const methodColors = this.colors;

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

            // Calculate label position with increased distance
            const labelDistance = maxRadius * 1.4; // Increase to 1.4 for better spacing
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

        // Debug: Log all metric values
        console.log('=== BarDar Radar Chart Debug ===');
        methods.forEach(method => {
            const methodData = this.data.metrics[method];
            if (methodData && methodData.normalized_metrics) {
                console.log(`${method}:`, methodData.normalized_metrics, 'area:', methodData.area);
            }
        });

        // Draw radar areas in reverse order (last method on top)
        [...methods].reverse().forEach((method, index) => {
            // Skip if method is hidden
            if (!this.visibleMethods.has(method)) return;

            const methodData = this.data.metrics[method];
            if (!methodData) return;

            const points = metricNames.map((metric, i) => {
                const angle = angleSlice * i - Math.PI / 2;
                // Prefer backend's normalized_metrics for consistency with bar chart
                let normalizedValue;
                if (methodData.normalized_metrics && methodData.normalized_metrics[metric] !== undefined) {
                    normalizedValue = methodData.normalized_metrics[metric];
                } else if (methodData.raw_metrics) {
                    const rawValue = methodData.raw_metrics[metric];
                    normalizedValue = this.normalizeMetric(rawValue, metric);
                } else {
                    normalizedValue = 0;
                }
                
                // Clamp values to valid range
                normalizedValue = Math.max(0, Math.min(1, normalizedValue));
                
                return {
                    x: Math.cos(angle) * rScale(normalizedValue),
                    y: Math.sin(angle) * rScale(normalizedValue),
                    value: normalizedValue,
                    metric: metric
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
                .attr('stroke-width', 2)
                .on('mouseover', (event) => {
                    d3.select(event.currentTarget).attr('fill-opacity', 0.5);
                    const tooltip = d3.select('body').append('div')
                        .attr('class', 'bardar-tooltip')
                        .style('position', 'absolute')
                        .style('background', 'white')
                        .style('color', '#374151')
                        .style('padding', '8px 12px')
                        .style('border-radius', '8px')
                        .style('font-size', '12px')
                        .style('box-shadow', '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)')
                        .style('border', '1px solid #e5e7eb')
                        .style('pointer-events', 'none')
                        .style('z-index', 1000);

                    tooltip.html(`<strong>${methodDisplayNames[method]}</strong>`)
                        .style('left', (event.pageX + 10) + 'px')
                        .style('top', (event.pageY - 10) + 'px');
                })
                .on('mouseout', (event) => {
                    d3.select(event.currentTarget).attr('fill-opacity', 0.2 + (index * 0.1));
                    d3.selectAll('.bardar-tooltip').remove();
                })
                .on('mousemove', (event) => {
                    d3.select('.bardar-tooltip')
                        .style('left', (event.pageX + 10) + 'px')
                        .style('top', (event.pageY - 10) + 'px');
                });

            // Add invisible circles for better point interaction
            this.radarSvg.selectAll(`.point-${method}`)
                .data(points)
                .enter()
                .append('circle')
                .attr('cx', d => d.x)
                .attr('cy', d => d.y)
                .attr('r', 4)
                .attr('fill', methodColors[method])
                .attr('opacity', 0) // Invisible but interactive
                .on('mouseover', (event, d) => {
                    d3.select(event.currentTarget).attr('opacity', 1);
                    const metricName = metricNames[points.indexOf(d)];
                    const rawValue = methodData.raw_metrics[metricName];

                    const tooltip = d3.select('body').append('div')
                        .attr('class', 'bardar-point-tooltip')
                        .style('position', 'absolute')
                        .style('background', 'white')
                        .style('padding', '8px')
                        .style('border-radius', '4px')
                        .style('box-shadow', '0 2px 4px rgba(0,0,0,0.1)')
                        .style('font-size', '12px')
                        .style('pointer-events', 'none')
                        .style('z-index', 1000);

                    tooltip.html(`
                        <strong>${methodDisplayNames[method]}</strong><br/>
                        ${this.formatMetricName(metricName)}: ${rawValue.toFixed(3)}
                    `)
                        .style('left', (event.pageX + 10) + 'px')
                        .style('top', (event.pageY - 28) + 'px');
                })
                .on('mouseout', (event) => {
                    d3.select(event.currentTarget).attr('opacity', 0);
                    d3.selectAll('.bardar-point-tooltip').remove();
                });
        });

        // Add a legend
        const legendX = maxRadius + 20;
        const legendY = -maxRadius;

        methods.forEach((method, i) => {
            const legendGroup = this.radarSvg.append('g')
                .attr('transform', `translate(${legendX}, ${legendY + i * 25})`);

            legendGroup.append('rect')
                .attr('width', 15)
                .attr('height', 15)
                .attr('fill', methodColors[method])
                .attr('rx', 2);

            legendGroup.append('text')
                .attr('x', 25)
                .attr('y', 12)
                .attr('fill', '#374151')
                .style('font-size', '12px')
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
    calculateArea(methodData) {
        if (!methodData) {
            return 0;
        }

        // Use the backend's pre-calculated area if available
        // This ensures consistency with backend normalization (relative across all methods)
        if (methodData.area !== undefined) {
            return methodData.area;
        }

        // Fallback: calculate from normalized_metrics if available
        if (methodData.normalized_metrics) {
            const normalizedValues = Object.values(methodData.normalized_metrics);
            return normalizedValues.reduce((sum, val) => sum + val, 0) / normalizedValues.length;
        }

        // Last resort: calculate from raw_metrics using local normalization
        if (!methodData.raw_metrics) {
            return 0;
        }

        const metricNames = this.data.metric_names || ['silhouette', 'calinski', 'davies', 'sdbw'];

        // Calculate the actual area of the polygon in the radar chart
        const points = metricNames.map(metric => {
            const rawValue = methodData.raw_metrics[metric];
            return this.normalizeMetric(rawValue, metric);
        });

        // Calculate the area using the shoelace formula
        let area = 0;
        for (let i = 0; i < points.length; i++) {
            const j = (i + 1) % points.length;
            const angleI = (2 * Math.PI * i) / points.length;
            const angleJ = (2 * Math.PI * j) / points.length;

            // Convert to cartesian coordinates
            const xi = points[i] * Math.cos(angleI);
            const yi = points[i] * Math.sin(angleI);
            const xj = points[j] * Math.cos(angleJ);
            const yj = points[j] * Math.sin(angleJ);

            // Add to area
            area += (xi * yj) - (xj * yi);
        }

        // Take absolute value and divide by 2 to get the actual area
        return Math.abs(area) / 2;
    }

    drawBarChart() {
        // Clear existing content
        this.barSvg.selectAll('*').remove();

        if (!this.data || !this.data.metrics) {
            console.error('No data available for bar chart');
            return;
        }

        // Get methods from data
        const methods = this.methodOrder || this.data.methods || ['pca', 'tsne', 'umap'];

        // Define method colors
        const methodColors = this.colors;

        // Define method names for display
        const methodDisplayNames = {
            'pca': 'PCA',
            'tsne': 't-SNE',
            'umap': 'UMAP',
            'mds': 'MDS'
        };

        const barHeight = 30;
        const barSpacing = 15;

        // Calculate area scores for each method
        const areaScores = {};
        let maxArea = 0;

        methods.forEach(method => {
            const methodData = this.data.metrics[method];
            if (methodData) {
                // Always recalculate the area to ensure consistency
                const area = this.calculateArea(methodData);
                areaScores[method] = area;
                maxArea = Math.max(maxArea, area);
            } else {
                areaScores[method] = 0;
            }
        });

        // Create x scale based on the maximum area - adjust for narrower column
        const availableWidth = this.width * 0.38; // Slightly narrower to prevent overflow
        const xScale = d3.scaleLinear()
            .domain([0, maxArea * 1.1]) // Add 10% padding
            .range([0, availableWidth - 80]); // More space for score labels

        // Draw bars
        methods.forEach((method, i) => {
            const barGroup = this.barSvg.append('g')
                .attr('class', 'bar-group')
                .attr('transform', `translate(0,${i * (barHeight + barSpacing)})`)
                .datum(method)
                .datum(method)
                .style('cursor', 'grab')
                .call(this.drag);

            // Add Checkbox
            const isVisible = this.visibleMethods.has(method);
            const checkboxGroup = barGroup.append('g')
                .attr('class', 'checkbox')
                .attr('transform', 'translate(-25, 0)')
                .style('cursor', 'pointer')
                .on('click', (event) => {
                    // Toggle visibility
                    if (this.visibleMethods.has(method)) {
                        this.visibleMethods.delete(method);
                    } else {
                        this.visibleMethods.add(method);
                    }

                    // Re-render
                    this.drawRadarChart();
                    this.drawBarChart();

                    // Prevent drag
                    event.stopPropagation();
                });

            // Checkbox box
            checkboxGroup.append('rect')
                .attr('width', 16)
                .attr('height', 16)
                .attr('y', (barHeight - 16) / 2)
                .attr('rx', 4)
                .attr('fill', isVisible ? methodColors[method] : 'white')
                .attr('stroke', isVisible ? methodColors[method] : '#d1d5db')
                .attr('stroke-width', 2);

            // Checkbox checkmark
            if (isVisible) {
                checkboxGroup.append('path')
                    .attr('d', 'M4 8 L7 11 L12 5')
                    .attr('transform', `translate(0, ${(barHeight - 16) / 2})`)
                    .attr('fill', 'none')
                    .attr('stroke', 'white')
                    .attr('stroke-width', 2)
                    .attr('stroke-linecap', 'round')
                    .attr('stroke-linejoin', 'round');
            }

            // Draw bar background (no rounded corners for sharp edges)
            barGroup.append('rect')
                .attr('x', 0)
                .attr('y', 0)
                .attr('width', availableWidth - 80)
                .attr('height', barHeight)
                .attr('fill', '#f3f4f6');

            // Draw actual bar (no rounded corners for sharp edges)
            barGroup.append('rect')
                .attr('x', 0)
                .attr('y', 0)
                .attr('width', xScale(areaScores[method]))
                .attr('height', barHeight)
                .attr('fill', methodColors[method]);

            // Determine if bar is wide enough for white text inside
            const barWidth = xScale(areaScores[method]);
            const minWidthForInternalText = 80; // Minimum width for readable internal text

            if (barWidth > minWidthForInternalText) {
                // Add method label inside the bar (white text)
                barGroup.append('text')
                    .attr('x', 10)
                    .attr('y', barHeight / 2)
                    .attr('dominant-baseline', 'middle')
                    .attr('fill', 'white')
                    .style('font-weight', 'bold')
                    .style('font-size', '12px')
                    .text(methodDisplayNames[method]);
            } else {
                // Add method label outside the bar (dark text)
                barGroup.append('text')
                    .attr('x', barWidth + 10)
                    .attr('y', barHeight / 2)
                    .attr('dominant-baseline', 'middle')
                    .attr('fill', '#374151')
                    .style('font-weight', 'bold')
                    .style('font-size', '12px')
                    .text(methodDisplayNames[method]);
            }

            // Add area score label to the right of the bar (with padding)
            barGroup.append('text')
                .attr('x', availableWidth - 75)
                .attr('y', barHeight / 2)
                .attr('dominant-baseline', 'middle')
                .attr('text-anchor', 'start')
                .attr('fill', '#374151')
                .style('font-weight', 'bold')
                .style('font-size', '13px')
                .text(areaScores[method].toFixed(3));
            
            // Add tooltip on hover for bar
            barGroup
                .on('mouseover', (event) => {
                    const methodData = this.data.metrics[method];
                    if (!methodData || !methodData.normalized_metrics) return;
                    
                    const tooltip = d3.select('body').append('div')
                        .attr('class', 'bardar-bar-tooltip')
                        .style('position', 'absolute')
                        .style('background', 'white')
                        .style('color', '#374151')
                        .style('padding', '10px 14px')
                        .style('border-radius', '8px')
                        .style('font-size', '12px')
                        .style('box-shadow', '0 4px 12px rgba(0, 0, 0, 0.15)')
                        .style('border', '1px solid #e5e7eb')
                        .style('pointer-events', 'none')
                        .style('z-index', 1000);
                    
                    const nm = methodData.normalized_metrics;
                    tooltip.html(`
                        <strong>${methodDisplayNames[method]}</strong><br/>
                        <span style="color:#666">Silhouette:</span> ${nm.silhouette?.toFixed(3) || 'N/A'}<br/>
                        <span style="color:#666">Calinski:</span> ${nm.calinski?.toFixed(3) || 'N/A'}<br/>
                        <span style="color:#666">Davies:</span> ${nm.davies?.toFixed(3) || 'N/A'}<br/>
                        <span style="color:#666">S-Dbw:</span> ${nm.sdbw?.toFixed(3) || 'N/A'}<br/>
                        <hr style="margin:4px 0;border:none;border-top:1px solid #e5e7eb"/>
                        <strong>Avg Score:</strong> ${areaScores[method].toFixed(3)}
                    `)
                        .style('left', (event.pageX + 15) + 'px')
                        .style('top', (event.pageY - 10) + 'px');
                })
                .on('mouseout', () => {
                    d3.selectAll('.bardar-bar-tooltip').remove();
                })
                .on('mousemove', (event) => {
                    d3.select('.bardar-bar-tooltip')
                        .style('left', (event.pageX + 15) + 'px')
                        .style('top', (event.pageY - 10) + 'px');
                });
        });


    }


    dragStarted(event, d) {
        d3.select(event.sourceEvent.target.closest('.bar-group'))
            .raise()
            .style('cursor', 'grabbing');
    }

    dragged(event) {
        const barHeight = 30;
        const barSpacing = 15;
        const draggedGroup = d3.select(event.sourceEvent.target.closest('.bar-group'));
        
        // Constrain Y position to valid range (allows dragging both up and down)
        const maxY = (this.methodOrder.length - 1) * (barHeight + barSpacing);
        const newY = Math.max(0, Math.min(maxY, event.y));
        draggedGroup.attr('transform', `translate(0,${newY})`);
    }

    dragEnded(event) {
        const barHeight = 30;
        const barSpacing = 15;

        // Get all bar groups and their current positions
        const positions = [];
        this.barSvg.selectAll('.bar-group').each(function () {
            const transform = d3.select(this).attr('transform');
            // Parse transform more robustly
            const yMatch = transform.match(/translate\([^,]+,([^)]+)\)/);
            const y = yMatch ? parseFloat(yMatch[1]) : 0;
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

// Update the updateBarDar function to handle the new methods
function updateBarDar() {
    // Show loading indicator
    document.getElementById('bardarLoadingIndicator').classList.remove('hidden');

    const nClusters = parseInt(document.getElementById('nClusters').value || 5);
    console.log('Fetching BarDar data with nClusters:', nClusters);

    // Define the methods we're using now
    const methods = ['pca', 'tsne', 'umap', 'mds'];
    const methodNames = {
        'pca': 'PCA',
        'tsne': 't-SNE',
        'umap': 'UMAP',
        'mds': 'MDS'
    };

    fetch(`/api/bardar/${datasetId}/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCookie('csrftoken')
        },
        body: JSON.stringify({
            n_clusters: nClusters
        })
    })
        .then(response => response.json())
        .then(data => {
            // Hide loading indicator
            document.getElementById('bardarLoadingIndicator').classList.add('hidden');

            if (data.error) {
                console.error('Error:', data.error);
                return;
            }

            // Initialize or update the BarDar visualization
            if (!bardarViz) {
                bardarViz = new BarDar('#bardarContainer', data);
            } else {
                bardarViz.updateData(data);
            }
        })
        .catch(error => {
            // Hide loading indicator
            document.getElementById('bardarLoadingIndicator').classList.add('hidden');
            console.error('Error in updateBarDar:', error);
        });
}