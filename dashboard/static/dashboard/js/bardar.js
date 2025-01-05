class BarDar {
    constructor(container) {
        this.container = d3.select(container);
        this.width = this.container.node().getBoundingClientRect().width;
        this.height = this.container.node().getBoundingClientRect().height;
        this.margin = {top: 40, right: 40, bottom: 60, left: 40};
        
        this.initSVG();
        
        // Color scale for different methods
        this.colors = {
            'pca': '#4f46e5',   // Indigo
            'tsne': '#059669',  // Emerald
            'mds': '#dc2626'    // Red
        };
    }
    
    initSVG() {
        this.container.selectAll('svg').remove();
        
        // Create two SVGs - one for radar chart and one for bar chart
        this.radarSvg = this.container.append('svg')
            .attr('width', this.width)
            .attr('height', this.height * 0.6)
            .append('g')
            .attr('transform', `translate(${this.width/2},${this.height * 0.3})`);
            
        this.barSvg = this.container.append('svg')
            .attr('width', this.width)
            .attr('height', this.height * 0.4)
            .append('g')
            .attr('transform', `translate(${this.margin.left},${this.margin.top})`);
    }
    
    updateData(data) {
        this.data = data;
        this.render();
    }
    
    render() {
        this.renderRadarChart();
        this.renderBarChart();
    }
    
    renderRadarChart() {
        const metrics = this.data.metric_names;
        const methods = this.data.methods;
        
        // Clear previous content
        this.radarSvg.selectAll('*').remove();
        
        // Calculate angles for the radar chart
        const angleSlice = (Math.PI * 2) / metrics.length;
        
        // Create scales
        const rScale = d3.scaleLinear()
            .domain([0, 1])
            .range([0, 150]);
            
        // Create the paths for each method
        methods.forEach(method => {
            const methodData = this.data.metrics[method].normalized_metrics;
            
            const points = metrics.map((metric, i) => {
                const angle = angleSlice * i - Math.PI/2;
                return [
                    Math.cos(angle) * rScale(methodData[metric]),
                    Math.sin(angle) * rScale(methodData[metric])
                ];
            });
            
            this.radarSvg.append('path')
                .datum(points)
                .attr('d', d3.line().curve(d3.curveCardinalClosed))
                .attr('stroke', this.colors[method])
                .attr('fill', this.colors[method])
                .attr('fill-opacity', 0.2)
                .attr('stroke-width', 2);
        });
        
        // Add axes
        metrics.forEach((metric, i) => {
            const angle = angleSlice * i - Math.PI/2;
            
            this.radarSvg.append('line')
                .attr('x1', 0)
                .attr('y1', 0)
                .attr('x2', Math.cos(angle) * rScale(1))
                .attr('y2', Math.sin(angle) * rScale(1))
                .attr('stroke', '#ccc')
                .attr('stroke-width', 1);
                
            this.radarSvg.append('text')
                .attr('x', Math.cos(angle) * (rScale(1) + 20))
                .attr('y', Math.sin(angle) * (rScale(1) + 20))
                .attr('text-anchor', 'middle')
                .attr('dy', '0.35em')
                .text(metric);
        });
        
        // Add legend
        const legend = this.radarSvg.append('g')
            .attr('class', 'legend')
            .attr('transform', `translate(${rScale(1) + 40},-${rScale(1)})`);
            
        methods.forEach((method, i) => {
            const g = legend.append('g')
                .attr('transform', `translate(0,${i * 20})`);
                
            g.append('rect')
                .attr('width', 12)
                .attr('height', 12)
                .attr('fill', this.colors[method]);
                
            g.append('text')
                .attr('x', 20)
                .attr('y', 10)
                .text(method.toUpperCase());
        });
    }
    
    renderBarChart() {
        const methods = this.data.methods;
        
        // Clear previous content
        this.barSvg.selectAll('*').remove();

        // Available space for the bars
        const chartWidth = this.width - this.margin.left - this.margin.right;
        const chartHeight = (this.height * 0.4) - this.margin.top - this.margin.bottom;
        
        // Create scales
        const xScale = d3.scaleBand()
            .domain(methods)
            .range([0, chartWidth])
            .padding(0.3);
            
        const yScale = d3.scaleLinear()
            .domain([0, 1])  // Areas are normalized between 0 and 1
            .range([chartHeight, 0]);  // Reversed for SVG coordinates
            
        // Add axes
        this.barSvg.append('g')
            .attr('transform', `translate(0,${chartHeight})`)
            .call(d3.axisBottom(xScale));
            
        this.barSvg.append('g')
            .call(d3.axisLeft(yScale)
                .ticks(5)
                .tickFormat(d3.format('.0%')));
            
        // Add bars
        this.barSvg.selectAll('.bar')
            .data(methods)
            .enter()
            .append('rect')
            .attr('class', 'bar')
            .attr('x', d => xScale(d))
            .attr('y', d => yScale(this.data.metrics[d].area))
            .attr('width', xScale.bandwidth())
            .attr('height', d => Math.max(0, chartHeight - yScale(this.data.metrics[d].area)))  // Ensure positive height
            .attr('fill', d => this.colors[d]);
            
        // Add title
        this.barSvg.append('text')
            .attr('x', chartWidth / 2)
            .attr('y', -10)
            .attr('text-anchor', 'middle')
            .attr('font-weight', 'bold')
            .text('Clustering Performance by Method');

        // Add tooltips
        const tooltip = d3.select('body').append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0)
            .style('position', 'absolute')
            .style('background-color', 'white')
            .style('padding', '8px')
            .style('border-radius', '4px')
            .style('box-shadow', '0 2px 4px rgba(0,0,0,0.1)')
            .style('pointer-events', 'none');

        this.barSvg.selectAll('.bar')
            .on('mouseover', (event, d) => {
                tooltip.transition()
                    .duration(200)
                    .style('opacity', 0.9);
                tooltip.html(`Method: ${d}<br>Area: ${(this.data.metrics[d].area * 100).toFixed(1)}%`)
                    .style('left', (event.pageX + 10) + 'px')
                    .style('top', (event.pageY - 28) + 'px');
            })
            .on('mouseout', () => {
                tooltip.transition()
                    .duration(500)
                    .style('opacity', 0);
            });
    }
}