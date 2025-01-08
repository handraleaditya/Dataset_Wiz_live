// Color scheme for clusters
const colors = d3.schemeTableau10;

// Main visualization class
class DimCompare {

    constructor(container) {
        this.container = d3.select(container);
        this.width = this.container.node().getBoundingClientRect().width;
        this.height = this.container.node().getBoundingClientRect().height;
        this.margin = {top: 20, right: 20, bottom: 30, left: 40};
        
        this.initZoom();
        this.initSVG();
        this.initTooltip();
        this.initAxes();

        // Add event listeners for visualization toggles
        d3.select('#showGlyphs').on('change', () => {
            this.render();
        });

        d3.select('#showHulls').on('change', () => {
            this.render();
        });
    }

    initAxes() {
        // Initialize axis generators
        this.xAxis = d3.axisBottom();
        this.yAxis = d3.axisLeft();
    }
    
    initZoom() {
        this.zoom = d3.zoom()
            .scaleExtent([0.5, 5])
            .on('zoom', (event) => {
                this.g.attr('transform', event.transform);
                
                // Update axes with zoomed scale
                this.gx.call(this.xAxis.scale(event.transform.rescaleX(this.xScale)));
                this.gy.call(this.yAxis.scale(event.transform.rescaleY(this.yScale)));
                
                // Update points and glyphs with new scale
                this.updateScaledElements(event.transform);
            });
    }
    initSVG() {
        // Clear any existing SVG
        this.container.selectAll('svg').remove();
        
        this.svg = this.container.append('svg')
            .attr('width', this.width)
            .attr('height', this.height)
            .call(this.zoom);
            
        // Create the main group for plotting
        this.g = this.svg.append('g')
            .attr('transform', `translate(${this.margin.left},${this.margin.top})`);
            
        // Create groups for axes
        this.gx = this.svg.append('g')
            .attr('class', 'x-axis')
            .attr('transform', `translate(${this.margin.left},${this.height - this.margin.bottom})`);
            
        this.gy = this.svg.append('g')
            .attr('class', 'y-axis')
            .attr('transform', `translate(${this.margin.left},${this.margin.top})`);
    }
    
    // Update the zoom handling to properly transform glyphs
    updateScaledElements(transform) {
        // Update points
        this.g.selectAll('.point')
            .attr('r', 4 / transform.k)
            .attr('stroke-width', 1 / transform.k);

        // Calculate opacity based on zoom level
        const opacityScale = d3.scaleLinear()
            .domain([2, 3]) // Start fading at 1.5x zoom, fully transparent at 2.5x
            .range([1, 0])
            .clamp(true);
        
        // Update glyphs with zoom-dependent opacity
        this.g.selectAll('.glyph')
            .style('opacity', opacityScale(transform.k))
            .attr('transform', d => {
                const glyphWidth = 120;
                const glyphHeight = 120;
                
                // Get the current scaled coordinates
                const scaledX = this.xScale(d.x);
                const scaledY = this.yScale(d.y);
                
                // Use moderate scaling that caps earlier
                const scaleFactor = Math.max(0.5, Math.min(1.2, transform.k));
                const scaledWidth = glyphWidth * scaleFactor;
                const scaledHeight = glyphHeight * scaleFactor;
                
                // Center the glyph and scale all elements
                return `translate(${scaledX - (scaledWidth/2)},${scaledY - (scaledHeight/2)}) scale(${scaleFactor})`;
            });

        // Update stroke widths
        this.g.selectAll('.glyph rect')
            .attr('stroke-width', 1 / Math.max(0.5, Math.min(1.2, transform.k)));
    }
                        
    
    initTooltip() {
        // Remove any existing tooltip
        this.container.selectAll('.tooltip').remove();
        this.tooltip = this.container.append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0)
            .style('position', 'absolute')
            .style('background-color', 'rgba(0, 0, 0, 0.8)')
            .style('color', 'white')
            .style('padding', '8px')
            .style('border-radius', '4px')
            .style('font-size', '12px')
            .style('pointer-events', 'none')
            .style('z-index', '10');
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
            
        // Update axis generators with new scales
        this.xAxis.scale(this.xScale);
        this.yAxis.scale(this.yScale);
    }
    
    render() {
        const viewMode = d3.select('#viewMode').property('value');
        
        // Clear previous rendering
        this.g.selectAll('*').remove();
        
        // Add axes
        this.gx.call(this.xAxis);
        this.gy.call(this.yAxis);
        
        // Draw hulls first if enabled
        if (d3.select('#showHulls').property('checked')) {
            this.renderHulls();
        }
        
        if (viewMode === 'scatter') {
            this.renderScatter();
        } else {
            this.renderDensity();
        }
        
        if (d3.select('#showGlyphs').property('checked')) {
            this.renderGlyphs();
        }
    }

    renderHulls() {
        // Group points by cluster
        const clusters = d3.group(this.data.points, d => d.cluster);
        
        // Create hull generator
        const hull = d3.polygonHull;
        
        // Draw hull for each cluster
        clusters.forEach((points, cluster) => {
            // Get points coordinates
            const hullPoints = points.map(d => [
                this.xScale(d.x),
                this.yScale(d.y)
            ]);
            
            // Generate hull path
            const hullData = hull(hullPoints);
            
            if (hullData) {
                // Draw hull
                this.g.append('path')
                    .attr('d', `M${hullData.join('L')}Z`)
                    .attr('fill', colors[cluster])
                    .attr('fill-opacity', 0.1)
                    .attr('stroke', colors[cluster])
                    .attr('stroke-width', 1)
                    .attr('stroke-linejoin', 'round');
            }
        });
    }

    addZoomControls() {
        const controlsContainer = this.container
            .append('div')
            .attr('class', 'zoom-controls')
            .style('position', 'absolute')
            .style('bottom', '10px')         // Position at bottom
            .style('left', '50%')            // Center horizontally
            .style('transform', 'translateX(-50%)')  // Center adjust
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
            .text('−')  // Using proper minus sign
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
            });
    }

    renderGlyphs() {
        // Clear existing glyphs
        this.g.selectAll('.glyph').remove();
        
        // Group points by cluster and calculate centroids
        const clusters = d3.group(this.data.points, d => d.cluster);
        const centroids = Array.from(clusters, ([cluster, points]) => {
            return {
                cluster: parseInt(cluster),
                x: d3.mean(points, d => d.x),
                y: d3.mean(points, d => d.y),
                features: this.calculateClusterFeatures(points),
                size: points.length
            };
        });

        const glyphWidth = 120;
        const glyphHeight = 120;
        const barWidth = 6;
        const maxBarLength = 20;

        const glyphs = this.g.selectAll('.glyph')
            .data(centroids)
            .enter()
            .append('g')
            .attr('class', 'glyph')
            .attr('transform', d => {
                const x = this.xScale(d.x) - glyphWidth/2;
                const y = this.yScale(d.y) - glyphHeight/2;
                return `translate(${x},${y})`;
            });

        // Add background
        glyphs.append('rect')
            .attr('width', glyphWidth)
            .attr('height', glyphHeight)
            .attr('fill', 'white')
            .attr('opacity', 0.85)
            .attr('rx', 4)
            .attr('stroke', d => colors[d.cluster])
            .attr('stroke-opacity', 0.3)
            .attr('stroke-width', 1);

        const featureNames = Object.keys(this.data.points[0].features);
        const centerY = glyphHeight / 2;

        // Reference line
        glyphs.append('line')
            .attr('x1', glyphWidth * 0.15)
            .attr('x2', glyphWidth * 0.85)
            .attr('y1', centerY)
            .attr('y2', centerY)
            .attr('stroke', '#ccc')
            .attr('stroke-width', 1);

        // Add feature bars and labels
        featureNames.forEach((feature, i) => {
            const featureGroup = glyphs.append('g')
                .attr('class', `feature-${i}`);

            featureGroup.each(function(d) {
                const g = d3.select(this);
                const value = d.features[feature];
                const isPositive = value >= 0;
                const clusterColor = colors[d.cluster];
                const centerX = glyphWidth * (0.25 + (i * 0.13));
                
                const barLength = Math.abs(value) / 100 * maxBarLength;

                // Draw bar
                const bar = g.append('rect')
                    .attr('x', centerX - barWidth/2)
                    .attr('y', isPositive ? centerY - barLength : centerY)
                    .attr('width', barWidth)
                    .attr('height', barLength)
                    .attr('fill', clusterColor)
                    .attr('opacity', 0.8)
                    .style('cursor', 'pointer');

                // Add feature label
                g.append('text')
                    .attr('class', 'glyph-text feature-label')
                    .attr('x', centerX)
                    .attr('y', centerY + maxBarLength + 10)
                    .attr('text-anchor', 'middle')
                    .attr('font-size', '8px')
                    .attr('fill', '#333')
                    .style('writing-mode', 'vertical-rl')
                    .text(feature);

                // Add value tooltip
                const tooltip = g.append('text')
                    .attr('class', 'glyph-text value-tooltip')
                    .attr('x', centerX)
                    .attr('y', isPositive ? centerY - barLength - 3 : centerY + barLength + 10)
                    .attr('text-anchor', 'middle')
                    .attr('font-size', '8px')
                    .attr('fill', '#333')
                    .attr('font-weight', 'bold')
                    .text(`${value >= 0 ? '+' : ''}${value.toFixed(0)}%`)
                    .style('opacity', 0);

                // Add hover interactions
                bar.on('mouseover', () => {
                    tooltip.style('opacity', 1);
                    bar.attr('opacity', 1);
                })
                .on('mouseout', () => {
                    tooltip.style('opacity', 0);
                    bar.attr('opacity', 0.8);
                });
            });
        });

        // Add cluster size label
        glyphs.append('text')
            .attr('class', 'glyph-text size-label')
            .attr('x', glyphWidth/2)
            .attr('y', glyphHeight - 5)
            .attr('text-anchor', 'middle')
            .attr('font-size', '8px')
            .attr('fill', '#333')
            .text(d => `n=${d.size}`);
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
            // Get relative mouse position within the SVG
            const svgPoint = this.svg.node().createSVGPoint();
            svgPoint.x = event.clientX;
            svgPoint.y = event.clientY;
            const point = svgPoint.matrixTransform(this.svg.node().getScreenCTM().inverse());

            // Create tooltip content
            let tooltipContent = Object.entries(d.features)
                .map(([key, value]) => `${key}: ${value.toFixed(2)}`)
                .join('<br/>');
            
            // Show and position tooltip
            this.tooltip
                .style('opacity', 0.9)
                .html(tooltipContent)
                .style('left', (point.x + this.margin.left + 10) + 'px')
                .style('top', (point.y + this.margin.top - 10) + 'px');
        })
        .on('mouseout', () => {
            this.tooltip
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

    d3.select('#showGlyphs').on('change', () => {
        if (!isInitialVisualization) {
            viz.render();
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

    viz.addZoomControls();  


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