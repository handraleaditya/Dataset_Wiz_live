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
        if (!data || !data.points || !Array.isArray(data.points) || data.points.length === 0) {
            console.error('Invalid or empty data received:', data);
            return;
        }
        
        this.data = data;
        this.updateScales();
        this.render();
    }
    
    updateScales() {
        const xExtent = d3.extent(this.data.points, d => d.x);
        const yExtent = d3.extent(this.data.points, d => d.y);
        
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

        // Always render glyphs after the main visualization
        this.renderGlyphs();
    }

    renderGlyphs() {
        // Calculate cluster centroids
        const clusters = d3.group(this.data.points, d => d.cluster);
        const centroids = Array.from(clusters, ([cluster, points]) => {
            return {
                cluster: parseInt(cluster),
                x: d3.mean(points, d => d.x),
                y: d3.mean(points, d => d.y),
                features: this.calculateClusterFeatures(points)
            };
        });

        // Glyph dimensions
        const glyphWidth = 80;
        const glyphHeight = 100;
        const barWidth = 10;
        const featureNames = Object.keys(this.data.points[0].features);

        // Create glyphs
        const glyphs = this.g.selectAll('.glyph')
            .data(centroids)
            .enter()
            .append('g')
            .attr('class', 'glyph')
            .attr('transform', d => 
                `translate(${this.xScale(d.x) - glyphWidth/2},${this.yScale(d.y) - glyphHeight/2})`);

        // Add glyph background
        glyphs.append('rect')
            .attr('width', glyphWidth)
            .attr('height', glyphHeight)
            .attr('fill', 'white')
            .attr('stroke', d => colors[d.cluster])
            .attr('rx', 5)
            .attr('opacity', 0.9);

        // Add bars for each feature
        featureNames.forEach((feature, i) => {
            glyphs.append('rect')
                .attr('x', i * (barWidth + 5) + 10)
                .attr('y', d => {
                    const value = d.features[feature];
                    return value >= 0 ? 
                        glyphHeight/2 - (value/100 * glyphHeight/2) : 
                        glyphHeight/2;
                })
                .attr('width', barWidth)
                .attr('height', d => {
                    const value = d.features[feature];
                    return Math.abs(value/100 * glyphHeight/2);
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
}

function initDimCompare(datasetId) {
    const viz = new DimCompare('#vizContainer');
    let isInitialVisualization = true;
    
    // Auto-detect clusters checkbox handler
    d3.select('#autoDetectClusters').on('change', function() {
        const isAutoDetect = d3.select(this).property('checked');
        const clusterInput = d3.select('#nClusters');
        
        if (isAutoDetect) {
            // Temporarily disable the input while detecting
            clusterInput.property('disabled', true);
            if (!isInitialVisualization) {
                updateVisualization(false);
            }
        } else {
            clusterInput.property('disabled', false);
        }
    });
    
    // Number of clusters input handler
    d3.select('#nClusters').on('change', () => {
        if (!isInitialVisualization) {
            updateVisualization(false);
        }
    });
    
    // View mode handler
    d3.select('#viewMode').on('change', () => {
        if (!isInitialVisualization) {
            viz.render();
        }
    });
    
    // Feature selection handler
    const featureCheckboxes = document.querySelectorAll('input[name="features"]');
    featureCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', () => {
            if (!isInitialVisualization) {
                const selectedCount = document.querySelectorAll('input[name="features"]:checked').length;
                // Update button state based on selection
                const vizButton = document.getElementById('vizButton');
                vizButton.disabled = selectedCount < 3 || selectedCount > 5;
                vizButton.classList.toggle('opacity-50', vizButton.disabled);
            }
        });
    });

    // Visualization button handler
    document.getElementById('vizButton').addEventListener('click', () => {
        const result = updateVisualization(true);
        if (result) {
            isInitialVisualization = false;
            updateButtonText();
        }
    });
    
    function updateButtonText() {
        const button = document.getElementById('vizButton');
        button.textContent = isInitialVisualization ? 'Visualize Data' : 'Update Visualization';
    }
    
    function updateVisualization(checkFeatures = true) {
        const selectedFeatures = Array.from(document.querySelectorAll('input[name="features"]:checked'))
            .map(cb => cb.value);
            
        // Only check feature count if checkFeatures is true (i.e., when button is clicked)
        if (checkFeatures && (selectedFeatures.length < 3 || selectedFeatures.length > 5)) {
            alert('Please select 3-5 features for the glyphs');
            return false;
        }
        
        const method = d3.select('#dimMethod').property('value');
        const isAutoDetect = d3.select('#autoDetectClusters').property('checked');
        const nClusters = isAutoDetect ? null : parseInt(d3.select('#nClusters').property('value'));
        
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
            if (data.error) {
                throw new Error(data.error);
            }
            
            if (isAutoDetect && data.detected_clusters) {
                // Update the input with detected number
                d3.select('#nClusters')
                    .property('value', data.detected_clusters)
                    .property('disabled', false);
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
        
        return true;
    }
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