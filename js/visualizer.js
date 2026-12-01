/**
 * visualizer.js - Pure SVG Automata Diagram Generator
 * Conforms to Sections 10 and 13 of the PRD.
 * Generates clean, light academic SVG diagrams for original, intermediate, and minimized DFAs.
 * Simple, modular, and easy to explain during a college viva.
 */

class DFAVisualizer {
  /**
   * Computes clean 2D coordinates for DFA states
   * @param {DFA} dfa
   * @param {number} width
   * @param {number} height
   * @returns {Object.<string, {x: number, y: number}>}
   */
  static computeLayout(dfa, width = 640, height = 360) {
    const coords = {};
    const states = dfa.states;
    const n = states.length;
    if (n === 0) return coords;

    const paddingX = 80;
    const paddingY = 60;
    const centerX = width / 2;
    const centerY = height / 2;

    if (n === 1) {
      coords[states[0]] = { x: centerX, y: centerY };
      return coords;
    }

    if (n <= 3) {
      // Horizontal linear layout
      const step = (width - 2 * paddingX) / (n - 1);
      states.forEach((s, idx) => {
        coords[s] = { x: paddingX + idx * step, y: centerY };
      });
      return coords;
    }

    // Elliptical layout: place initial state on the left
    const startIdx = states.indexOf(dfa.initialState);
    const orderedStates = startIdx >= 0
      ? [dfa.initialState, ...states.filter(s => s !== dfa.initialState)]
      : [...states];

    const radiusX = Math.min(centerX - paddingX, 260);
    const radiusY = Math.min(centerY - paddingY, 130);

    orderedStates.forEach((s, idx) => {
      // Start at angle Math.PI (leftmost) and distribute clockwise
      const angle = Math.PI - (2 * Math.PI * idx) / n;
      const x = centerX + radiusX * Math.cos(angle);
      const y = centerY - radiusY * Math.sin(angle);
      coords[s] = { x: Math.round(x), y: Math.round(y) };
    });

    return coords;
  }

  /**
   * Renders a DFA as pure SVG markup string
   * @param {DFA} dfa
   * @param {Object} options - { width, height, dimStates, title }
   * @returns {string} SVG HTML string
   */
  static generateSVG(dfa, options = {}) {
    const width = options.width || 680;
    const height = options.height || 380;
    const dimStates = new Set(options.dimStates || []);
    const coords = this.computeLayout(dfa, width, height);
    const nodeRadius = 24;

    // Collect edges grouped by (src, dest)
    const edgeMap = new Map();
    for (const [src, transMap] of Object.entries(dfa.transitions)) {
      if (!dfa.states.includes(src)) continue;
      for (const [sym, dest] of Object.entries(transMap)) {
        if (!dfa.states.includes(dest)) continue;
        const key = `${src}:::${dest}`;
        if (!edgeMap.has(key)) {
          edgeMap.set(key, { src, dest, symbols: [] });
        }
        const record = edgeMap.get(key);
        if (!record.symbols.includes(sym)) {
          record.symbols.push(sym);
        }
      }
    }

    const svgElements = [];
    const markerId = `arrow-${Math.random().toString(36).substr(2, 6)}`;
    const startMarkerId = `start-${markerId}`;

    // SVG Definitions for arrowheads
    svgElements.push(`
      <defs>
        <marker id="${markerId}" markerWidth="9" markerHeight="9" refX="8" refY="3.5" orient="auto">
          <polygon points="0 0, 9 3.5, 0 7" fill="#64748B"/>
        </marker>
        <marker id="${startMarkerId}" markerWidth="9" markerHeight="9" refX="8" refY="3.5" orient="auto">
          <polygon points="0 0, 9 3.5, 0 7" fill="#2563EB"/>
        </marker>
      </defs>
    `);

    // 1. Initial State Incoming Arrow
    if (dfa.initialState && coords[dfa.initialState]) {
      const initPt = coords[dfa.initialState];
      const startX = initPt.x - 55;
      const startY = initPt.y;
      const endX = initPt.x - nodeRadius - 1;
      const endY = initPt.y;

      svgElements.push(`
        <g class="initial-arrow-group">
          <path d="M ${startX} ${startY} L ${endX} ${endY}" stroke="#2563EB" stroke-width="2.2" fill="none" marker-end="url(#${startMarkerId})"/>
          <text x="${startX - 4}" y="${startY}" text-anchor="end" dominant-baseline="central" font-family="'Inter', sans-serif" font-size="11" font-weight="600" fill="#2563EB">start</text>
        </g>
      `);
    }

    // 2. Draw Edges (Transitions)
    for (const { src, dest, symbols } of edgeMap.values()) {
      const p1 = coords[src];
      const p2 = coords[dest];
      if (!p1 || !p2) continue;

      const label = symbols.sort().join(", ");

      if (src === dest) {
        // Self-loop: loop above the node
        const loopRadius = 18;
        const startX = p1.x - 10;
        const startY = p1.y - nodeRadius + 3;
        const endX = p1.x + 10;
        const endY = p1.y - nodeRadius + 3;
        const topY = p1.y - nodeRadius - 38;

        const pathD = `M ${startX} ${startY} C ${startX - 15} ${topY}, ${endX + 15} ${topY}, ${endX} ${endY}`;
        const labelX = p1.x;
        const labelY = topY + 2;

        svgElements.push(`
          <g class="transition-edge">
            <path d="${pathD}" stroke="#64748B" stroke-width="1.8" fill="none" marker-end="url(#${markerId})"/>
            <rect x="${labelX - (label.length * 4.2 + 6)}" y="${labelY - 9}" width="${label.length * 8.4 + 12}" height="17" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="0.75"/>
            <text x="${labelX}" y="${labelY}" text-anchor="middle" dominant-baseline="central" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" fill="#1E293B">${label}</text>
          </g>
        `);
      } else {
        // Between different nodes
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy);
        if (dist === 0) continue;

        // Check if there is a reverse edge dest -> src
        const hasReverse = edgeMap.has(`${dest}:::${src}`);

        // Unit vector and normal vector
        const ux = dx / dist;
        const uy = dy / dist;
        const nx = -uy;
        const ny = ux;

        // Curvature offset
        const curveOffset = hasReverse ? 22 : 0;

        const startX = p1.x + ux * nodeRadius + nx * (hasReverse ? 4 : 0);
        const startY = p1.y + uy * nodeRadius + ny * (hasReverse ? 4 : 0);
        const endX = p2.x - ux * (nodeRadius + 2) + nx * (hasReverse ? 4 : 0);
        const endY = p2.y - uy * (nodeRadius + 2) + ny * (hasReverse ? 4 : 0);

        let pathD;
        let midX;
        let midY;

        if (hasReverse) {
          // Quadratic curved path
          const ctrlX = (p1.x + p2.x) / 2 + nx * curveOffset;
          const ctrlY = (p1.y + p2.y) / 2 + ny * curveOffset;
          pathD = `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;
          midX = ctrlX;
          midY = ctrlY;
        } else {
          // Straight line
          pathD = `M ${startX} ${startY} L ${endX} ${endY}`;
          midX = (startX + endX) / 2;
          midY = (startY + endY) / 2;
        }

        const pillW = label.length * 8.2 + 10;
        const pillH = 16;

        svgElements.push(`
          <g class="transition-edge">
            <path d="${pathD}" stroke="#64748B" stroke-width="1.8" fill="none" marker-end="url(#${markerId})"/>
            <rect x="${midX - pillW / 2}" y="${midY - pillH / 2}" width="${pillW}" height="${pillH}" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="0.75"/>
            <text x="${midX}" y="${midY}" text-anchor="middle" dominant-baseline="central" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" fill="#1E293B">${label}</text>
          </g>
        `);
      }
    }

    // 3. Draw Nodes (States)
    for (const state of dfa.states) {
      const pt = coords[state];
      if (!pt) continue;

      const isFinal = dfa.finalStates.includes(state);
      const isDimmed = dimStates.has(state);

      let strokeColor = "#3B82F6";
      let fillColor = "#FFFFFF";
      let fontColor = "#0F172A";
      let strokeDash = "none";
      let strokeWidth = "2";

      if (isDimmed) {
        strokeColor = "#EF4444";
        fillColor = "#FEE2E2";
        fontColor = "#991B1B";
        strokeDash = "4,3";
      } else if (isFinal) {
        strokeColor = "#2563EB";
        fillColor = "#EFF6FF";
        strokeWidth = "2.2";
      }

      let circlesSVG = "";
      if (isFinal) {
        // Double circle for accepting state
        circlesSVG = `
          <circle cx="${pt.x}" cy="${pt.y}" r="${nodeRadius}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-dasharray="${strokeDash}"/>
          <circle cx="${pt.x}" cy="${pt.y}" r="${nodeRadius - 5}" fill="none" stroke="${strokeColor}" stroke-width="1.6" stroke-dasharray="${strokeDash}"/>
        `;
      } else {
        // Single circle for normal state
        circlesSVG = `
          <circle cx="${pt.x}" cy="${pt.y}" r="${nodeRadius}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-dasharray="${strokeDash}"/>
        `;
      }

      // Truncate display label if too long, with title tooltip
      const displayLabel = state.length > 7 ? `${state.substring(0, 6)}…` : state;

      svgElements.push(`
        <g class="state-node" data-state="${state}">
          <title>State: ${state} ${isFinal ? '(Final)' : ''} ${dfa.initialState === state ? '(Initial)' : ''}</title>
          ${circlesSVG}
          <text x="${pt.x}" y="${pt.y}" text-anchor="middle" dominant-baseline="central" font-family="'JetBrains Mono', monospace" font-size="${state.length > 4 ? 10 : 12}" font-weight="600" fill="${fontColor}">${displayLabel}</text>
        </g>
      `);
    }

    return `
      <svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" class="automata-svg" style="width:100%; height:auto; max-height:${height}px; display:block;">
        ${svgElements.join("\n")}
      </svg>
    `;
  }

  /**
   * Renders the SVG directly into an HTML container element
   */
  static render(dfa, containerElement, options = {}) {
    if (!containerElement) return;
    const svgHTML = this.generateSVG(dfa, options);
    containerElement.innerHTML = svgHTML;
  }
}

if (typeof window !== "undefined") {
  window.DFAVisualizer = DFAVisualizer;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { DFAVisualizer };
}
