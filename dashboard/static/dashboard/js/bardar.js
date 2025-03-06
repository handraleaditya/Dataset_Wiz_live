class BarDar {
    constructor(container) {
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
            'pca': '#4361ee',
            'mds': '#2ecc71',
            'tsne': '#ff9f1c'
        };

        this.metrics = ['silhouette', 'calinski', 'davies', 'sdbw'];
        this.methodOrder = ['pca', 'mds', 'tsne'];
        
        // Initialize drag behavior
        this.drag = d3.drag()
            .on('start', this.dragStarted.bind(this))
            .on('drag', this.dragged.bind(this))
            .on('end', this.dragEnded.bind(this));
            
        this.initSVG();
    }


    normalizeMetric(value, metricName) {
        if (value === undefined || value === null) return 0;

        switch(metricName) {
            case 'silhouette':
                return (value + 1) / 2; // Range: [-1, 1] -> [0, 1]
            case 'calinski':
                return Math.min(value / 1000, 1); // Normalize large values
            case 'davies':
                return Math.max(0, 1 - value / 2); // Lower is better, invert
            case 'sdbw':
                return Math.max(0, 1 - value / 2); // Lower is better, invert
            default:
                return value;
        }
    }

    initSVG() {
        this.container.selectAll('svg').remove();

        // Create container div for radar chart
        const radarContainer = this.container.append('div')
            .style('width', '100%')
            .style('height', '60%');

        // Create radar chart SVG
        this.radarSvg = radarContainer.append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .style('background-color', 'white')
            .append('g')
            .attr('transform', `translate(${this.width/2},${this.height * 0.3})`);

        // Create container div for bar chart
        const barContainer = this.container.append('div')
            .style('width', '100%')
            .style('height', '40%')
            .style('padding-top', '20px');

        // Create bar chart SVG
        this.barSvg = barContainer.append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .style('background-color', 'white')
            .append('g')
            .attr('transform', `translate(${this.margin.left},${this.margin.top})`);
    }

    updateData(data) {
        if (!data || !data.metrics || !data.methods) {
            console.error('Invalid data format:', data);
            return;
        }
        this.data = data;
        this.drawRadarChart();
        this.drawBarChart();
    }

    drawRadarChart() {
        const metrics = this.metrics;
        const angleSlice = (Math.PI * 2) / metrics.length;
        const maxRadius = Math.min(this.width/4, this.height * 0.25);
        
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

        // Draw axes
        metrics.forEach((metric, i) => {
            const angle = angleSlice * i - Math.PI/2;
            
            // Draw axis line
            this.radarSvg.append('line')
                .attr('x1', 0)
                .attr('y1', 0)
                .attr('x2', Math.cos(angle) * maxRadius)
                .attr('y2', Math.sin(angle) * maxRadius)
                .attr('stroke', '#e5e7eb')
                .attr('stroke-width', 1);

            const formattedName = this.formatMetricName(metric);
            this.radarSvg.append('text')
                .attr('x', Math.cos(angle) * (maxRadius * 1.15))
                .attr('y', Math.sin(angle) * (maxRadius * 1.15))
                .attr('text-anchor', 'middle')
                .attr('dominant-baseline', 'middle')
                .attr('fill', '#374151')
                .style('font-size', '14px')
                .text(formattedName);
        });

        // Draw radar areas in reverse order (last method on top)
        [...this.methodOrder].reverse().forEach((method, index) => {
            const methodData = this.data.metrics[method];
            const points = metrics.map((metric, i) => {
                const angle = angleSlice * i - Math.PI/2;
                const rawValue = methodData.raw_metrics[metric];
                const normalizedValue = this.normalizeMetric(rawValue, metric);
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
                .attr('stroke', this.colors[method])
                .attr('fill', this.colors[method])
                .attr('fill-opacity', 0.2 + (index * 0.1)) // Increase opacity for methods on top
                .attr('stroke-width', 2);
        });
    }

    formatMetricName(name) {
        const specialNames = {
            'calinski': 'Calinski Harabasz',
            'davies': 'Davies Bouldin',
            'sdbw': 'S-Dbw Index'
        };
        return specialNames[name] || name.charAt(0).toUpperCase() + name.slice(1);
    }
    calculateArea(methodData) {
        return this.metrics.reduce((sum, metric) => {
            const rawValue = methodData.raw_metrics[metric];
            return sum + this.normalizeMetric(rawValue, metric);
        }, 0);
    }

    drawBarChart() {
        const barHeight = 30;
        const barSpacing = 15;
        const availableWidth = this.chartWidth;

        // Calculate areas for each method
        const methodAreas = {};
        this.methodOrder.forEach(method => {
            methodAreas[method] = this.calculateArea(this.data.metrics[method]);
        });

        const maxArea = Math.max(...Object.values(methodAreas));
        const xScale = d3.scaleLinear()
            .domain([0, maxArea])
            .range([0, availableWidth * 0.8]);

        // Create bars with drag behavior
        const bars = this.barSvg.selectAll('.bar-group')
            .data(this.methodOrder)
            .enter()
            .append('g')
            .attr('class', 'bar-group')
            .attr('transform', (d, i) => `translate(0,${i * (barHeight + barSpacing)})`)
            .style('cursor', 'grab')
            .call(this.drag);

        // Add background for better drag interaction
        bars.append('rect')
            .attr('class', 'bar-background')
            .attr('x', -10)
            .attr('y', -5)
            .attr('width', availableWidth + 20)
            .attr('height', barHeight + 10)
            .attr('fill', '#f8f8f8')
            .attr('rx', 4)
            .attr('opacity', 0);

        // Add bars
        bars.append('rect')
            .attr('class', 'bar-data')
            .attr('x', 0)
            .attr('y', 0)
            .attr('width', d => xScale(methodAreas[d]))
            .attr('height', barHeight)
            .attr('fill', d => this.colors[d])
            .attr('rx', 4);

        // Add labels
        bars.append('text')
            .attr('x', -10)
            .attr('y', barHeight / 2)
            .attr('text-anchor', 'end')
            .attr('dominant-baseline', 'middle')
            .style('font-size', '14px')
            .style('font-weight', '500')
            .style('fill', '#374151')
            .text(d => d.toUpperCase());

        // Add area values
        bars.append('text')
            .attr('x', d => xScale(methodAreas[d]) + 10)
            .attr('y', barHeight / 2)
            .attr('dominant-baseline', 'middle')
            .style('font-size', '14px')
            .style('fill', '#374151')
            .text(d => methodAreas[d].toFixed(2));
    }


    dragStarted(event, d) {
        d3.select(event.sourceEvent.target.closest('.bar-group'))
            .raise()
            .style('cursor', 'grabbing');
    }

    dragged(event) {
        const draggedGroup = d3.select(event.sourceEvent.target.closest('.bar-group'));
        draggedGroup.attr('transform', `translate(0,${event.y})`);
    }

    dragEnded(event) {
        const barHeight = 30;
        const barSpacing = 15;
        
        // Get all bar groups and their current positions
        const positions = [];
        this.barSvg.selectAll('.bar-group').each(function() {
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