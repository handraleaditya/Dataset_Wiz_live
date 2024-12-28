// Color scheme for clusters
const colors = d3.schemeTableau10;

// Main visualization class
class DimCompare {
    constructor(container) {
        this.container = d3.select(container);
        this.width = this.container.node().getBoundingClientRect().width;
        this.height = this.container.node().getBoundingClientRect().height;
        this.margin = {top: 20, right: 20, bottom: 30, left: 40};
        
        this.initSVG();
        this.initTooltip();
    }
    
    initSVG() {
        this.svg = this.container.append('svg')
            .attr('width', this.width)
            .attr('height', this.height);
            
        this.g = this.svg.append('g')
            .attr('transform', `translate(${this.margin.left},${this.margin.top})`);
    }
    
    initTooltip() {
        this.tooltip = this.container.append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0);
    }
    
    updateData(data) {
        this.data = data;
        this.updateScales();
        this.render();
    }
    
    updateScales() {
        const xExtent = d3.extent(this.data.points, d => d.x);
        const yExtent = d3.extent(this.data.points, d => d.y);
        
        this.xScale = d3.scaleLinear()
            .domain([xExtent[0] - Math.abs(xExtent[0] * 0.1), xExtent[1] + Math.abs(xExtent[1] * 0.1)])
            .range([0, this.width - this.margin.left - this.margin.right]);
            
        this.yScale = d3.scaleLinear()
            .domain([yExtent[0] - Math.abs(yExtent[0] * 0.1), yExtent[1] + Math.abs(yExtent[1] * 0.1)])
            .range([this.height - this.margin.top - this.margin.bottom, 0]);
    }
    
    render() {
        const viewMode = d3.select('#viewMode').property('value');
        
        // Clear previous rendering
        this.g.selectAll('*').remove();
        
        // Add axes
        this.g.append('g')
            .attr('transform', `translate(0,${this.height - this.margin.top - this.margin.bottom})`)
            .call(d3.axisBottom(this.xScale));
            
        this.g.append('g')
            .call(d3.axisLeft(this.yScale));
        
        if (viewMode === 'scatter') {
            this.renderScatter();
        } else {
            this.renderDensity();
        }
        
        // Add cluster glyphs if they're enabled
        if (d3.select('#showGlyphs').property('checked')) {
            this.renderClusterGlyphs();
        }
    }
    
    renderScatter() {
        const points = this.g.selectAll('.point')
            .data(this.data.points)
            .enter().append('circle')
            .attr('class', 'point')
            .attr('cx', d => this.xScale(d.x))
            .attr('cy', d => this.yScale(d.y))
            .attr('r', 4)
            .attr('fill', d => colors[d.cluster])
            .attr('opacity', 0.7);
            
        // Add hover interactions
        points.on('mouseover', (event, d) => {
            this.tooltip.transition()
                .duration(200)
                .style('opacity', .9);
                
            let tooltip