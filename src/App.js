import React, { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './Dashboard.css';

// Utility function for least squares regression
const calculateLeastSquares = (data) => {
	const n = data.length;
	const sumX = d3.sum(data, d => d[0]);
	const sumY = d3.sum(data, d => d[1]);
	const sumXY = d3.sum(data, d => d[0] * d[1]);
	const sumXX = d3.sum(data, d => d[0] * d[0]);
	
	const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
	const intercept = (sumY - slope * sumX) / n;
	
	return { slope, intercept };
};

// Sample network data representing different recursive patterns
const generateLinearNetwork = (n, name) => ({
	nodes: Array.from({length: n}, (_, i) => ({
		id: i,
		depth: i,
		name: `${name}(${n-i})`,
		type: 'function'
	})),
	links: [
		...Array.from({length: n-1}, (_, i) => ({
			source: i, target: i+1, type: 'call'
		})),
		...Array.from({length: n-1}, (_, i) => ({
			source: i+1, target: i, type: 'return'
		}))
	]
});

const generateBinaryNetwork = (depth, simplified = false) => {
	const nodes = [];
	const links = [];
	
	// Generate binary tree structure (simplified for visualization)
	const maxNodes = simplified ? Math.min(30, Math.pow(2, depth) - 1) : Math.min(50, Math.pow(2, depth) - 1);
	
	// Create nodes first
	for (let i = 0; i < maxNodes; i++) {
		const level = Math.floor(Math.log2(i + 1));
		nodes.push({
			id: i,
			depth: level,
			name: `fib(${Math.max(0, depth - level)})`,
			type: 'function'
		});
	}
	
	// Create links between existing nodes only
	for (let i = 0; i < nodes.length; i++) {
		const leftChild = 2 * i + 1;
		const rightChild = 2 * i + 2;
		
		// Add links to left child if it exists
		if (leftChild < nodes.length) {
			links.push({source: i, target: leftChild, type: 'call'});
			links.push({source: leftChild, target: i, type: 'return'});
		}
		
		// Add links to right child if it exists
		if (rightChild < nodes.length) {
			links.push({source: i, target: rightChild, type: 'call'});
			links.push({source: rightChild, target: i, type: 'return'});
		}
	}
	
	return { nodes, links };
};

const generateDivideConquerNetwork = (size, name) => {
	const nodes = [];
	const links = [];
	
	// Simplified divide-and-conquer structure
	const levels = Math.min(5, Math.ceil(Math.log2(size))); // Limit levels for visualization
	const maxNodes = 20; // Limit total nodes
	
	let nodeId = 0;
	const nodesByLevel = [];
	
	// Create nodes level by level
	for (let level = 0; level < levels && nodeId < maxNodes; level++) {
		const nodesInLevel = Math.min(Math.pow(2, level), maxNodes - nodeId);
		nodesByLevel[level] = [];
		
		for (let i = 0; i < nodesInLevel; i++) {
			nodes.push({
				id: nodeId,
				depth: level,
				name: `${name}(${Math.floor(size / Math.pow(2, level))})`,
				type: 'function'
			});
			nodesByLevel[level].push(nodeId);
			nodeId++;
		}
	}
	
	// Create links between levels
	for (let level = 0; level < nodesByLevel.length - 1; level++) {
		const currentLevel = nodesByLevel[level];
		const nextLevel = nodesByLevel[level + 1];
		
		for (let i = 0; i < currentLevel.length; i++) {
			const parentId = currentLevel[i];
			
			// Each parent connects to up to 2 children in the next level
			const leftChildIndex = i * 2;
			const rightChildIndex = i * 2 + 1;
			
			if (leftChildIndex < nextLevel.length) {
				const leftChildId = nextLevel[leftChildIndex];
				links.push({source: parentId, target: leftChildId, type: 'call'});
				links.push({source: leftChildId, target: parentId, type: 'return'});
			}
			
			if (rightChildIndex < nextLevel.length) {
				const rightChildId = nextLevel[rightChildIndex];
				links.push({source: parentId, target: rightChildId, type: 'call'});
				links.push({source: rightChildId, target: parentId, type: 'return'});
			}
		}
	}
	
	return { nodes, links };
};

const networkData = {
	'factorial-10': {
		title: 'Factorial Network (n=10)',
		nodes: 10, edges: 18, diameter: 9, branching: 1.0, time: '0.008ms',
		type: 'linear',
		graph: generateLinearNetwork(10, 'fact')
	},
	'factorial-20': {
		title: 'Factorial Network (n=20)',
		nodes: 20, edges: 38, diameter: 19, branching: 1.0, time: '0.016ms',
		type: 'linear',
		graph: generateLinearNetwork(15, 'fact') // Simplified for display
	},
	'fibonacci-8': {
		title: 'Fibonacci Network (n=8)',
		nodes: 67, edges: 132, diameter: 7, branching: 2.0, time: '0.12ms',
		type: 'binary',
		graph: generateBinaryNetwork(6)
	},
	'fibonacci-12': {
		title: 'Fibonacci Network (n=12)',
		nodes: 465, edges: 928, diameter: 11, branching: 2.0, time: '0.89ms',
		type: 'binary',
		graph: generateBinaryNetwork(7, true)
	},
	'quicksort-50': {
		title: 'Quicksort Network (n=50)',
		nodes: 15, edges: 28, diameter: 6, branching: 1.8, time: '0.14ms',
		type: 'divide-conquer',
		graph: generateDivideConquerNetwork(50, 'qsort')
	},
	'quicksort-100': {
		title: 'Quicksort Network (n=100)',
		nodes: 21, edges: 40, diameter: 7, branching: 1.9, time: '0.21ms',
		type: 'divide-conquer',
		graph: generateDivideConquerNetwork(100, 'qsort')
	},
	'mergesort-50': {
		title: 'Mergesort Network (n=50)',
		nodes: 13, edges: 24, diameter: 6, branching: 2.0, time: '0.18ms',
		type: 'divide-conquer',
		graph: generateDivideConquerNetwork(50, 'merge')
	},
	'mergesort-100': {
		title: 'Mergesort Network (n=100)',
		nodes: 15, edges: 28, diameter: 7, branching: 2.0, time: '0.29ms',
		type: 'divide-conquer',
		graph: generateDivideConquerNetwork(100, 'merge')
	},
	'binary-search': {
		title: 'Binary Search Network (n=1000)',
		nodes: 10, edges: 18, diameter: 9, branching: 1.0, time: '0.002ms',
		type: 'linear',
		graph: generateLinearNetwork(10, 'bsearch')
	}
};

// Correlation data for visualization
const correlationData = {
	factorial: {
		actual: [0.007, 0.008, 0.009, 0.010, 0.011],
		predicted: [0.0057, 0.0064, 0.0070, 0.0078, 0.0085],
		r: 0.992,
		mape: 20.6
	},
	fibonacci: {
		actual: [0.5, 0.8, 1.2, 1.8, 2.9],
		predicted: [0.48, 0.82, 1.18, 1.76, 2.87],
		r: 1.000,
		mape: 7.1
	},
	quicksort: {
		actual: [0.10, 0.14, 0.18, 0.22, 0.27],
		predicted: [0.11, 0.14, 0.17, 0.20, 0.21],
		r: 0.991,
		mape: 16.3
	},
	mergesort: {
		actual: [0.20, 0.25, 0.30, 0.35, 0.40],
		predicted: [0.18, 0.22, 0.29, 0.36, 0.36],
		r: 1.000,
		mape: 12.2
	},
	'binary-search': {
		actual: [0.0019, 0.0020, 0.0022, 0.0023],
		predicted: [0.0018, 0.0019, 0.0022, 0.0023],
		r: 0.943,
		mape: 3.5
	}
};

// NetworkVisualization Component
const NetworkVisualization = ({ selectedNetwork }) => {
	const svgRef = useRef();
	const simulationRef = useRef();
	const zoomRef = useRef();
	
	useEffect(() => {
		if (!selectedNetwork || !networkData[selectedNetwork]) return;
		
		// Stop and clean up previous simulation
		if (simulationRef.current) {
			simulationRef.current.stop();
			simulationRef.current = null;
		}
		
		const svg = d3.select(svgRef.current);
		svg.selectAll("*").remove();
		
		const data = networkData[selectedNetwork].graph;
		const width = 1200;  // Larger virtual space
		const height = 600;   // Larger virtual space
		const scale = 0.7;    // Scale factor to shrink network relative to container
		
		svg.attr("viewBox", `0 0 ${width} ${height}`);
		
		// Create zoom behavior (adjusted for larger virtual space)
		const zoom = d3.zoom()
			.scaleExtent([0.2, 2])
			.on("zoom", (event) => {
				container.attr("transform", event.transform);
			});
		
		zoomRef.current = zoom;
		svg.call(zoom);
		
		// Create main container for all elements
		const container = svg.append("g").attr("class", "zoom-container");
		
		// Deep clone the data to avoid mutation issues
		const nodes = data.nodes.map(n => ({ ...n }));
		const links = data.links.map(l => ({ ...l }));
		
		// Validate links - ensure all source/target references exist
		const nodeIds = new Set(nodes.map(n => n.id));
		const validLinks = links.filter(link => 
			nodeIds.has(link.source) && nodeIds.has(link.target)
		);
		
		console.log(`Network ${selectedNetwork}: ${nodes.length} nodes, ${validLinks.length} valid links`);
		
		// Pre-position nodes by depth with more compact spacing
		const maxDepth = Math.max(...nodes.map(n => n.depth || 0));
		nodes.forEach(node => {
			const depth = node.depth || 0;
			const nodesAtDepth = nodes.filter(n => (n.depth || 0) === depth);
			const indexAtDepth = nodesAtDepth.indexOf(node);
			
			// More compact initial arrangements
			if (networkData[selectedNetwork].type === 'linear') {
				// Linear arrangement - more compact horizontal spacing
				node.x = 200 + (depth * (width - 400) / Math.max(maxDepth, 1));
				node.y = height / 2 + (Math.random() - 0.5) * 60;
			} else if (networkData[selectedNetwork].type === 'binary') {
				// Tree-like arrangement - tighter spacing
				node.x = width / 2 + (indexAtDepth - nodesAtDepth.length / 2) * 80;
				node.y = 150 + depth * 60;
			} else {
				// Divide-and-conquer arrangement - more compact
				node.x = width / 2 + (indexAtDepth - nodesAtDepth.length / 2) * 100;
				node.y = 150 + depth * 70;
			}
		});
		
		// Create link group first
		const linkGroup = container.append("g").attr("class", "links");
		const nodeGroup = container.append("g").attr("class", "nodes");
		const labelGroup = container.append("g").attr("class", "labels");
		
		// Create force simulation with more compact spacing
		simulationRef.current = d3.forceSimulation(nodes)
			.force("link", d3.forceLink(validLinks).id(d => d.id).distance(60).strength(0.6)) // Reduced from 120 to 60
			.force("charge", d3.forceManyBody().strength(-400).distanceMax(200)) // Reduced repulsion
			.force("collision", d3.forceCollide().radius(25).strength(0.8)) // Smaller collision radius
			.force("center", d3.forceCenter(width / 2, height / 2).strength(0.1)) // Stronger centering
			.force("x", d3.forceX(d => d.x).strength(0.15)) // Stronger position maintenance
			.force("y", d3.forceY(d => d.y).strength(0.15))
			.alphaDecay(0.02); // Faster settling
		
		// Add links
		const link = linkGroup
			.selectAll("line")
			.data(validLinks)
			.enter().append("line")
			.attr("class", d => `link ${d.type}-edge`)
			.style("stroke", d => d.type === 'call' ? '#4299e1' : '#e53e3e')
			.style("stroke-width", d => d.type === 'call' ? 2 : 1)
			.style("stroke-dasharray", d => d.type === 'return' ? "5,5" : "0")
			.style("opacity", 0.8);
		
		// Add nodes (back to normal size for better visibility)
		const node = nodeGroup
			.selectAll("circle")
			.data(nodes)
			.enter().append("circle")
			.attr("r", 14)
			.style("fill", "#48bb78")
			.style("stroke", "#2d3748")
			.style("stroke-width", 2)
			.style("cursor", "grab")
			.call(d3.drag()
				.on("start", dragstarted)
				.on("drag", dragged)
				.on("end", dragended));
		
		// Add labels (readable size)
		const label = labelGroup
			.selectAll("text")
			.data(nodes)
			.enter().append("text")
			.style("font-size", "9px")
			.style("font-weight", "bold")
			.style("fill", "#1a202c")
			.style("text-anchor", "middle")
			.style("dominant-baseline", "central")
			.style("pointer-events", "none")
			.style("user-select", "none")
			.text(d => d.name);
		
		// Update positions on simulation tick
		simulationRef.current.on("tick", () => {
			// Tighter boundary constraints to keep network centered
			nodes.forEach(d => {
				d.x = Math.max(120, Math.min(width - 120, d.x));
				d.y = Math.max(100, Math.min(height - 100, d.y));
			});
			
			// Now both links and nodes use the same constrained positions
			link
				.attr("x1", d => d.source.x)
				.attr("y1", d => d.source.y)
				.attr("x2", d => d.target.x)
				.attr("y2", d => d.target.y);
			
			node
				.attr("cx", d => d.x)
				.attr("cy", d => d.y);
			
			label
				.attr("x", d => d.x)
				.attr("y", d => d.y);
		});
		
		// Drag functions
		function dragstarted(event) {
			if (!event.active) simulationRef.current.alphaTarget(0.3).restart();
			event.subject.fx = event.subject.x;
			event.subject.fy = event.subject.y;
			d3.select(this).style("cursor", "grabbing");
		}
		
		function dragged(event) {
			event.subject.fx = event.x;
			event.subject.fy = event.y;
		}
		
		function dragended(event) {
			if (!event.active) simulationRef.current.alphaTarget(0);
			event.subject.fx = null;
			event.subject.fy = null;
			d3.select(this).style("cursor", "grab");
		}
		
		// Add zoom controls info (positioned for larger space)
		svg.append("text")
			.attr("x", 15)
			.attr("y", height - 15)
			.style("font-size", "12px")
			.style("fill", "#718096")
			.style("pointer-events", "none")
			.text("Scroll to zoom, drag to pan");
		
		// Clean up function
		return () => {
			if (simulationRef.current) {
				simulationRef.current.stop();
			}
		};
		
	}, [selectedNetwork]);
	
	// Cleanup on unmount
	useEffect(() => {
		return () => {
			if (simulationRef.current) {
				simulationRef.current.stop();
			}
		};
	}, []);
	
	// Add reset zoom function
	const resetZoom = () => {
		if (zoomRef.current && svgRef.current) {
			d3.select(svgRef.current)
				.transition()
				.duration(750)
				.call(zoomRef.current.transform, d3.zoomIdentity);
		}
	};
	
	return (
		<div className="network-svg-container">
			<svg ref={svgRef} className="network-svg"></svg>
			<button
				onClick={resetZoom}
				className="reset-zoom-btn"
			>
				Reset Zoom
			</button>
			<div className="zoom-instructions">
				Scroll to zoom, drag to pan
			</div>
		</div>
	);
};

// CorrelationChart Component
const CorrelationChart = ({ algorithm, data }) => {
	const svgRef = useRef();
	
	useEffect(() => {
		if (!data) return;
		
		const svg = d3.select(svgRef.current);
		svg.selectAll("*").remove();
		
		const margin = { top: 20, right: 20, bottom: 40, left: 40 };
		const width = 280 - margin.left - margin.right;
		const height = 180 - margin.bottom - margin.top;
		
		const g = svg.append("g")
			.attr("transform", `translate(${margin.left},${margin.top})`);
		
		// Scales
		const xScale = d3.scaleLinear()
			.domain(d3.extent(data.actual))
			.range([0, width]);
		
		const yScale = d3.scaleLinear()
			.domain(d3.extent(data.predicted))
			.range([height, 0]);
		
		// Axes
		g.append("g")
			.attr("transform", `translate(0,${height})`)
			.call(d3.axisBottom(xScale).ticks(5));
		
		g.append("g")
			.call(d3.axisLeft(yScale).ticks(5));
		
		// Perfect line
		const perfectLine = d3.line()
			.x(d => xScale(d))
			.y(d => yScale(d));
		
		const domain = xScale.domain();
		g.append("path")
			.datum([domain[0], domain[1]])
			.attr("fill", "none")
			.attr("stroke", "#48bb78")
			.attr("stroke-width", 1)
			.attr("stroke-dasharray", "3,3")
			.attr("d", perfectLine);
		
		// Data points
		g.selectAll(".dot")
			.data(data.actual.map((d, i) => ({actual: d, predicted: data.predicted[i]})))
			.enter().append("circle")
			.attr("class", "dot")
			.attr("cx", d => xScale(d.actual))
			.attr("cy", d => yScale(d.predicted))
			.attr("r", 4)
			.style("fill", "#4299e1");
		
		// Trend line
		if (data.actual.length > 1) {
			const regression = calculateLeastSquares(
				data.actual.map((d, i) => [d, data.predicted[i]])
			);
			
			const trendLine = d3.line()
				.x(d => xScale(d[0]))
				.y(d => yScale(d[1]));
			
			g.append("path")
				.datum([[domain[0], regression.slope * domain[0] + regression.intercept],
						[domain[1], regression.slope * domain[1] + regression.intercept]])
				.attr("fill", "none")
				.attr("stroke", "#e53e3e")
				.attr("stroke-width", 2)
				.attr("stroke-dasharray", "5,5")
				.attr("d", trendLine);
		}
		
		// Labels
		g.append("text")
			.attr("transform", "rotate(-90)")
			.attr("y", 0 - margin.left)
			.attr("x", 0 - (height / 2))
			.attr("dy", "1em")
			.style("text-anchor", "middle")
			.style("font-size", "12px")
			.text("Predicted Time (ms)");
		
		g.append("text")
			.attr("transform", `translate(${width / 2}, ${height + margin.bottom})`)
			.style("text-anchor", "middle")
			.style("font-size", "12px")
			.text("Actual Time (ms)");
		
	}, [algorithm, data]);
	
	return <svg ref={svgRef} className="correlation-chart-svg"></svg>;
};

// OverlayChart Component - Shows all algorithms on one chart
const OverlayChart = ({ correlationData, viewMode = 'trend' }) => {
	const svgRef = useRef();
	
	// Color scheme for different algorithms
	const algorithmColors = {
		'factorial': '#e53e3e',
		'fibonacci': '#4299e1', 
		'quicksort': '#48bb78',
		'mergesort': '#9f7aea',
		'binary-search': '#ed8936'
	};
	
	useEffect(() => {
		if (!correlationData) return;
		
		const svg = d3.select(svgRef.current);
		svg.selectAll("*").remove();
		
		const margin = { top: 30, right: 150, bottom: 50, left: 60 };
		const width = 600 - margin.left - margin.right;
		const height = 400 - margin.bottom - margin.top;
		
		const g = svg.append("g")
			.attr("transform", `translate(${margin.left},${margin.top})`);
		
		// Collect all data points for scaling
		const allActual = [];
		const allPredicted = [];
		Object.values(correlationData).forEach(data => {
			allActual.push(...data.actual);
			allPredicted.push(...data.predicted);
		});
		
		// Scales
		const xScale = d3.scaleLinear()
			.domain(d3.extent(allActual))
			.range([0, width]);
		
		const yScale = d3.scaleLinear()
			.domain(d3.extent(allPredicted))
			.range([height, 0]);
		
		// Axes
		g.append("g")
			.attr("transform", `translate(0,${height})`)
			.call(d3.axisBottom(xScale).ticks(8));
		
		g.append("g")
			.call(d3.axisLeft(yScale).ticks(8));
		
		if (viewMode === 'accuracy') {
			// Perfect line (green dotted) - y=x line for accuracy mode
			const xDomain = xScale.domain();
			const yDomain = yScale.domain();
			const minVal = Math.max(xDomain[0], yDomain[0]);
			const maxVal = Math.min(xDomain[1], yDomain[1]);
			
			g.append("line")
				.attr("x1", xScale(minVal))
				.attr("y1", yScale(minVal))
				.attr("x2", xScale(maxVal))
				.attr("y2", yScale(maxVal))
				.attr("stroke", "#48bb78")
				.attr("stroke-width", 2)
				.attr("stroke-dasharray", "3,3");
		}
		
		// Plot each algorithm
		Object.entries(correlationData).forEach(([algorithm, data]) => {
			const color = algorithmColors[algorithm] || '#718096';
			
			// Data points
			g.selectAll(`.dot-${algorithm}`)
				.data(data.actual.map((d, i) => ({actual: d, predicted: data.predicted[i]})))
				.enter().append("circle")
				.attr("class", `dot-${algorithm}`)
				.attr("cx", d => xScale(d.actual))
				.attr("cy", d => yScale(d.predicted))
				.attr("r", 5)
				.style("fill", color)
				.style("fill-opacity", 0.7)
				.style("stroke", color)
				.style("stroke-width", 1);
			
			// Trend line
			if (data.actual.length > 1) {
				const regression = calculateLeastSquares(
					data.actual.map((d, i) => [d, data.predicted[i]])
				);
				
				const xDomain = xScale.domain();
				const trendLine = d3.line()
					.x(d => xScale(d[0]))
					.y(d => yScale(d[1]));
				
				g.append("path")
					.datum([[xDomain[0], regression.slope * xDomain[0] + regression.intercept],
							[xDomain[1], regression.slope * xDomain[1] + regression.intercept]])
					.attr("fill", "none")
					.attr("stroke", color)
					.attr("stroke-width", 2)
					.attr("stroke-dasharray", "5,5")
					.attr("d", trendLine);
			}
		});
		
		// Legend
		const legend = g.append("g")
			.attr("class", "legend")
			.attr("transform", `translate(${width + 20}, 20)`);
		
		Object.entries(correlationData).forEach(([algorithm, data], i) => {
			const color = algorithmColors[algorithm] || '#718096';
			const legendRow = legend.append("g")
				.attr("transform", `translate(0, ${i * 25})`);
			
			legendRow.append("circle")
				.attr("r", 5)
				.style("fill", color);
			
			legendRow.append("text")
				.attr("x", 15)
				.attr("y", 0)
				.attr("dy", "0.35em")
				.style("font-size", "12px")
				.style("text-transform", "capitalize")
				.text(`${algorithm.replace('-', ' ')} (r=${data.r.toFixed(3)})`);
		});
		
		// Labels
		g.append("text")
			.attr("transform", "rotate(-90)")
			.attr("y", 0 - margin.left)
			.attr("x", 0 - (height / 2))
			.attr("dy", "1em")
			.style("text-anchor", "middle")
			.style("font-size", "14px")
			.text("Predicted Time (ms)");
		
		g.append("text")
			.attr("transform", `translate(${width / 2}, ${height + margin.bottom - 10})`)
			.style("text-anchor", "middle")
			.style("font-size", "14px")
			.text("Actual Time (ms)");
		
		// Title
		g.append("text")
			.attr("x", width / 2)
			.attr("y", 0 - (margin.top / 2))
			.attr("text-anchor", "middle")
			.style("font-size", "16px")
			.style("font-weight", "bold")
			.text(`Algorithm Performance Overlay - ${viewMode === 'trend' ? 'Correlation Trends' : 'Prediction Accuracy'}`);
		
	}, [correlationData, viewMode]);
	
	return <svg ref={svgRef} width="100%" height="450"></svg>;
};
const RecursiveNetworkDashboard = () => {
	const [activeView, setActiveView] = useState('network-view');
	const [selectedNetwork, setSelectedNetwork] = useState('factorial-10');
	const [correlationViewMode, setCorrelationViewMode] = useState('trend'); // 'trend' or 'accuracy'
	const [correlationLayout, setCorrelationLayout] = useState('separate'); // 'separate' or 'overlay'
	
	const currentData = networkData[selectedNetwork];
	
	const views = [
		{ id: 'network-view', name: '📊 Network Structure', icon: '📊' },
		{ id: 'correlation-view', name: '📈 Correlation Results', icon: '📈' },
		{ id: 'metrics-view', name: '📉 Network Metrics', icon: '📉' },
		{ id: 'comparison-view', name: '🔄 Algorithm Comparison', icon: '🔄' }
	];
	
	const networkOptions = [
		{ value: 'factorial-10', label: 'Factorial (n=10)' },
		{ value: 'factorial-20', label: 'Factorial (n=20)' },
		{ value: 'fibonacci-8', label: 'Fibonacci (n=8)' },
		{ value: 'fibonacci-12', label: 'Fibonacci (n=12)' },
		{ value: 'quicksort-50', label: 'Quicksort (n=50)' },
		{ value: 'quicksort-100', label: 'Quicksort (n=100)' },
		{ value: 'mergesort-50', label: 'Mergesort (n=50)' },
		{ value: 'mergesort-100', label: 'Mergesort (n=100)' },
		{ value: 'binary-search', label: 'Binary Search (n=1000)' }
	];
	
	return (
		<div className="dashboard-container">
			{/* Main Content */}
			<div className="main-content">
				{/* Network Structure View */}
				{activeView === 'network-view' && (
					<div className="view">
						<h2>Network Structure Visualization</h2>
						
						{/* Network Info Panel */}
						<div className="network-info">
							<h4>{currentData?.title}</h4>
							<div className="network-metrics">
								<div className="metric">
									<div className="metric-value">{currentData?.nodes}</div>
									<div className="metric-label">Nodes</div>
								</div>
								<div className="metric">
									<div className="metric-value">{currentData?.edges}</div>
									<div className="metric-label">Edges</div>
								</div>
								<div className="metric">
									<div className="metric-value">{currentData?.diameter}</div>
									<div className="metric-label">Diameter</div>
								</div>
								<div className="metric">
									<div className="metric-value">{currentData?.branching}</div>
									<div className="metric-label">Branching Factor</div>
								</div>
								<div className="metric">
									<div className="metric-value">{currentData?.time}</div>
									<div className="metric-label">Execution Time</div>
								</div>
							</div>
						</div>
						
						{/* Network Visualization */}
						<div className="visualization-container">
							<NetworkVisualization selectedNetwork={selectedNetwork} />
							
							{/* Legend */}
							<div className="legend">
								<div className="legend-item">
									<div className="legend-color" style={{background: '#4299e1'}}></div>
									<span>Call Edge</span>
								</div>
								<div className="legend-item">
									<div className="legend-color" style={{background: '#e53e3e', height: '1px', borderTop: '1px dashed #e53e3e'}}></div>
									<span>Return Edge</span>
								</div>
								<div className="legend-item">
									<div className="legend-circle" style={{background: '#48bb78'}}></div>
									<span>Function Call</span>
								</div>
							</div>
						</div>
					</div>
				)}
				
				{/* Correlation Results View */}
				{activeView === 'correlation-view' && (
					<div className="view">
						<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
							<h2>Performance Correlation Results</h2>
							
							{/* Toggle Controls */}
							<div style={{display: 'flex', gap: '20px', alignItems: 'center'}}>
								{/* View Mode Toggle */}
								<div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
									<span style={{fontSize: '14px', fontWeight: '500'}}>View Mode:</span>
									<div className="toggle-group">
										<button 
											className={`toggle-btn ${correlationViewMode === 'trend' ? 'active' : ''}`}
											onClick={() => setCorrelationViewMode('trend')}
										>
											📈 Correlation Trend
										</button>
										<button 
											className={`toggle-btn ${correlationViewMode === 'accuracy' ? 'active' : ''}`}
											onClick={() => setCorrelationViewMode('accuracy')}
										>
											🎯 Prediction Accuracy
										</button>
									</div>
								</div>
								
								{/* Layout Toggle */}
								<div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
									<span style={{fontSize: '14px', fontWeight: '500'}}>Layout:</span>
									<div className="toggle-group">
										<button 
											className={`toggle-btn ${correlationLayout === 'separate' ? 'active' : ''}`}
											onClick={() => setCorrelationLayout('separate')}
										>
											📊 Separate Charts
										</button>
										<button 
											className={`toggle-btn ${correlationLayout === 'overlay' ? 'active' : ''}`}
											onClick={() => setCorrelationLayout('overlay')}
										>
											🔄 Overlay Chart
										</button>
									</div>
								</div>
							</div>
						</div>
						
						{correlationLayout === 'separate' ? (
							<div className="correlation-grid">
								{Object.entries(correlationData).map(([algorithm, data]) => (
									<div key={algorithm} className="correlation-chart">
										<div className="chart-title">{algorithm.replace('-', ' ')}</div>
										<div className="chart-metrics">r={data.r.toFixed(3)}, MAPE={data.mape.toFixed(1)}%</div>
										<CorrelationChart algorithm={algorithm} data={data} viewMode={correlationViewMode} />
									</div>
								))}
							</div>
						) : (
							<div className="overlay-chart-container">
								<OverlayChart correlationData={correlationData} viewMode={correlationViewMode} />
							</div>
						)}
					</div>
				)}
				
				{/* Network Metrics View */}
				{activeView === 'metrics-view' && (
					<div className="view">
						<h2>Network Complexity Analysis</h2>
						<div className="placeholder-view">
							<div className="placeholder-icon">📊</div>
							<h3 className="placeholder-title">Network Metrics Visualization</h3>
							<p className="placeholder-description">Interactive charts showing how network complexity correlates with algorithm performance</p>
						</div>
					</div>
				)}
				
				{/* Algorithm Comparison View */}
				{activeView === 'comparison-view' && (
					<div className="view">
						<h2>Algorithm Pattern Comparison</h2>
						<div className="placeholder-view">
							<div className="placeholder-icon">🔄</div>
							<h3 className="placeholder-title">Algorithm Comparison</h3>
							<p className="placeholder-description">Side-by-side comparison of recursive patterns and their network characteristics</p>
						</div>
					</div>
				)}
			</div>
			
			{/* Sidebar */}
			<div className="sidebar">
				<h3>Visualization Views</h3>
				
				{/* View Buttons */}
				<div className="view-buttons">
					{views.map((view) => (
						<button
							key={view.id}
							onClick={() => setActiveView(view.id)}
							className={`view-button ${activeView === view.id ? 'active' : ''}`}
						>
							{view.name}
						</button>
					))}
				</div>
				
				{/* Network Selection */}
				<div className="network-selection">
					<h3>Network Selection</h3>
					<select 
						value={selectedNetwork}
						onChange={(e) => setSelectedNetwork(e.target.value)}
						className="network-select"
					>
						{networkOptions.map((option) => (
							<option key={option.value} value={option.value}>
								{option.label}
							</option>
						))}
					</select>
				</div>
			</div>
		</div>
	);
};

export default RecursiveNetworkDashboard;