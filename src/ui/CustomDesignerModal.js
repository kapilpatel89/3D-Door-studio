// Interactive 2D CAD Studio for Drawing Custom Door Grooves (Pencil, Lines, Rectangles, Circles, Ovals)
// Includes full Select, Move, Drag, Resize Handles, Auto-Measure Dimension Guides & Centerline Snapping
import { mmToInches, mmToFeetInches } from '../utils/helpers.js';

export class CustomDesignerModal {
  constructor(container, onApplyCallback) {
    this.container = container;
    this.onApply = onApplyCallback;

    // Active tool: 'select', 'line', 'pencil', 'rect', 'circle', 'oval', 'eraser'
    this.activeTool = 'select';
    this.doorWidth = 900;
    this.doorHeight = 2100;
    this.grooveWidth = 6.0;
    this.gridSnap = 25; // 25mm snapping
    this.showGrid = true;
    this.autoMeasureEnabled = true; // Auto-measure & center guidelines

    // Drawn shapes list
    this.shapes = []; // [{ id, type, ...coords, grooveWidth }]
    this.history = [];
    this.redoStack = [];

    // Selection & Transform state
    this.selectedShapeId = null;
    this.transformMode = null; // 'move', 'resize-nw', 'resize-se', etc., 'endpoint-1', 'endpoint-2'
    this.dragStartMouse = { x: 0, y: 0 };
    this.initialShapeState = null;

    // Mouse / Drawing state
    this.isDrawing = false;
    this.startX = 0;
    this.startY = 0;
    this.currentX = 0;
    this.currentY = 0;
    this.freehandPoints = [];
    this.hoveredShapeId = null;
  }

  show(doorConfig, initialShapes = []) {
    this.doorWidth = doorConfig.width || 900;
    this.doorHeight = doorConfig.height || 2100;
    this.grooveWidth = doorConfig.grooveWidth || 6.0;

    if (initialShapes && initialShapes.length > 0) {
      this.shapes = JSON.parse(JSON.stringify(initialShapes));
    } else if (doorConfig.customShapes && doorConfig.customShapes.length > 0) {
      this.shapes = JSON.parse(JSON.stringify(doorConfig.customShapes));
    } else {
      this.shapes = this.#getDefaultReferenceShapes();
    }

    this.selectedShapeId = null;
    this.history = [JSON.stringify(this.shapes)];
    this.redoStack = [];

    this.render();
  }

  #getDefaultReferenceShapes() {
    const leftWidth = Math.round(this.doorWidth * 0.22);
    const numHoriz = 5;
    const totalGrooveH = (numHoriz - 1) * this.grooveWidth;
    const horizH = (this.doorHeight - totalGrooveH) / numHoriz;

    const shapes = [
      {
        id: 'groove_v_ref',
        type: 'line',
        x1: leftWidth,
        y1: 0,
        x2: leftWidth,
        y2: this.doorHeight,
        grooveWidth: this.grooveWidth
      }
    ];

    for (let i = 1; i < numHoriz; i++) {
      const y = Math.round(i * horizH + (i - 0.5) * this.grooveWidth);
      shapes.push({
        id: `groove_h_ref_${i}`,
        type: 'line',
        x1: leftWidth,
        y1: y,
        x2: this.doorWidth,
        y2: y,
        grooveWidth: this.grooveWidth
      });
    }

    return shapes;
  }

  render() {
    const aspect = this.doorHeight / this.doorWidth;
    const canvasH = 540;
    const canvasW = Math.round(canvasH / aspect);

    const totalLinearM = (this.calculateTotalGrooveLength() / 1000).toFixed(2);
    const selectedShape = this.shapes.find((s) => s.id === this.selectedShapeId);

    const html = `
      <div class="modal-backdrop" id="designer-modal-backdrop">
        <div class="modal-dialog glass-card designer-dialog">
          <!-- Header -->
          <div class="modal-header">
            <div class="modal-title-group">
              <span class="modal-icon">📐</span>
              <div>
                <h2 class="modal-title">Custom Door Groove CAD Studio</h2>
                <p class="modal-subtitle">Precision CNC drawing with live Auto-Measure, Center Alignment & Transform Handles</p>
              </div>
            </div>
            <button class="modal-close-btn" id="btn-close-designer">✕</button>
          </div>

          <!-- Body with CAD Workspace -->
          <div class="designer-body">
            <!-- Left Tool Palette Toolbar -->
            <div class="designer-toolbar">
              <div class="tool-group-label">Selection & Transform</div>
              <button class="cad-tool-btn ${this.activeTool === 'select' ? 'active' : ''}" data-tool="select" title="Select, Move & Resize Grooves (V)">
                <span class="cad-tool-icon">👆</span>
                <span class="cad-tool-text"><strong>Select & Move</strong></span>
              </button>

              <div class="cad-divider"></div>

              <div class="tool-group-label">Drawing Tools</div>
              <button class="cad-tool-btn ${this.activeTool === 'line' ? 'active' : ''}" data-tool="line" title="Straight CNC Line (L)">
                <span class="cad-tool-icon">📏</span>
                <span class="cad-tool-text">Line Groove</span>
              </button>
              <button class="cad-tool-btn ${this.activeTool === 'pencil' ? 'active' : ''}" data-tool="pencil" title="Pencil / Freehand Organic Groove (P)">
                <span class="cad-tool-icon">✏️</span>
                <span class="cad-tool-text">Pencil Draw</span>
              </button>
              <button class="cad-tool-btn ${this.activeTool === 'rect' ? 'active' : ''}" data-tool="rect" title="Rectangle / Box Groove Inlay (R)">
                <span class="cad-tool-icon">🔲</span>
                <span class="cad-tool-text">Box / Frame</span>
              </button>
              <button class="cad-tool-btn ${this.activeTool === 'circle' ? 'active' : ''}" data-tool="circle" title="Circle Groove Inlay (C)">
                <span class="cad-tool-icon">⭕</span>
                <span class="cad-tool-text">Circle</span>
              </button>
              <button class="cad-tool-btn ${this.activeTool === 'oval' ? 'active' : ''}" data-tool="oval" title="Oval / Ellipse Groove Inlay (O)">
                <span class="cad-tool-icon">⬭</span>
                <span class="cad-tool-text">Oval Inlay</span>
              </button>
              <button class="cad-tool-btn ${this.activeTool === 'eraser' ? 'active' : ''}" data-tool="eraser" title="Eraser / Click shape to delete (E)">
                <span class="cad-tool-icon">🧽</span>
                <span class="cad-tool-text">Eraser</span>
              </button>

              <div class="cad-divider"></div>

              <div class="tool-group-label">Smart Tools</div>
              <button class="cad-tool-btn ${this.autoMeasureEnabled ? 'active' : ''}" id="cad-btn-toggle-automeasure" title="Show Center Guidelines and Real-Time Distance Auto-Measure">
                <span class="cad-tool-icon">📐</span>
                <span class="cad-tool-text">Auto-Measure & Guides</span>
              </button>

              <div class="cad-divider"></div>

              <div class="tool-group-label">Quick Templates</div>
              <button class="cad-template-btn" data-template="ref-6panel" title="Reference: 1 Left Vertical + 5 Right Slats">
                📋 Ref 6-Panel
              </button>
              <button class="cad-template-btn" data-template="horizontal-5" title="5 Equal Horizontal Slats">
                ☰ 5-Slat Ladder
              </button>
              <button class="cad-template-btn" data-template="center-circle" title="Center Oval/Circle Motif">
                🎯 Center Circle
              </button>
              <button class="cad-template-btn" data-template="double-frame" title="Modern Double Frame Inlay">
                🔲 Double Frame
              </button>
              <button class="cad-template-btn" data-template="chevron" title="Modern Chevron / V-Groove">
                ⚡ Chevron V
              </button>

              <div class="cad-divider"></div>

              <!-- Groove Width -->
              <div class="cad-setting-group">
                <label>Groove Width</label>
                <select id="cad-groove-width-select" class="cad-select">
                  <option value="4" ${this.grooveWidth === 4 ? 'selected' : ''}>4 mm</option>
                  <option value="6" ${this.grooveWidth === 6 ? 'selected' : ''}>6 mm (Standard)</option>
                  <option value="8" ${this.grooveWidth === 8 ? 'selected' : ''}>8 mm</option>
                  <option value="10" ${this.grooveWidth === 10 ? 'selected' : ''}>10 mm</option>
                  <option value="12" ${this.grooveWidth === 12 ? 'selected' : ''}>12 mm</option>
                </select>
              </div>

              <!-- Snapping -->
              <div class="cad-setting-group">
                <label>Grid Snap</label>
                <select id="cad-grid-snap-select" class="cad-select">
                  <option value="0" ${this.gridSnap === 0 ? 'selected' : ''}>No Snap (Free)</option>
                  <option value="10" ${this.gridSnap === 10 ? 'selected' : ''}>10 mm</option>
                  <option value="25" ${this.gridSnap === 25 ? 'selected' : ''}>25 mm</option>
                  <option value="50" ${this.gridSnap === 50 ? 'selected' : ''}>50 mm</option>
                  <option value="100" ${this.gridSnap === 100 ? 'selected' : ''}>100 mm</option>
                </select>
              </div>
            </div>

            <!-- Center CAD Canvas Workspace -->
            <div class="designer-canvas-area">
              <!-- Top Canvas Controls (Undo, Redo, Stats) -->
              <div class="canvas-top-controls">
                <div class="canvas-stats">
                  <span class="stat-pill">📏 Door: ${this.doorWidth} × ${this.doorHeight} mm</span>
                  <span class="stat-pill">⚡ Elements: ${this.shapes.length}</span>
                  <span class="stat-pill highlight">🔪 CNC Cut: ${totalLinearM} m</span>
                </div>
                <div class="canvas-action-btns">
                  <button id="cad-btn-undo" class="cad-action-icon-btn" title="Undo (Ctrl+Z)" ${this.history.length <= 1 ? 'disabled' : ''}>↩️ Undo</button>
                  <button id="cad-btn-redo" class="cad-action-icon-btn" title="Redo (Ctrl+Y)" ${this.redoStack.length === 0 ? 'disabled' : ''}>↪️ Redo</button>
                  <button id="cad-btn-clear" class="cad-action-icon-btn danger" title="Clear All Grooves">🗑️ Clear</button>
                </div>
              </div>

              <!-- Selected Item Inspector Bar (Move, Resize, Duplicate, Align) -->
              <div id="cad-inspector-bar" class="cad-inspector-bar ${selectedShape ? 'visible' : ''}">
                ${this.#renderInspectorHtml(selectedShape)}
              </div>

              <!-- Interactive SVG Drawing Board -->
              <div class="svg-canvas-wrapper" id="svg-canvas-wrapper">
                <svg
                  id="cad-drawing-svg"
                  viewBox="0 0 ${this.doorWidth} ${this.doorHeight}"
                  style="height: ${canvasH}px; width: ${canvasW}px;"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <!-- Background Door Body & CAD Grid -->
                  <defs>
                    <pattern id="cad-grid-pattern" width="50" height="50" patternUnits="userSpaceOnUse">
                      <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(255, 255, 255, 0.08)" stroke-width="1"/>
                    </pattern>
                    <!-- Marker arrows for Auto-Measure dimensions -->
                    <marker id="dim-arrow-start" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 5 L 10 0 L 10 10 z" fill="#00d2ff" />
                    </marker>
                    <marker id="dim-arrow-end" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#00d2ff" />
                    </marker>
                    <marker id="dim-arrow-pink" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#ff007f" />
                    </marker>
                  </defs>

                  <rect x="0" y="0" width="${this.doorWidth}" height="${this.doorHeight}" fill="#8c4e20" rx="6" />
                  <rect x="0" y="0" width="${this.doorWidth}" height="${this.doorHeight}" fill="url(#cad-grid-pattern)" />

                  <!-- Render Base Centerlines (Subtle background indicators) -->
                  <g class="cad-permanent-centerlines" opacity="0.35" pointer-events="none">
                    <line x1="${this.doorWidth / 2}" y1="0" x2="${this.doorWidth / 2}" y2="${this.doorHeight}" stroke="#00d2ff" stroke-width="1.5" stroke-dasharray="8,6" />
                    <line x1="0" y1="${this.doorHeight / 2}" x2="${this.doorWidth}" y2="${this.doorHeight / 2}" stroke="#00d2ff" stroke-width="1.5" stroke-dasharray="8,6" />
                  </g>

                  <!-- Render Drawn Shapes / Grooves -->
                  <g id="svg-drawn-shapes-group">
                    ${this.#renderShapesSvg()}
                  </g>

                  <!-- Render Auto-Measure Guidelines & Dimensions -->
                  <g id="svg-guidelines-group" pointer-events="none">
                    ${this.#renderAutoMeasureGuides(selectedShape)}
                  </g>

                  <!-- Render Selection Transform Bounding Box & Handles -->
                  <g id="svg-selection-gizmo-group">
                    ${this.#renderSelectionGizmo()}
                  </g>

                  <!-- Dynamic Preview Shape while dragging -->
                  <g id="svg-preview-shape-group"></g>
                </svg>

                <!-- Coordinate Hover Tooltip -->
                <div id="cad-coord-tooltip" class="cad-tooltip">X: 0mm | Y: 0mm</div>
              </div>

              <div class="canvas-hint">
                💡 <strong>Auto-Measure & Smart Center Guides:</strong> Drag any shape to automatically snap to the <strong>Vertical Center (X: ${Math.round(this.doorWidth / 2)}mm)</strong> or <strong>Horizontal Center (Y: ${Math.round(this.doorHeight / 2)}mm)</strong> with live distance arrows!
              </div>
            </div>
          </div>

          <!-- Footer Action Buttons -->
          <div class="modal-footer">
            <button class="btn-modal secondary" id="btn-cancel-designer">Cancel</button>
            <button class="btn-modal primary" id="btn-apply-designer">
              ✨ Generate 3D Door & Apply Laminates
            </button>
          </div>
        </div>
      </div>
    `;

    this.container.innerHTML = html;
    this.#attachListeners();
  }

  #renderAutoMeasureGuides(selectedShape) {
    if (!this.autoMeasureEnabled || !selectedShape) return '';

    const w = this.doorWidth;
    const h = this.doorHeight;
    const centerDoorX = w / 2;
    const centerDoorY = h / 2;

    let bounds = null;
    let cx = 0, cy = 0;

    if (selectedShape.type === 'rect') {
      bounds = { left: selectedShape.x, right: selectedShape.x + selectedShape.w, top: selectedShape.y, bottom: selectedShape.y + selectedShape.h };
      cx = selectedShape.x + selectedShape.w / 2;
      cy = selectedShape.y + selectedShape.h / 2;
    } else if (selectedShape.type === 'circle') {
      bounds = { left: selectedShape.cx - selectedShape.r, right: selectedShape.cx + selectedShape.r, top: selectedShape.cy - selectedShape.r, bottom: selectedShape.cy + selectedShape.r };
      cx = selectedShape.cx;
      cy = selectedShape.cy;
    } else if (selectedShape.type === 'oval') {
      bounds = { left: selectedShape.cx - selectedShape.rx, right: selectedShape.cx + selectedShape.rx, top: selectedShape.cy - selectedShape.ry, bottom: selectedShape.cy + selectedShape.ry };
      cx = selectedShape.cx;
      cy = selectedShape.cy;
    } else if (selectedShape.type === 'line') {
      bounds = { left: Math.min(selectedShape.x1, selectedShape.x2), right: Math.max(selectedShape.x1, selectedShape.x2), top: Math.min(selectedShape.y1, selectedShape.y2), bottom: Math.max(selectedShape.y1, selectedShape.y2) };
      cx = (selectedShape.x1 + selectedShape.x2) / 2;
      cy = (selectedShape.y1 + selectedShape.y2) / 2;
    }

    if (!bounds) return '';

    const isCenteredX = Math.abs(cx - centerDoorX) < 4;
    const isCenteredY = Math.abs(cy - centerDoorY) < 4;

    const leftDist = Math.round(bounds.left);
    const rightDist = Math.round(w - bounds.right);
    const topDist = Math.round(bounds.top);
    const bottomDist = Math.round(h - bounds.bottom);

    let html = '';

    // 1. Highlight Centerlines if Centered
    if (isCenteredX) {
      html += `
        <line x1="${centerDoorX}" y1="0" x2="${centerDoorX}" y2="${h}" stroke="#ff007f" stroke-width="2.5" stroke-dasharray="6,4" />
        <rect x="${centerDoorX - 65}" y="12" width="130" height="24" rx="4" fill="#ff007f" />
        <text x="${centerDoorX}" y="28" text-anchor="middle" fill="#fff" font-size="12" font-weight="bold">🎯 CENTER X: ${Math.round(centerDoorX)}mm</text>
      `;
    }

    if (isCenteredY) {
      html += `
        <line x1="0" y1="${centerDoorY}" x2="${w}" y2="${centerDoorY}" stroke="#ff007f" stroke-width="2.5" stroke-dasharray="6,4" />
        <rect x="12" y="${centerDoorY - 12}" width="130" height="24" rx="4" fill="#ff007f" />
        <text x="77" y="${centerDoorY + 4}" text-anchor="middle" fill="#fff" font-size="12" font-weight="bold">🎯 CENTER Y: ${Math.round(centerDoorY)}mm</text>
      `;
    }

    // 2. Real-Time Auto-Measure Dimension Callouts (Arrows from edges)
    // Left Distance Arrow
    if (bounds.left > 30) {
      const midY = cy;
      html += `
        <line x1="2" y1="${midY}" x2="${bounds.left - 4}" y2="${midY}" stroke="#00d2ff" stroke-width="1.5" marker-end="url(#dim-arrow-end)" marker-start="url(#dim-arrow-start)" />
        <rect x="${bounds.left / 2 - 25}" y="${midY - 10}" width="50" height="20" rx="3" fill="rgba(10,12,16,0.85)" stroke="#00d2ff" stroke-width="1" />
        <text x="${bounds.left / 2}" y="${midY + 4}" text-anchor="middle" fill="#00d2ff" font-size="11" font-weight="bold">${leftDist}mm</text>
      `;
    }

    // Right Distance Arrow
    if (w - bounds.right > 30) {
      const midY = cy;
      const midX = bounds.right + (w - bounds.right) / 2;
      html += `
        <line x1="${bounds.right + 4}" y1="${midY}" x2="${w - 2}" y2="${midY}" stroke="#00d2ff" stroke-width="1.5" marker-end="url(#dim-arrow-end)" marker-start="url(#dim-arrow-start)" />
        <rect x="${midX - 25}" y="${midY - 10}" width="50" height="20" rx="3" fill="rgba(10,12,16,0.85)" stroke="#00d2ff" stroke-width="1" />
        <text x="${midX}" y="${midY + 4}" text-anchor="middle" fill="#00d2ff" font-size="11" font-weight="bold">${rightDist}mm</text>
      `;
    }

    // Top Distance Arrow
    if (bounds.top > 30) {
      const midX = cx;
      html += `
        <line x1="${midX}" y1="2" x2="${midX}" y2="${bounds.top - 4}" stroke="#00d2ff" stroke-width="1.5" marker-end="url(#dim-arrow-end)" marker-start="url(#dim-arrow-start)" />
        <rect x="${midX - 25}" y="${bounds.top / 2 - 10}" width="50" height="20" rx="3" fill="rgba(10,12,16,0.85)" stroke="#00d2ff" stroke-width="1" />
        <text x="${midX}" y="${bounds.top / 2 + 4}" text-anchor="middle" fill="#00d2ff" font-size="11" font-weight="bold">${topDist}mm</text>
      `;
    }

    // Bottom Distance Arrow
    if (h - bounds.bottom > 30) {
      const midX = cx;
      const midY = bounds.bottom + (h - bounds.bottom) / 2;
      html += `
        <line x1="${midX}" y1="${bounds.bottom + 4}" x2="${midX}" y2="${h - 2}" stroke="#00d2ff" stroke-width="1.5" marker-end="url(#dim-arrow-end)" marker-start="url(#dim-arrow-start)" />
        <rect x="${midX - 25}" y="${midY - 10}" width="50" height="20" rx="3" fill="rgba(10,12,16,0.85)" stroke="#00d2ff" stroke-width="1" />
        <text x="${midX}" y="${midY + 4}" text-anchor="middle" fill="#00d2ff" font-size="11" font-weight="bold">${bottomDist}mm</text>
      `;
    }

    return html;
  }

  #renderInspectorHtml(shape) {
    if (!shape) {
      return `<div class="inspector-hint">👆 Click any drawn groove on the door canvas to select, move, or resize it</div>`;
    }

    let dimInputs = '';
    if (shape.type === 'rect') {
      dimInputs = `
        <div class="inspector-field"><span>X:</span><input type="number" class="num-input" data-prop="x" value="${Math.round(shape.x)}" /> mm</div>
        <div class="inspector-field"><span>Y:</span><input type="number" class="num-input" data-prop="y" value="${Math.round(shape.y)}" /> mm</div>
        <div class="inspector-field"><span>W:</span><input type="number" class="num-input" data-prop="w" value="${Math.round(shape.w)}" /> mm</div>
        <div class="inspector-field"><span>H:</span><input type="number" class="num-input" data-prop="h" value="${Math.round(shape.h)}" /> mm</div>
      `;
    } else if (shape.type === 'circle') {
      dimInputs = `
        <div class="inspector-field"><span>CX:</span><input type="number" class="num-input" data-prop="cx" value="${Math.round(shape.cx)}" /> mm</div>
        <div class="inspector-field"><span>CY:</span><input type="number" class="num-input" data-prop="cy" value="${Math.round(shape.cy)}" /> mm</div>
        <div class="inspector-field"><span>Radius:</span><input type="number" class="num-input" data-prop="r" value="${Math.round(shape.r)}" /> mm</div>
      `;
    } else if (shape.type === 'oval') {
      dimInputs = `
        <div class="inspector-field"><span>CX:</span><input type="number" class="num-input" data-prop="cx" value="${Math.round(shape.cx)}" /> mm</div>
        <div class="inspector-field"><span>CY:</span><input type="number" class="num-input" data-prop="cy" value="${Math.round(shape.cy)}" /> mm</div>
        <div class="inspector-field"><span>Radius X:</span><input type="number" class="num-input" data-prop="rx" value="${Math.round(shape.rx)}" /> mm</div>
        <div class="inspector-field"><span>Radius Y:</span><input type="number" class="num-input" data-prop="ry" value="${Math.round(shape.ry)}" /> mm</div>
      `;
    } else if (shape.type === 'line') {
      dimInputs = `
        <div class="inspector-field"><span>X1:</span><input type="number" class="num-input" data-prop="x1" value="${Math.round(shape.x1)}" /></div>
        <div class="inspector-field"><span>Y1:</span><input type="number" class="num-input" data-prop="y1" value="${Math.round(shape.y1)}" /></div>
        <div class="inspector-field"><span>X2:</span><input type="number" class="num-input" data-prop="x2" value="${Math.round(shape.x2)}" /></div>
        <div class="inspector-field"><span>Y2:</span><input type="number" class="num-input" data-prop="y2" value="${Math.round(shape.y2)}" /></div>
      `;
    }

    return `
      <div class="inspector-content">
        <span class="inspector-type-badge">${shape.type.toUpperCase()} SELECTED</span>
        <div class="inspector-fields-row">${dimInputs}</div>
        <div class="inspector-actions">
          <button id="btn-align-center-h" class="insp-btn" title="Center Horizontally on Door (X: ${Math.round(this.doorWidth / 2)}mm)">↔ Center H</button>
          <button id="btn-align-center-v" class="insp-btn" title="Center Vertically on Door (Y: ${Math.round(this.doorHeight / 2)}mm)">↕ Center V</button>
          <button id="btn-duplicate-shape" class="insp-btn highlight" title="Duplicate (Ctrl+D)">📋 Duplicate</button>
          <button id="btn-delete-shape" class="insp-btn danger" title="Delete (Del)">🗑️ Delete</button>
        </div>
      </div>
    `;
  }

  #renderShapesSvg() {
    return this.shapes.map((s) => {
      const gw = s.grooveWidth || this.grooveWidth;
      const isSelected = s.id === this.selectedShapeId;
      const isHovered = s.id === this.hoveredShapeId;

      const strokeColor = '#121214'; // Dark CNC Cut
      const highlightColor = isSelected ? '#00d2ff' : (isHovered ? 'rgba(0, 210, 255, 0.6)' : 'rgba(255, 255, 255, 0.25)');
      const highlightWidth = isSelected ? gw + 4 : gw + 2;

      switch (s.type) {
        case 'line':
          return `
            <g class="drawn-shape ${isSelected ? 'selected' : ''}" data-shape-id="${s.id}" style="cursor: pointer;">
              <!-- Invisible fat hit-box line for easy clicking -->
              <line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="transparent" stroke-width="${Math.max(gw + 20, 28)}" />
              <line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${strokeColor}" stroke-width="${gw}" stroke-linecap="round" />
              <line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${highlightColor}" stroke-width="${highlightWidth}" stroke-dasharray="${isSelected ? 'none' : '6,4'}" fill="none" pointer-events="none" />
            </g>
          `;

        case 'rect':
          return `
            <g class="drawn-shape ${isSelected ? 'selected' : ''}" data-shape-id="${s.id}" style="cursor: pointer;">
              <rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="rgba(0,0,0,0.15)" stroke="${strokeColor}" stroke-width="${gw}" rx="3" />
              <rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="none" stroke="${highlightColor}" stroke-width="${highlightWidth}" stroke-dasharray="${isSelected ? 'none' : '6,4'}" rx="3" pointer-events="none" />
            </g>
          `;

        case 'circle':
          return `
            <g class="drawn-shape ${isSelected ? 'selected' : ''}" data-shape-id="${s.id}" style="cursor: pointer;">
              <circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="rgba(0,0,0,0.15)" stroke="${strokeColor}" stroke-width="${gw}" />
              <circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="none" stroke="${highlightColor}" stroke-width="${highlightWidth}" stroke-dasharray="${isSelected ? 'none' : '6,4'}" pointer-events="none" />
            </g>
          `;

        case 'oval':
          return `
            <g class="drawn-shape ${isSelected ? 'selected' : ''}" data-shape-id="${s.id}" style="cursor: pointer;">
              <ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="rgba(0,0,0,0.15)" stroke="${strokeColor}" stroke-width="${gw}" />
              <ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="none" stroke="${highlightColor}" stroke-width="${highlightWidth}" stroke-dasharray="${isSelected ? 'none' : '6,4'}" pointer-events="none" />
            </g>
          `;

        case 'pencil':
          if (!s.points || s.points.length < 2) return '';
          const d = s.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
          return `
            <g class="drawn-shape ${isSelected ? 'selected' : ''}" data-shape-id="${s.id}" style="cursor: pointer;">
              <path d="${d}" fill="none" stroke="transparent" stroke-width="${Math.max(gw + 20, 28)}" />
              <path d="${d}" fill="none" stroke="${strokeColor}" stroke-width="${gw}" stroke-linecap="round" stroke-linejoin="round" />
              <path d="${d}" fill="none" stroke="${highlightColor}" stroke-width="${highlightWidth}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" />
            </g>
          `;

        default:
          return '';
      }
    }).join('');
  }

  #renderSelectionGizmo() {
    if (!this.selectedShapeId) return '';
    const s = this.shapes.find((x) => x.id === this.selectedShapeId);
    if (!s) return '';

    const handleSize = 16;
    const makeHandle = (hx, hy, cursor, mode) => `
      <rect
        x="${hx - handleSize / 2}"
        y="${hy - handleSize / 2}"
        width="${handleSize}"
        height="${handleSize}"
        fill="#ffffff"
        stroke="#00d2ff"
        stroke-width="3"
        rx="3"
        class="gizmo-handle"
        data-handle="${mode}"
        style="cursor: ${cursor};"
      />
    `;

    const makeCircleHandle = (hx, hy, cursor, mode) => `
      <circle
        cx="${hx}"
        cy="${hy}"
        r="${handleSize / 2}"
        fill="#ffffff"
        stroke="#00d2ff"
        stroke-width="3"
        class="gizmo-handle"
        data-handle="${mode}"
        style="cursor: ${cursor};"
      />
    `;

    switch (s.type) {
      case 'rect': {
        const x = s.x, y = s.y, w = s.w, h = s.h;
        return `
          <g class="selection-gizmo" data-shape-id="${s.id}">
            <!-- Move target zone -->
            <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgba(0, 210, 255, 0.08)" stroke="#00d2ff" stroke-width="2" stroke-dasharray="6,6" style="cursor: move;" class="gizmo-move-zone" />
            <!-- 4 Corner resize handles -->
            ${makeHandle(x, y, 'nwse-resize', 'resize-nw')}
            ${makeHandle(x + w, y, 'nesw-resize', 'resize-ne')}
            ${makeHandle(x + w, y + h, 'nwse-resize', 'resize-se')}
            ${makeHandle(x, y + h, 'nesw-resize', 'resize-sw')}
            <!-- 4 Edge center resize handles -->
            ${makeHandle(x + w / 2, y, 'ns-resize', 'resize-n')}
            ${makeHandle(x + w, y + h / 2, 'ew-resize', 'resize-e')}
            ${makeHandle(x + w / 2, y + h, 'ns-resize', 'resize-s')}
            ${makeHandle(x, y + h / 2, 'ew-resize', 'resize-w')}
          </g>
        `;
      }

      case 'circle': {
        const cx = s.cx, cy = s.cy, r = s.r;
        return `
          <g class="selection-gizmo" data-shape-id="${s.id}">
            <!-- Move zone inside circle -->
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(0, 210, 255, 0.08)" stroke="#00d2ff" stroke-width="2" stroke-dasharray="6,6" style="cursor: move;" class="gizmo-move-zone" />
            <!-- Center drag dot -->
            ${makeCircleHandle(cx, cy, 'move', 'move-center')}
            <!-- 4 Radial resize handles -->
            ${makeCircleHandle(cx + r, cy, 'ew-resize', 'resize-circle-r')}
            ${makeCircleHandle(cx - r, cy, 'ew-resize', 'resize-circle-l')}
            ${makeCircleHandle(cx, cy - r, 'ns-resize', 'resize-circle-t')}
            ${makeCircleHandle(cx, cy + r, 'ns-resize', 'resize-circle-b')}
          </g>
        `;
      }

      case 'oval': {
        const cx = s.cx, cy = s.cy, rx = s.rx, ry = s.ry;
        return `
          <g class="selection-gizmo" data-shape-id="${s.id}">
            <!-- Move zone inside oval -->
            <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="rgba(0, 210, 255, 0.08)" stroke="#00d2ff" stroke-width="2" stroke-dasharray="6,6" style="cursor: move;" class="gizmo-move-zone" />
            <!-- Center drag dot -->
            ${makeCircleHandle(cx, cy, 'move', 'move-center')}
            <!-- 4 Radial resize handles -->
            ${makeCircleHandle(cx + rx, cy, 'ew-resize', 'resize-oval-rx-r')}
            ${makeCircleHandle(cx - rx, cy, 'ew-resize', 'resize-oval-rx-l')}
            ${makeCircleHandle(cx, cy - ry, 'ns-resize', 'resize-oval-ry-t')}
            ${makeCircleHandle(cx, cy + ry, 'ns-resize', 'resize-oval-ry-b')}
          </g>
        `;
      }

      case 'line': {
        return `
          <g class="selection-gizmo" data-shape-id="${s.id}">
            <!-- Center move point -->
            ${makeCircleHandle((s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2, 'move', 'move-center')}
            <!-- Endpoint 1 & Endpoint 2 -->
            ${makeCircleHandle(s.x1, s.y1, 'crosshair', 'endpoint-1')}
            ${makeCircleHandle(s.x2, s.y2, 'crosshair', 'endpoint-2')}
          </g>
        `;
      }

      case 'pencil': {
        if (!s.points || s.points.length === 0) return '';
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        s.points.forEach((p) => {
          minX = Math.min(minX, p.x);
          minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x);
          maxY = Math.max(maxY, p.y);
        });
        const w = maxX - minX, h = maxY - minY;
        return `
          <g class="selection-gizmo" data-shape-id="${s.id}">
            <rect x="${minX}" y="${minY}" width="${w}" height="${h}" fill="rgba(0, 210, 255, 0.08)" stroke="#00d2ff" stroke-width="2" stroke-dasharray="6,6" style="cursor: move;" class="gizmo-move-zone" />
            ${makeCircleHandle(minX + w / 2, minY + h / 2, 'move', 'move-center')}
          </g>
        `;
      }
    }
    return '';
  }

  calculateTotalGrooveLength() {
    let total = 0;
    this.shapes.forEach((s) => {
      switch (s.type) {
        case 'line':
          total += Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
          break;
        case 'rect':
          total += 2 * (s.w + s.h);
          break;
        case 'circle':
          total += 2 * Math.PI * s.r;
          break;
        case 'oval':
          const a = s.rx, b = s.ry;
          total += Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
          break;
        case 'pencil':
          if (s.points) {
            for (let i = 1; i < s.points.length; i++) {
              total += Math.hypot(s.points[i].x - s.points[i - 1].x, s.points[i].y - s.points[i - 1].y);
            }
          }
          break;
      }
    });
    return Math.round(total);
  }

  #attachListeners() {
    const backdrop = this.container.querySelector('#designer-modal-backdrop');
    const closeBtn = this.container.querySelector('#btn-close-designer');
    const cancelBtn = this.container.querySelector('#btn-cancel-designer');
    const applyBtn = this.container.querySelector('#btn-apply-designer');

    const closeModal = () => {
      if (this.keyHandler) {
        window.removeEventListener('keydown', this.keyHandler);
        this.keyHandler = null;
      }
      if (this.windowPointerMove) {
        window.removeEventListener('pointermove', this.windowPointerMove);
        this.windowPointerMove = null;
      }
      if (this.windowPointerUp) {
        window.removeEventListener('pointerup', this.windowPointerUp);
        this.windowPointerUp = null;
      }
      this.container.innerHTML = '';
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
      });
    }

    // Tool switching
    const toolBtns = this.container.querySelectorAll('.cad-tool-btn[data-tool]');
    toolBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTool = btn.getAttribute('data-tool');
        toolBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (this.activeTool !== 'select') {
          this.selectedShapeId = null;
        }
        this.#refreshCanvas();
      });
    });

    // Auto-Measure toggle button
    const autoMeasureBtn = this.container.querySelector('#cad-btn-toggle-automeasure');
    if (autoMeasureBtn) {
      autoMeasureBtn.addEventListener('click', () => {
        this.autoMeasureEnabled = !this.autoMeasureEnabled;
        autoMeasureBtn.classList.toggle('active', this.autoMeasureEnabled);
        this.#refreshCanvas();
      });
    }

    // Templates
    const templateBtns = this.container.querySelectorAll('.cad-template-btn');
    templateBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#loadTemplate(btn.getAttribute('data-template'));
      });
    });

    // Groove width & Snap
    const gwSelect = this.container.querySelector('#cad-groove-width-select');
    if (gwSelect) {
      gwSelect.addEventListener('change', (e) => {
        this.grooveWidth = parseFloat(e.target.value);
        if (this.selectedShapeId) {
          const s = this.shapes.find((x) => x.id === this.selectedShapeId);
          if (s) s.grooveWidth = this.grooveWidth;
          this.#recordHistory();
          this.#refreshCanvas();
        }
      });
    }

    const snapSelect = this.container.querySelector('#cad-grid-snap-select');
    if (snapSelect) {
      snapSelect.addEventListener('change', (e) => {
        this.gridSnap = parseInt(e.target.value, 10);
      });
    }

    // Undo / Redo / Clear
    const undoBtn = this.container.querySelector('#cad-btn-undo');
    if (undoBtn) undoBtn.addEventListener('click', () => this.#undo());

    const redoBtn = this.container.querySelector('#cad-btn-redo');
    if (redoBtn) redoBtn.addEventListener('click', () => this.#redo());

    const clearBtn = this.container.querySelector('#cad-btn-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        this.shapes = [];
        this.selectedShapeId = null;
        this.#recordHistory();
        this.#refreshCanvas();
      });
    }

    // Attach Inspector Listeners
    this.#attachInspectorListeners();

    // Remove any previously registered listeners before binding new ones
    if (this.keyHandler) window.removeEventListener('keydown', this.keyHandler);
    if (this.windowPointerMove) window.removeEventListener('pointermove', this.windowPointerMove);
    if (this.windowPointerUp) window.removeEventListener('pointerup', this.windowPointerUp);

    // Keyboard Shortcuts
    this.keyHandler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (this.selectedShapeId) {
          this.shapes = this.shapes.filter((s) => s.id !== this.selectedShapeId);
          this.selectedShapeId = null;
          this.#recordHistory();
          this.#refreshCanvas();
        }
      } else if (e.key === 'Escape') {
        if (this.selectedShapeId) {
          this.selectedShapeId = null;
          this.#refreshCanvas();
        } else {
          closeModal();
        }
      } else if (key === 'd' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.#duplicateSelected();
      } else if (key === 'z' && (e.ctrlKey || e.metaKey) && e.shiftKey) {
        e.preventDefault();
        this.#redo();
      } else if (key === 'z' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.#undo();
      } else if (key === 'y' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.#redo();
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const toolKeyMap = { v: 'select', l: 'line', p: 'pencil', r: 'rect', c: 'circle', o: 'oval', e: 'eraser' };
        if (toolKeyMap[key]) {
          this.activeTool = toolKeyMap[key];
          toolBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-tool') === this.activeTool));
          if (this.activeTool !== 'select') this.selectedShapeId = null;
          this.#refreshCanvas();
          return;
        }
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && this.selectedShapeId) {
          e.preventDefault();
          const step = e.shiftKey ? 25 : 5;
          const dx = e.key === 'ArrowLeft' ? -step : (e.key === 'ArrowRight' ? step : 0);
          const dy = e.key === 'ArrowUp' ? -step : (e.key === 'ArrowDown' ? step : 0);
          this.#nudgeSelected(dx, dy);
        }
      }
    };
    window.addEventListener('keydown', this.keyHandler);

    // SVG Drawing & Transform Interaction
    const svg = this.container.querySelector('#cad-drawing-svg');
    const previewGroup = this.container.querySelector('#svg-preview-shape-group');
    const tooltip = this.container.querySelector('#cad-coord-tooltip');

    const getSvgCoords = (e) => {
      const rect = svg.getBoundingClientRect();
      let x = ((e.clientX - rect.left) / rect.width) * this.doorWidth;
      let y = ((e.clientY - rect.top) / rect.height) * this.doorHeight;

      if (this.gridSnap > 0) {
        x = Math.round(x / this.gridSnap) * this.gridSnap;
        y = Math.round(y / this.gridSnap) * this.gridSnap;
      }

      x = Math.max(0, Math.min(this.doorWidth, Math.round(x)));
      y = Math.max(0, Math.min(this.doorHeight, Math.round(y)));
      return { x, y };
    };

    svg.addEventListener('pointerdown', (e) => {
      const coords = getSvgCoords(e);
      this.dragStartMouse = { x: coords.x, y: coords.y };

      // 1. Check if clicking a Gizmo Handle (Resize / Endpoint)
      const handleEl = e.target.closest('.gizmo-handle');
      if (handleEl) {
        this.transformMode = handleEl.getAttribute('data-handle');
        const s = this.shapes.find((x) => x.id === this.selectedShapeId);
        this.initialShapeState = s ? JSON.parse(JSON.stringify(s)) : null;
        this.isDrawing = false;
        return;
      }

      // 2. Check if clicking inside Gizmo Move Zone
      const moveZone = e.target.closest('.gizmo-move-zone');
      if (moveZone) {
        this.transformMode = 'move';
        const s = this.shapes.find((x) => x.id === this.selectedShapeId);
        this.initialShapeState = s ? JSON.parse(JSON.stringify(s)) : null;
        this.isDrawing = false;
        return;
      }

      // 3. Check if clicking an existing shape to select it
      const shapeEl = e.target.closest('.drawn-shape');
      if (shapeEl) {
        const sid = shapeEl.getAttribute('data-shape-id');
        if (this.activeTool === 'eraser') {
          this.shapes = this.shapes.filter((s) => s.id !== sid);
          if (this.selectedShapeId === sid) this.selectedShapeId = null;
          this.#recordHistory();
          this.#refreshCanvas();
          return;
        }

        // Select the shape and start moving immediately
        this.selectedShapeId = sid;
        this.activeTool = 'select';
        toolBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-tool') === 'select'));

        const s = this.shapes.find((x) => x.id === sid);
        this.initialShapeState = s ? JSON.parse(JSON.stringify(s)) : null;
        this.transformMode = 'move';
        this.#refreshCanvas();
        return;
      }

      // 4. Click on empty space: If in Select mode, deselect
      if (this.activeTool === 'select') {
        this.selectedShapeId = null;
        this.transformMode = null;
        this.#refreshCanvas();
        return;
      }

      // 5. Drawing Mode
      this.isDrawing = true;
      this.startX = coords.x;
      this.startY = coords.y;
      this.currentX = coords.x;
      this.currentY = coords.y;

      if (this.activeTool === 'pencil') {
        this.freehandPoints = [{ x: coords.x, y: coords.y }];
      }
    });

    this.windowPointerMove = (e) => {
      if (!this.transformMode && !this.isDrawing && e.target.closest('#cad-drawing-svg') !== svg) {
        return;
      }
      const coords = getSvgCoords(e);
      if (tooltip) {
        tooltip.textContent = `X: ${coords.x} mm | Y: ${coords.y} mm`;
      }

      // ── Handle Transformations (Move / Resize) ──────────────────────────
      if (this.transformMode && this.initialShapeState) {
        const s = this.shapes.find((x) => x.id === this.selectedShapeId);
        if (!s) return;

        let dx = coords.x - this.dragStartMouse.x;
        let dy = coords.y - this.dragStartMouse.y;
        const init = this.initialShapeState;
        const centerDoorX = this.doorWidth / 2;
        const centerDoorY = this.doorHeight / 2;

        if (this.transformMode === 'move' || this.transformMode === 'move-center') {
          // Move entire shape with Smart Center Magnetic Snapping
          if (init.type === 'rect') {
            let targetX = Math.max(0, Math.min(this.doorWidth - s.w, init.x + dx));
            let targetY = Math.max(0, Math.min(this.doorHeight - s.h, init.y + dy));
            const targetCenterX = targetX + s.w / 2;
            const targetCenterY = targetY + s.h / 2;
            if (Math.abs(targetCenterX - centerDoorX) < 14) targetX = centerDoorX - s.w / 2;
            if (Math.abs(targetCenterY - centerDoorY) < 14) targetY = centerDoorY - s.h / 2;
            s.x = Math.round(targetX);
            s.y = Math.round(targetY);
          } else if (init.type === 'circle' || init.type === 'oval') {
            let targetCX = Math.max(0, Math.min(this.doorWidth, init.cx + dx));
            let targetCY = Math.max(0, Math.min(this.doorHeight, init.cy + dy));
            if (Math.abs(targetCX - centerDoorX) < 14) targetCX = centerDoorX;
            if (Math.abs(targetCY - centerDoorY) < 14) targetCY = centerDoorY;
            s.cx = Math.round(targetCX);
            s.cy = Math.round(targetCY);
          } else if (init.type === 'line') {
            s.x1 = Math.round(init.x1 + dx);
            s.y1 = Math.round(init.y1 + dy);
            s.x2 = Math.round(init.x2 + dx);
            s.y2 = Math.round(init.y2 + dy);
          } else if (init.type === 'pencil' && init.points) {
            s.points = init.points.map((p) => ({ x: Math.round(p.x + dx), y: Math.round(p.y + dy) }));
          }
        } else if (this.transformMode.startsWith('resize-')) {
          // Resize shape based on handle
          if (init.type === 'rect') {
            if (this.transformMode === 'resize-se') {
              s.w = Math.max(20, init.w + dx);
              s.h = Math.max(20, init.h + dy);
            } else if (this.transformMode === 'resize-nw') {
              s.w = Math.max(20, init.w - dx);
              s.h = Math.max(20, init.h - dy);
              s.x = init.x + dx;
              s.y = init.y + dy;
            } else if (this.transformMode === 'resize-ne') {
              s.w = Math.max(20, init.w + dx);
              s.h = Math.max(20, init.h - dy);
              s.y = init.y + dy;
            } else if (this.transformMode === 'resize-sw') {
              s.w = Math.max(20, init.w - dx);
              s.h = Math.max(20, init.h + dy);
              s.x = init.x + dx;
            } else if (this.transformMode === 'resize-e') {
              s.w = Math.max(20, init.w + dx);
            } else if (this.transformMode === 'resize-s') {
              s.h = Math.max(20, init.h + dy);
            } else if (this.transformMode === 'resize-n') {
              s.h = Math.max(20, init.h - dy);
              s.y = init.y + dy;
            } else if (this.transformMode === 'resize-w') {
              s.w = Math.max(20, init.w - dx);
              s.x = init.x + dx;
            }
          } else if (init.type === 'circle') {
            const dist = Math.hypot(coords.x - init.cx, coords.y - init.cy);
            s.r = Math.max(15, Math.round(dist));
          } else if (init.type === 'oval') {
            if (this.transformMode.includes('rx')) {
              s.rx = Math.max(15, Math.round(Math.abs(coords.x - init.cx)));
            } else if (this.transformMode.includes('ry')) {
              s.ry = Math.max(15, Math.round(Math.abs(coords.y - init.cy)));
            }
          }
        } else if (this.transformMode === 'endpoint-1') {
          s.x1 = coords.x;
          s.y1 = coords.y;
        } else if (this.transformMode === 'endpoint-2') {
          s.x2 = coords.x;
          s.y2 = coords.y;
        }

        this.#refreshCanvasFast();
        return;
      }

      // ── Handle Drawing ──────────────────────────────────────────────────
      if (!this.isDrawing) return;

      this.currentX = coords.x;
      this.currentY = coords.y;

      if (this.activeTool === 'pencil') {
        this.freehandPoints.push({ x: coords.x, y: coords.y });
      }

      this.#renderPreview(previewGroup);
    };
    window.addEventListener('pointermove', this.windowPointerMove);

    const finishAction = () => {
      if (this.transformMode) {
        this.transformMode = null;
        this.initialShapeState = null;
        this.#recordHistory();
        this.#refreshCanvas();
        return;
      }

      if (!this.isDrawing) return;
      this.isDrawing = false;
      previewGroup.innerHTML = '';

      const gw = this.grooveWidth;
      const id = `groove_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;

      switch (this.activeTool) {
        case 'line':
          if (Math.hypot(this.currentX - this.startX, this.currentY - this.startY) > 15) {
            let x2 = this.currentX;
            let y2 = this.currentY;
            const dx = Math.abs(x2 - this.startX);
            const dy = Math.abs(y2 - this.startY);
            if (dy < 20) y2 = this.startY;
            if (dx < 20) x2 = this.startX;

            const newShape = { id, type: 'line', x1: this.startX, y1: this.startY, x2, y2, grooveWidth: gw };
            this.shapes.push(newShape);
            this.selectedShapeId = id;
            this.#recordHistory();
          }
          break;

        case 'rect':
          const rx = Math.min(this.startX, this.currentX);
          const ry = Math.min(this.startY, this.currentY);
          const rw = Math.abs(this.currentX - this.startX);
          const rh = Math.abs(this.currentY - this.startY);
          if (rw > 20 && rh > 20) {
            const newShape = { id, type: 'rect', x: rx, y: ry, w: rw, h: rh, grooveWidth: gw };
            this.shapes.push(newShape);
            this.selectedShapeId = id;
            this.#recordHistory();
          }
          break;

        case 'circle':
          const radius = Math.round(Math.hypot(this.currentX - this.startX, this.currentY - this.startY));
          if (radius > 15) {
            const newShape = { id, type: 'circle', cx: this.startX, cy: this.startY, r: radius, grooveWidth: gw };
            this.shapes.push(newShape);
            this.selectedShapeId = id;
            this.#recordHistory();
          }
          break;

        case 'oval':
          const rxOval = Math.round(Math.abs(this.currentX - this.startX));
          const ryOval = Math.round(Math.abs(this.currentY - this.startY));
          if (rxOval > 15 && ryOval > 15) {
            const newShape = { id, type: 'oval', cx: this.startX, cy: this.startY, rx: rxOval, ry: ryOval, grooveWidth: gw };
            this.shapes.push(newShape);
            this.selectedShapeId = id;
            this.#recordHistory();
          }
          break;

        case 'pencil':
          if (this.freehandPoints.length > 3) {
            const newShape = { id, type: 'pencil', points: [...this.freehandPoints], grooveWidth: gw };
            this.shapes.push(newShape);
            this.selectedShapeId = id;
            this.#recordHistory();
          }
          this.freehandPoints = [];
          break;
      }

      this.#refreshCanvas();
    };

    this.windowPointerUp = finishAction;
    window.addEventListener('pointerup', this.windowPointerUp);

    // Apply Button
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        if (this.shapes.length === 0) {
          if (window.doorStudio) {
            window.doorStudio.showToast('⚠️ Please draw at least one groove before generating the 3D door.');
          }
          return;
        }

        if (this.onApply) {
          this.onApply({
            shapes: JSON.parse(JSON.stringify(this.shapes)),
            grooveWidth: this.grooveWidth,
            totalLengthMm: this.calculateTotalGrooveLength()
          });
        }
        closeModal();
      });
    }
  }

  #attachInspectorListeners() {
    const inspector = this.container.querySelector('#cad-inspector-bar');
    if (!inspector) return;

    // Numeric inputs live update
    const numInputs = inspector.querySelectorAll('.num-input');
    numInputs.forEach((input) => {
      input.addEventListener('input', (e) => {
        const prop = input.getAttribute('data-prop');
        const val = parseFloat(e.target.value) || 0;
        const s = this.shapes.find((x) => x.id === this.selectedShapeId);
        if (s && prop in s) {
          s[prop] = val;
          this.#refreshCanvasFast();
        }
      });
      input.addEventListener('change', () => this.#recordHistory());
    });

    // Center Horizontally
    const centerHBtn = inspector.querySelector('#btn-align-center-h');
    if (centerHBtn) {
      centerHBtn.addEventListener('click', () => {
        const s = this.shapes.find((x) => x.id === this.selectedShapeId);
        if (!s) return;
        if (s.type === 'rect') s.x = Math.round((this.doorWidth - s.w) / 2);
        else if (s.type === 'circle' || s.type === 'oval') s.cx = Math.round(this.doorWidth / 2);
        else if (s.type === 'line') {
          const len = s.x2 - s.x1;
          s.x1 = Math.round(this.doorWidth / 2 - len / 2);
          s.x2 = Math.round(this.doorWidth / 2 + len / 2);
        }
        this.#recordHistory();
        this.#refreshCanvas();
      });
    }

    // Center Vertically
    const centerVBtn = inspector.querySelector('#btn-align-center-v');
    if (centerVBtn) {
      centerVBtn.addEventListener('click', () => {
        const s = this.shapes.find((x) => x.id === this.selectedShapeId);
        if (!s) return;
        if (s.type === 'rect') s.y = Math.round((this.doorHeight - s.h) / 2);
        else if (s.type === 'circle' || s.type === 'oval') s.cy = Math.round(this.doorHeight / 2);
        else if (s.type === 'line') {
          const len = s.y2 - s.y1;
          s.y1 = Math.round(this.doorHeight / 2 - len / 2);
          s.y2 = Math.round(this.doorHeight / 2 + len / 2);
        }
        this.#recordHistory();
        this.#refreshCanvas();
      });
    }

    // Duplicate
    const dupBtn = inspector.querySelector('#btn-duplicate-shape');
    if (dupBtn) {
      dupBtn.addEventListener('click', () => this.#duplicateSelected());
    }

    // Delete
    const delBtn = inspector.querySelector('#btn-delete-shape');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (this.selectedShapeId) {
          this.shapes = this.shapes.filter((s) => s.id !== this.selectedShapeId);
          this.selectedShapeId = null;
          this.#recordHistory();
          this.#refreshCanvas();
        }
      });
    }
  }

  #duplicateSelected() {
    const s = this.shapes.find((x) => x.id === this.selectedShapeId);
    if (!s) return;

    const clone = JSON.parse(JSON.stringify(s));
    clone.id = `groove_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;

    const offset = 40;
    if (clone.type === 'rect') {
      clone.x = Math.min(this.doorWidth - clone.w, clone.x + offset);
      clone.y = Math.min(this.doorHeight - clone.h, clone.y + offset);
    } else if (clone.type === 'circle' || clone.type === 'oval') {
      clone.cx = Math.min(this.doorWidth, clone.cx + offset);
      clone.cy = Math.min(this.doorHeight, clone.cy + offset);
    } else if (clone.type === 'line') {
      clone.x1 += offset;
      clone.y1 += offset;
      clone.x2 += offset;
      clone.y2 += offset;
    } else if (clone.type === 'pencil' && clone.points) {
      clone.points = clone.points.map((p) => ({ x: p.x + offset, y: p.y + offset }));
    }

    this.shapes.push(clone);
    this.selectedShapeId = clone.id;
    this.#recordHistory();
    this.#refreshCanvas();
  }

  #nudgeSelected(dx, dy) {
    const s = this.shapes.find((x) => x.id === this.selectedShapeId);
    if (!s) return;

    if (s.type === 'rect') {
      s.x = Math.max(0, Math.min(this.doorWidth - s.w, s.x + dx));
      s.y = Math.max(0, Math.min(this.doorHeight - s.h, s.y + dy));
    } else if (s.type === 'circle' || s.type === 'oval') {
      s.cx = Math.max(0, Math.min(this.doorWidth, s.cx + dx));
      s.cy = Math.max(0, Math.min(this.doorHeight, s.cy + dy));
    } else if (s.type === 'line') {
      s.x1 += dx;
      s.y1 += dy;
      s.x2 += dx;
      s.y2 += dy;
    } else if (s.type === 'pencil' && s.points) {
      s.points = s.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
    }

    this.#recordHistory();
    this.#refreshCanvas();
  }

  #renderPreview(previewGroup) {
    if (!previewGroup) return;
    const gw = this.grooveWidth;
    let html = '';

    switch (this.activeTool) {
      case 'line': {
        let x2 = this.currentX;
        let y2 = this.currentY;
        const dx = Math.abs(x2 - this.startX);
        const dy = Math.abs(y2 - this.startY);
        if (dy < 20) y2 = this.startY;
        if (dx < 20) x2 = this.startX;
        html = `<line x1="${this.startX}" y1="${this.startY}" x2="${x2}" y2="${y2}" stroke="#00d2ff" stroke-width="${gw}" stroke-dasharray="4,4" />`;
        break;
      }
      case 'rect': {
        const rx = Math.min(this.startX, this.currentX);
        const ry = Math.min(this.startY, this.currentY);
        const rw = Math.abs(this.currentX - this.startX);
        const rh = Math.abs(this.currentY - this.startY);
        html = `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="rgba(0, 210, 255, 0.15)" stroke="#00d2ff" stroke-width="${gw}" stroke-dasharray="4,4" />`;
        break;
      }
      case 'circle': {
        const r = Math.round(Math.hypot(this.currentX - this.startX, this.currentY - this.startY));
        html = `<circle cx="${this.startX}" cy="${this.startY}" r="${r}" fill="rgba(0, 210, 255, 0.15)" stroke="#00d2ff" stroke-width="${gw}" stroke-dasharray="4,4" />`;
        break;
      }
      case 'oval': {
        const rxO = Math.round(Math.abs(this.currentX - this.startX));
        const ryO = Math.round(Math.abs(this.currentY - this.startY));
        html = `<ellipse cx="${this.startX}" cy="${this.startY}" rx="${rxO}" ry="${ryO}" fill="rgba(0, 210, 255, 0.15)" stroke="#00d2ff" stroke-width="${gw}" stroke-dasharray="4,4" />`;
        break;
      }
      case 'pencil': {
        if (this.freehandPoints.length >= 2) {
          const d = this.freehandPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
          html = `<path d="${d}" fill="none" stroke="#00d2ff" stroke-width="${gw}" stroke-linecap="round" />`;
        }
        break;
      }
    }

    previewGroup.innerHTML = html;
  }

  #loadTemplate(templateId) {
    const gw = this.grooveWidth;
    const w = this.doorWidth;
    const h = this.doorHeight;

    switch (templateId) {
      case 'ref-6panel':
        this.shapes = this.#getDefaultReferenceShapes();
        break;
      case 'horizontal-5': {
        const hStep = h / 5;
        this.shapes = [];
        for (let i = 1; i < 5; i++) {
          this.shapes.push({
            id: `groove_h_${i}`,
            type: 'line',
            x1: 0,
            y1: Math.round(i * hStep),
            x2: w,
            y2: Math.round(i * hStep),
            grooveWidth: gw
          });
        }
        break;
      }
      case 'center-circle':
        this.shapes = [
          { id: 'groove_center_c1', type: 'circle', cx: Math.round(w / 2), cy: Math.round(h / 2), r: Math.round(w * 0.32), grooveWidth: gw },
          { id: 'groove_center_c2', type: 'circle', cx: Math.round(w / 2), cy: Math.round(h / 2), r: Math.round(w * 0.18), grooveWidth: gw },
          { id: 'groove_h_cross', type: 'line', x1: 0, y1: Math.round(h / 2), x2: w, y2: Math.round(h / 2), grooveWidth: gw }
        ];
        break;
      case 'double-frame':
        this.shapes = [
          { id: 'groove_frame_outer', type: 'rect', x: 80, y: 80, w: w - 160, h: h - 160, grooveWidth: gw },
          { id: 'groove_frame_inner', type: 'rect', x: 160, y: 160, w: w - 320, h: h - 320, grooveWidth: gw }
        ];
        break;
      case 'chevron':
        this.shapes = [];
        const numChevrons = 4;
        const cyStep = h / (numChevrons + 1);
        for (let i = 1; i <= numChevrons; i++) {
          const cy = i * cyStep;
          this.shapes.push({ id: `groove_chev_left_${i}`, type: 'line', x1: 0, y1: cy + 120, x2: Math.round(w / 2), y2: cy, grooveWidth: gw });
          this.shapes.push({ id: `groove_chev_right_${i}`, type: 'line', x1: Math.round(w / 2), y1: cy, x2: w, y2: cy + 120, grooveWidth: gw });
        }
        break;
    }

    this.selectedShapeId = null;
    this.#recordHistory();
    this.#refreshCanvas();
  }

  #recordHistory() {
    const state = JSON.stringify(this.shapes);
    this.history.push(state);
    if (this.history.length > 30) this.history.shift();
    this.redoStack = [];
    this.#updateStats();
  }

  #undo() {
    if (this.history.length <= 1) return;
    const current = this.history.pop();
    this.redoStack.push(current);
    const prev = this.history[this.history.length - 1];
    this.shapes = JSON.parse(prev);
    this.#refreshCanvas();
  }

  #redo() {
    if (this.redoStack.length === 0) return;
    const next = this.redoStack.pop();
    this.history.push(next);
    this.shapes = JSON.parse(next);
    this.#refreshCanvas();
  }

  #refreshCanvasFast() {
    const group = this.container.querySelector('#svg-drawn-shapes-group');
    if (group) group.innerHTML = this.#renderShapesSvg();

    const guidesGroup = this.container.querySelector('#svg-guidelines-group');
    if (guidesGroup) {
      const selected = this.shapes.find((s) => s.id === this.selectedShapeId);
      guidesGroup.innerHTML = this.#renderAutoMeasureGuides(selected);
    }

    const gizmoGroup = this.container.querySelector('#svg-selection-gizmo-group');
    if (gizmoGroup) gizmoGroup.innerHTML = this.#renderSelectionGizmo();

    const inspector = this.container.querySelector('#cad-inspector-bar');
    if (inspector) {
      const selected = this.shapes.find((s) => s.id === this.selectedShapeId);
      inspector.className = `cad-inspector-bar ${selected ? 'visible' : ''}`;
      inspector.innerHTML = this.#renderInspectorHtml(selected);
      this.#attachInspectorListeners();
    }
  }

  #refreshCanvas() {
    this.#refreshCanvasFast();
    this.#updateStats();
  }

  #updateStats() {
    const statsContainer = this.container.querySelector('.canvas-stats');
    if (statsContainer) {
      const totalLinearM = (this.calculateTotalGrooveLength() / 1000).toFixed(2);
      statsContainer.innerHTML = `
        <span class="stat-pill">📏 Door: ${this.doorWidth} × ${this.doorHeight} mm</span>
        <span class="stat-pill">⚡ Elements: ${this.shapes.length}</span>
        <span class="stat-pill highlight">🔪 CNC Cut: ${totalLinearM} m</span>
      `;
    }

    const undoBtn = this.container.querySelector('#cad-btn-undo');
    if (undoBtn) undoBtn.disabled = this.history.length <= 1;

    const redoBtn = this.container.querySelector('#cad-btn-redo');
    if (redoBtn) redoBtn.disabled = this.redoStack.length === 0;
  }
}
