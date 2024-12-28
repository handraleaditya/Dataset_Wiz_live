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
        // Clear any existing SVG
        this.container.selectAll('svg').remove();
        
        this.svg = this.container.append('svg')
            .attr('width', this.width)
            .attr('height', this.height);
            
        this.g = this.svg.append('g')
            .attr('transform', `translate(${this.margin.left},${this.margin.top})`);
    }
    
    initTooltip() {
        // Remove any existing tooltip
        this.container.selectAll('.tooltip').remove();
        
        this.tooltip = this.container.append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0);
    }
    
    updateData(data) {
        // Check if data is valid
        if (!data || !data.points || !Array.isArray(data.points) || data.points.length === 0) {
            console.error('Invalid or empty data received:', data);
            return;
        }
        
        console.log('Received data:', data);  // Debug log
        this.data = data;
        this.updateScales();
        this.render();
    }
    
    updateScales() {
        // Ensure we have valid points data
        if (!this.data.points || this.data.points.length === 0) {
            console.error('No valid points data for scaling');
            return;
        }
        
        // Safely extract x and y values
        const xValues = this.data.points.map(d => d.x);
        const yValues = this.data.points.map(d => d.y);
        
        // Check if we have valid values
        if (xValues.length === 0 || yValues.length === 0) {
            console.error('No valid coordinates found in data');
            return;
        }
        
        const xExtent = d3.extent(xValues);
        const yExtent = d3.extent(yValues);
        
        console.log('X extent:', xExtent);  // Debug log
        console.log('Y extent:', yExtent);  // Debug log
        
        // Add padding to the scales
        const xPad = (xExtent[1] - xExtent[0]) * 0.1;
        const yPad = (yExtent[1] - yExtent[0]) * 0.1;
        
        this.xScale = d3.scaleLinear()
            .domain([xExtent[0] - xPad, xExtent[1] + xPad])
            .range([0, this.width - this.margin.left - this.margin.right]);
            
        this.yScale = d3.scaleLinear()
            .domain([yExtent[0] - yPad, yExtent[1] + yPad])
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
        
        this.renderClusterGlyphs();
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
                
            let tooltipContent = Object.entries(d.features)
                .map(([key, value]) => `${key}: ${value.toFixed(2)}`)
                .join('<br/>');
                
            this.tooltip.html(tooltipContent)
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 28) + 'px');
        })
        .on('mouseout', () => {
            this.tooltip.transition()
                .duration(500)
                .style('opacity', 0);
        });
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
            .attr('opacity', 0.7);
    }
    
    renderClusterGlyphs() {
        const glyphWidth = 80;
        const glyphHeight = 100;
        const barWidth = 10;
        
        // Calculate cluster centroids
        const centroids = d3.group(this.data.points, d => d.cluster);
        const clusterCentroids = Array.from(centroids, ([cluster, points]) => {
            return {
                cluster: parseInt(cluster),
                x: d3.mean(points, d => d.x),
                y: d3.mean(points, d => d.y),
                stats: this.data.cluster_stats.find(s => s.cluster === parseInt(cluster))
            };
        });
        
        // Create glyphs
        const glyphs = this.g.selectAll('.glyph')
            .data(clusterCentroids)
            .enter().append('g')
            .attr('class', 'glyph')
            .attr('transform', d => 
                `translate(${this.xScale(d.x) - glyphWidth/2},${this.yScale(d.y) - glyphHeight/2})`);
                
        // Draw glyph background
        glyphs.append('rect')
            .attr('width', glyphWidth)
            .attr('height', glyphHeight)
            .attr('fill', 'white')
            .attr('stroke', d => colors[d.cluster])
            .attr('rx', 5)
            .attr('opacity', 0.9);
            
        // Draw bars for each feature
        const features = this.data.features;
        const featureScale = d3.scaleLinear()
            .domain([-100, 100])  // Percentage difference
            .range([glyphHeight/2, -glyphHeight/2]);
            
        features.forEach((feature, i) => {
            glyphs.append('rect')
                .attr('x', i * (barWidth + 5) + 10)
                .attr('y', d => {
                    const diff = d.stats.differences[feature];
                    return glyphHeight/2 + (diff < 0 ? 0 : featureScale(diff));
                })
                .attr('width', barWidth)
                .attr('height', d => {
                    const diff = d.stats.differences[feature];
                    return Math.abs(featureScale(diff) - featureScale(0));
                })
                .attr('fill', d => colors[d.cluster]);
                
            // Add feature labels
            glyphs.append('text')
                .attr('x', i * (barWidth + 5) + 10 + barWidth/2)
                .attr('y', glyphHeight - 5)
                .attr('text-anchor', 'middle')
                .attr('font-size', '8px')
                .text(feature.substring(0, 3));  // Show first 3 characters
        });
    }
}

// Initialization function
// Add this to your initialization function
function initDimCompare(datasetId) {
    const viz = new DimCompare('#vizContainer');
    
    // Add event listeners for controls
    d3.select('#dimMethod').on('change', updateVisualization);
    d3.select('#nClusters').on('change', () => {
        if (!d3.select('#autoDetectClusters').property('checked')) {
            updateVisualization();
        }
    });
    d3.select('#viewMode').on('change', () => viz.render());
    
    // Auto-detect clusters checkbox handler
    d3.select('#autoDetectClusters').on('change', function() {
        const isAutoDetect = d3.select(this).property('checked');
        const manualControl = d3.select('#manualClusterControl');
        const autoInfo = d3.select('#autoClusterInfo');
        
        // Toggle visibility of controls
        manualControl.style('opacity', isAutoDetect ? '0.5' : '1')
            .style('pointer-events', isAutoDetect ? 'none' : 'auto');
        autoInfo.classed('hidden', !isAutoDetect);
        
        // If auto-detect is enabled, disable manual input
        d3.select('#nClusters').property('disabled', isAutoDetect);
        
        updateVisualization();
    });
    
    // Handle feature selection
    const featureCheckboxes = document.querySelectorAll('input[name="features"]');
    featureCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updateVisualization);
    });
    
    function updateVisualization() {
        const method = d3.select('#dimMethod').property('value');
        const isAutoDetect = d3.select('#autoDetectClusters').property('checked');
        const nClusters = isAutoDetect ? null : parseInt(d3.select('#nClusters').property('value'));
        const selectedFeatures = Array.from(document.querySelectorAll('input[name="features"]:checked'))
            .map(cb => cb.value);
            
        // Ensure 3-5 features are selected
        if (selectedFeatures.length < 3 || selectedFeatures.length > 5) {
            alert('Please select 3-5 features for the glyphs');
            return;
        }
        
        // Show loading state
        document.getElementById('loadingIndicator').classList.remove('hidden');
        document.getElementById('vizContainer').classList.add('hidden');
            
        // Fetch new data
        fetch(`/api/dimcompare/${datasetId}/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify({
                method: method,
                auto_detect: isAutoDetect,
                n_clusters: nClusters,
                features: selectedFeatures
            })
        })
        .then(response => response.json())
        .then(data => {
            // Update cluster information if auto-detected
            if (isAutoDetect && data.cluster_info) {
                d3.select('#detectedClusters').text(data.cluster_info.optimal_k);
                d3.select('#silhouetteScore')
                    .text(data.cluster_info.silhouette_score.toFixed(3));
                d3.select('#nClusters').property('value', data.cluster_info.optimal_k);
            }
            
            viz.updateData(data);
            
            // Hide loading state
            document.getElementById('loadingIndicator').classList.add('hidden');
            document.getElementById('vizContainer').classList.remove('hidden');
        })
        .catch(error => {
            console.error('Error:', error);
            document.getElementById('loadingIndicator').classList.add('hidden');
            alert('An error occurred while updating the visualization');
        });
    }
    
    // Initial visualization
    updateVisualization();
}
// CSRF token helper
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}