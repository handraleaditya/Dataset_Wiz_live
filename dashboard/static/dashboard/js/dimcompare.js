// Color scheme for clusters
const colors = d3.schemeTableau10;

// Add this at the top of the file with other constants
const metricColors = {
    'Silhouette': '#ff6b6b',  // Red
    'Calinski': '#4ecdc4',    // Teal
    'Davies': '#ffd93d',      // Yellow
    'S-Dbw': '#95a5a6'        // Gray (was Dunn)
};

// Main visualization class
class DimCompare {

    constructor(container, controlsPrefix) {
        this.container = d3.select(container);
        this.controlsPrefix = controlsPrefix; // '1' or '2'
        // Get the container dimensions
        const bbox = this.container.node().getBoundingClientRect();
        this.width = Math.max(bbox.width, 800);  // Minimum width
        this.height = Math.max(bbox.height, 600); // Minimum height
        
        this.margin = {top: 10, right: 10, bottom: 30, left: 40};  // Reduced margins
        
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

        // Initialize metrics visualization in the correct container
        this.metricsContainer = d3.select(`#metricsViz${this.controlsPrefix}`);
        this.initMetricsViz();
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
        
        glyphs.each(function(d) {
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
            glyph.attr('transform', `translate(${centroidX - (glyphWidth/2)}, ${centroidY - (glyphHeight/2)}) scale(${scaleFactor})`);
            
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
                    d3.color(colors[cluster]).copy({opacity: 0.0}),  // Transparent
                    d3.color(colors[cluster]).copy({opacity: 0.4})   // Semi-opaque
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
                .attr('stroke', colors[cluster])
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
            });
    }

    renderGlyphs() {
        if (!this.data || !this.data.points) return;

        const glyphWidth = 100;
        const glyphHeight = 130;  // Increased from 100 to 130
        const maxBarLength = glyphHeight * 0.25;  // Adjusted proportion for bars
        const barWidth = 8;
        const arrowSize = 4;

        const centroids = this.calculateCentroids();
        const colors = d3.schemeTableau10;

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

        // Add cluster size label at the top
        glyphs.append('text')
            .attr('class', 'glyph-text size-label')
            .attr('x', glyphWidth/2)
            .attr('y', 15)
            .attr('text-anchor', 'middle')
            .attr('font-size', '8px')
            .attr('fill', '#333')
            .text(d => `n=${d.size}`);

        const centerY = glyphHeight * 0.45;  // Adjusted center point

        // Reference line
        glyphs.append('line')
            .attr('x1', glyphWidth * 0.15)
            .attr('x2', glyphWidth * 0.85)
            .attr('y1', centerY)
            .attr('y2', centerY)
            .attr('stroke', '#ccc')
            .attr('stroke-width', 1);

        // Add 'avg' label
        glyphs.append('text')
            .attr('x', glyphWidth * 0.15)
            .attr('y', centerY)
            .attr('text-anchor', 'end')
            .attr('dominant-baseline', 'middle')
            .attr('font-size', '8px')
            .attr('fill', '#666')
            .text('avg');

        // Add feature bars and labels
        glyphs.each(function(d) {
            const g = d3.select(this);

            // Draw feature bars
            Object.entries(d.features).forEach(([feature, value], i) => {
                const isPositive = value >= 0;
                const rawBarLength = Math.abs(value) / 100 * maxBarLength;
                const exceedsLimit = rawBarLength > maxBarLength;
                const barLength = exceedsLimit ? maxBarLength : rawBarLength;

                const centerX = glyphWidth * (0.25 + (i * 0.13));
                
                // Draw bar
                const bar = g.append('rect')
                    .attr('x', centerX - barWidth/2)
                    .attr('y', isPositive ? centerY - barLength : centerY)
                    .attr('width', barWidth)
                    .attr('height', barLength)
                    .attr('fill', colors[d.cluster])
                    .attr('opacity', 0.8)
                    .style('cursor', 'pointer');

                // Add arrow cap if value exceeds limit
                if (exceedsLimit) {
                    const arrowY = isPositive ? centerY - barLength - arrowSize : centerY + barLength + arrowSize;
                    const arrowPoints = isPositive ? 
                        `${centerX-arrowSize},${arrowY + arrowSize} ${centerX},${arrowY} ${centerX+arrowSize},${arrowY + arrowSize}` :
                        `${centerX-arrowSize},${arrowY - arrowSize} ${centerX},${arrowY} ${centerX+arrowSize},${arrowY - arrowSize}`;
                    
                    g.append('polygon')
                        .attr('points', arrowPoints)
                        .attr('fill', colors[d.cluster])
                        .attr('opacity', 0.8);
                }

                // Add feature label with adjusted y position
                g.append('text')
                    .attr('class', 'glyph-text feature-label')
                    .attr('x', centerX)
                    .attr('y', glyphHeight - 25)  // Changed from glyphHeight - 15
                    .attr('text-anchor', 'middle')
                    .attr('font-size', '8px')
                    .attr('fill', '#333')
                    .style('writing-mode', 'vertical-rl')
                    .text(feature);

                // Add value tooltip
                const tooltip = g.append('text')
                    .attr('class', 'glyph-text value-tooltip')
                    .attr('x', centerX)
                    .attr('y', isPositive ? 
                        centerY - barLength - (exceedsLimit ? arrowSize * 3 : 3) : 
                        centerY + barLength + (exceedsLimit ? arrowSize * 3 : 10))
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

        // Add click handlers
        glyphs.style('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                console.log('Glyph clicked:', d);
                this.toggleDetailedGlyph(d);
            });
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
        const centerY = height/2;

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
            rect.setAttribute('stroke', colors[glyphData.cluster]);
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
                bar.setAttribute('x', x - barWidth/2);
                bar.setAttribute('y', isPositive ? centerY - barLength : centerY);
                bar.setAttribute('width', barWidth);
                bar.setAttribute('height', barLength);
                bar.setAttribute('fill', colors[glyphData.cluster]);
                bar.setAttribute('opacity', '0.8');
                g.appendChild(bar);

                // Add arrow cap if value exceeds limit
                if (exceedsLimit) {
                    const arrowY = isPositive ? centerY - barLength - arrowSize : centerY + barLength + arrowSize;
                    const arrowPoints = isPositive ? 
                        `${x-arrowSize},${arrowY + arrowSize} ${x},${arrowY} ${x+arrowSize},${arrowY + arrowSize}` :
                        `${x-arrowSize},${arrowY - arrowSize} ${x},${arrowY} ${x+arrowSize},${arrowY - arrowSize}`;
                    
                    const arrow = document.createElementNS(svgNS, "polygon");
                    arrow.setAttribute('points', arrowPoints);
                    arrow.setAttribute('fill', colors[glyphData.cluster]);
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
            .attr('fill', d => d3.schemeTableau10[d.cluster % 10])
            .style('opacity', 0.7)
            .on('mouseover', (event, d) => {
                // Get the current zoom transform
                const transform = d3.zoomTransform(this.svg.node());
                
                // Highlight the point with a size relative to the zoom level
                d3.select(event.target)
                    .classed('highlighted', true)
                    .attr('r', 6 / Math.sqrt(transform.k))
                    .attr('stroke-width', 2 / transform.k)
                    .raise();

                this.tooltip
                    .style('opacity', 1)
                    .html(this.formatTooltipContent(d))
                    .style('left', (event.pageX + 10) + 'px')
                    .style('top', (event.pageY - 10) + 'px');
            })
            .on('mouseout', (event, d) => {
                // Get the current zoom transform
                const transform = d3.zoomTransform(this.svg.node());
                
                // Reset to normal size based on current zoom level
                d3.select(event.target)
                    .classed('highlighted', false)
                    .attr('r', 3 / Math.sqrt(transform.k))
                    .attr('stroke-width', 1 / transform.k);

                this.tooltip
                    .style('opacity', 0);
            });
    }

    formatTooltipContent(d) {
        let content = `<div class="font-bold mb-1">Cluster ${d.cluster}</div>`;
        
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
        const metricData = [
            { 
                name: 'Silhouette', 
                raw: metrics.silhouette || 0,
                value: (metrics.silhouette + 1) / 2,
                description: 'Measures how similar points are to their own cluster compared to other clusters'
            },
            { 
                name: 'Calinski', 
                raw: metrics.calinski_normalized * 10000,
                value: metrics.calinski_normalized || 0,
                description: 'Ratio of between-cluster to within-cluster dispersion'
            },
            { 
                name: 'Davies', 
                raw: metrics.davies_normalized * 2,
                value: 1 - (metrics.davies_normalized || 0),
                description: 'Average similarity ratio of each cluster to its most similar cluster'
            },
            { 
                name: 'S-Dbw', 
                raw: (1 - metrics.sdbw_normalized) * 2,
                value: metrics.sdbw_normalized || 0,
                description: 'Measures both compactness and separation of clusters'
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
            .attr('fill', d => metricColors[d.name])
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
            .text('Higher values indicate better clustering (Davies-Bouldin and S-Dbw inverted)');

        // Update tooltip to show both raw and normalized values
        bars.append('rect')
            .attr('x', d => xScale(d.name))
            .attr('y', d => yScale(d.value))
            .attr('width', xScale.bandwidth())
            .attr('height', d => height + margin.top - yScale(d.value))
            .attr('fill', d => metricColors[d.name])
            .attr('opacity', 0.8)
            .on('mouseover', function(event, d) {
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
            .on('mouseout', function(event, d) {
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

    let dimcompareViz1 = null;
let dimcompareViz2 = null;

document.addEventListener('DOMContentLoaded', function() {
    // Initialize both visualizations
    dimcompareViz1 = new DimCompare('#vizContainer1');
    dimcompareViz2 = new DimCompare('#vizContainer2');

    // Initialize with different methods
    initDimCompare(datasetId, dimcompareViz1, '#dimMethod1');
    initDimCompare(datasetId, dimcompareViz2, '#dimMethod2');

    // Add event listeners for method changes
    document.getElementById('dimMethod1').addEventListener('change', function() {
        updateVisualization(dimcompareViz1, this.value);
    });

    document.getElementById('dimMethod2').addEventListener('change', function() {
        updateVisualization(dimcompareViz2, this.value);
    });

    // Link cluster selections between views
    dimcompareViz1.onClusterSelect = (cluster) => {
        dimcompareViz2.highlightCluster(cluster);
    };

    dimcompareViz2.onClusterSelect = (cluster) => {
        dimcompareViz1.highlightCluster(cluster);
    };
});
    
    function updateVisualization(viz, method) {
        const selectedFeatures = Array.from(document.querySelectorAll('input[name="features"]:checked'))
            .map(cb => cb.value);
        
        if (selectedFeatures.length < 3 || selectedFeatures.length > 5) {
            alert('Please select 3-5 features for the visualization');
            return false;
        }
    
        const nClusters = parseInt(document.getElementById('nClusters').value);
        const autoDetect = document.getElementById('autoDetectClusters').checked;
    
        // Show loading indicator
        document.getElementById('loadingIndicator').classList.remove('hidden');
    
        // Make API request
        fetch(`/api/dimcompare/${datasetId}/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify({
                method: method,
                features: selectedFeatures,
                n_clusters: nClusters,
                auto_detect: autoDetect
            })
        })
        .then(response => response.json())
        .then(data => {
            viz.updateData(data);
            document.getElementById('loadingIndicator').classList.add('hidden');
        })
        .catch(error => {
            console.error('Error:', error);
            document.getElementById('loadingIndicator').classList.add('hidden');
            alert('An error occurred while updating the visualization');
        });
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