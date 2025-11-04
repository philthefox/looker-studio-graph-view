/* index.js
   Looker Studio Community Visualization: Force-directed graph using D3.js v7
   - Expects standard mapping:
       dim0 => source
       dim1 => target
       metric0 => weight (optional, defaults to 1)
       dim2 => group (optional, used for node color)
   - Enhanced features: zoom/pan, tooltips, color-by-group, legend
*/

(function() {
  // Ensure d3 is loaded (in Looker Studio it may not be on the page)
  function loadD3(callback) {
    if (window.d3) return callback();
    var s = document.createElement('script');
    s.src = 'https://d3js.org/d3.v7.min.js';
    s.onload = callback;
    document.head.appendChild(s);
  }

  function createTooltip(container) {
    const tip = document.createElement('div');
    tip.className = 'tooltip';
    tip.style.display = 'none';
    container.appendChild(tip);
    return tip;
  }

  function parseLookerData(data) {
    // data.tables.DEFAULT is an array of rows; each row maps field names like 'dim0', 'dim1', 'metric0', 'dim2'
    const rows = data && data.tables && data.tables.DEFAULT ? data.tables.DEFAULT : [];
    const links = [];
    const nodesMap = new Map();
    const groups = new Set();

    rows.forEach(row => {
      const s = row['dim0'] ? String(row['dim0']) : null;
      const t = row['dim1'] ? String(row['dim1']) : null;
      const w = (row['metric0'] !== undefined && row['metric0'] !== null) ? +row['metric0'] : 1;
      const g = row['dim2'] !== undefined && row['dim2'] !== null ? String(row['dim2']) : null;
      if (!s || !t) return;
      links.push({ source: s, target: t, value: w, group: g });
      if (!nodesMap.has(s)) nodesMap.set(s, { id: s, group: g });
      else if (!nodesMap.get(s).group) nodesMap.get(s).group = g;
      if (!nodesMap.has(t)) nodesMap.set(t, { id: t, group: g });
      else if (!nodesMap.get(t).group) nodesMap.get(t).group = g;
      if (g) groups.add(g);
    });

    const nodes = Array.from(nodesMap.values());
    return { nodes, links, groups: Array.from(groups) };
  }

  function render(element, data) {
    // Clear container
    element.innerHTML = '';
    element.style.position = 'relative';

    const width = element.clientWidth || 800;
    const height = element.clientHeight || 600;

    const svg = d3.select(element).append('svg')
      .attr('width', '100%')
      .attr('height', '100%')
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet');

    const gRoot = svg.append('g');

    // Zoom/pan
    svg.call(d3.zoom()
      .scaleExtent([0.1, 8])
      .on('zoom', (event) => gRoot.attr('transform', event.transform)));

    const tooltip = createTooltip(element);

    const parsed = parseLookerData(data);
    const nodes = parsed.nodes;
    const links = parsed.links;
    const groups = parsed.groups;

    // Color scale (categorical)
    const color = d3.scaleOrdinal(d3.schemeTableau10);

    // Legend if groups present
    if (groups.length > 0) {
      const legend = document.createElement('div');
      legend.className = 'legend';
      groups.slice(0,10).forEach(g => {
        const item = document.createElement('div');
        item.className = 'item';
        const sw = document.createElement('span');
        sw.className = 'sw';
        sw.style.background = color(g);
        const lbl = document.createElement('span');
        lbl.textContent = g;
        item.appendChild(sw);
        item.appendChild(lbl);
        legend.appendChild(item);
      });
      element.appendChild(legend);
    }

    // Build simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id(d => d.id).distance(80).strength(l => Math.min(1, Math.sqrt(l.value || 1)/2)))
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(width/2, height/2))
      .force('collision', d3.forceCollide().radius(20));

    // Links
    const link = gRoot.append('g')
      .attr('stroke-opacity', 0.8)
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke-width', d => Math.max(1, Math.sqrt(d.value || 1)));

    // Nodes
    const node = gRoot.append('g')
      .attr('stroke', '#fff')
      .attr('stroke-width', 1)
      .selectAll('circle')
      .data(nodes)
      .join('circle')
      .attr('r', 8)
      .attr('fill', d => d.group ? color(d.group) : color(d.id))
      .call(drag(simulation));

    // Labels
    const label = gRoot.append('g')
      .selectAll('text')
      .data(nodes)
      .join('text')
      .text(d => d.id)
      .attr('font-size', 11)
      .attr('dy', -12)
      .attr('pointer-events', 'none');

    // Interaction - tooltip & highlight
    node.on('mouseover', (event, d) => {
      tooltip.style.display = 'block';
      tooltip.innerHTML = `<strong>${d.id}</strong>${d.group ? '<br/><small>group: '+d.group+'</small>' : ''}`;
      // highlight
      node.attr('opacity', o => (o.id === d.id ? 1 : 0.2));
      link.attr('opacity', l => (l.source.id === d.id || l.target.id === d.id ? 1 : 0.1));
      label.attr('opacity', o => (o.id === d.id ? 1 : 0.3));
    });

    node.on('mousemove', (event) => {
      tooltip.style.left = (event.offsetX) + 'px';
      tooltip.style.top = (event.offsetY) + 'px';
    });

    node.on('mouseout', () => {
      tooltip.style.display = 'none';
      node.attr('opacity', 1);
      link.attr('opacity', 1);
      label.attr('opacity', 1);
    });

    // Click to fix/unfix node
    node.on('click', (event, d) => {
      if (d.fx == null) { d.fx = d.x; d.fy = d.y; }
      else { d.fx = null; d.fy = null; }
    });

    simulation.on('tick', () => {
      // keep nodes within bounds
      nodes.forEach(n => {
        n.x = Math.max(5, Math.min(width - 5, n.x));
        n.y = Math.max(5, Math.min(height - 5, n.y));
      });

      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      node
        .attr('cx', d => d.x)
        .attr('cy', d => d.y);

      label
        .attr('x', d => d.x)
        .attr('y', d => d.y);
    });

    // Resize observer to adjust simulation center
    const ro = new ResizeObserver(() => {
      const w = element.clientWidth;
      const h = element.clientHeight;
      svg.attr('viewBox', `0 0 ${w} ${h}`);
      simulation.force('center', d3.forceCenter(w/2, h/2));
      simulation.alpha(0.3).restart();
    });
    ro.observe(element);

    // Drag helpers
    function drag(sim) {
      function start(event, d) {
        if (!event.active) sim.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      }
      function dragged(event, d) {
        d.fx = event.x;
        d.fy = event.y;
      }
      function end(event, d) {
        if (!event.active) sim.alphaTarget(0);
        // keep pinned on click only; if you want auto-release, uncomment:
        // d.fx = null; d.fy = null;
      }
      return d3.drag()
        .on('start', start)
        .on('drag', dragged)
        .on('end', end);
    }
  }

  // Expose a simple standalone renderer for local testing (index.html demo)
  window.renderStandalone = function(selectorOrElement, demoData) {
    loadD3(() => {
      const el = (typeof selectorOrElement === 'string') ? document.querySelector(selectorOrElement) : selectorOrElement;
      if (!el) { console.error('Container not found'); return; }
      // Convert demo data shape into a fake `data.tables.DEFAULT` structure used by Looker
      const fake = { tables: { DEFAULT: demoData.map(r => ({ dim0: r.source, dim1: r.target, metric0: r.value, dim2: r.group })) } };
      render(el, fake);
    });
  };

  // Register with Looker Studio when available
  function registerLookerViz() {
    if (!window.looker || !looker.plugins || !looker.plugins.visualizations) {
      // In dev mode Looker injects the looker object; if not present, we simply do nothing.
      return;
    }
    looker.plugins.visualizations.add({
      create: function(element, config) {
        // initial setup if needed
        element.style.height = '100%';
      },
      updateAsync: function(data, element, config, queryResponse, details, doneRendering) {
        loadD3(() => {
          try {
            render(element, data);
            doneRendering();
          } catch (e) {
            console.error(e);
            doneRendering({error: e.message});
          }
        });
      }
    });
  }

  // Try registering once; Looker may call this file while looker is available
  setTimeout(registerLookerViz, 500);
  // Also attempt to register periodically (useful for local dev)
  var tryCount = 0;
  var maxTries = 8;
  var tryInterval = setInterval(function() {
    tryCount++;
    registerLookerViz();
    if (tryCount >= maxTries) clearInterval(tryInterval);
  }, 1000);

})();
