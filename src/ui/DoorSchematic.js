// 2D Interactive Door Schematic and Panel Selector

export class DoorSchematic {
  constructor(container, onSelectCallback) {
    this.container = container;
    this.onSelect = onSelectCallback;
    this.selectedPanelId = null;
    this.doorWidth = 900;
    this.doorHeight = 2100;
    this.grooveWidth = 6.0;
  }

  setContainer(container) {
    this.container = container;
  }

  render(preset, doorWidth, doorHeight, grooveWidth, selectedPanelId, panelConfigs, doorBuilder = null) {
    if (!this.container) return;

    this.doorWidth = doorWidth;
    this.doorHeight = doorHeight;
    this.grooveWidth = grooveWidth;
    this.selectedPanelId = selectedPanelId;

    let panels = [];
    if (doorBuilder && doorBuilder.panelMeshes && doorBuilder.panelMeshes.size > 0) {
      doorBuilder.panelMeshes.forEach((mesh) => {
        panels.push(mesh.userData);
      });
    } else if (preset && preset.calculatePanels) {
      const res = preset.calculatePanels(doorWidth, doorHeight, grooveWidth);
      panels = res.panels;
    }

    const svgAspect = doorHeight / doorWidth;
    const svgWidth = 140;
    const svgHeight = Math.round(svgWidth * svgAspect);

    let html = `
      <div class="schematic-wrapper">
        <div class="schematic-header">
          <span class="schematic-title">Interactive Door Map (Click Any Box)</span>
          <span class="schematic-badge">${panels.length} Pieces</span>
        </div>
        <div class="schematic-canvas-container" style="height: ${Math.min(svgHeight + 20, 240)}px;">
          <svg viewBox="0 0 ${doorWidth} ${doorHeight}" class="door-svg" xmlns="http://www.w3.org/2000/svg">
            <!-- Background Door Substrate (Black Groove Background) -->
            <rect x="0" y="0" width="${doorWidth}" height="${doorHeight}" fill="#121214" rx="4" />
    `;

    // Draw Panels
    panels.forEach((p) => {
      const isSelected = p.panelId ? (p.panelId === this.selectedPanelId) : (p.id === this.selectedPanelId);
      const pid = p.panelId || p.id;
      const config = panelConfigs ? panelConfigs.get(pid) : null;
      const laminate = config ? config.laminateDef : null;
      const grainAngle = config ? config.grainAngle : (p.defaultGrainAngle ?? p.grainAngle ?? 0);

      let fillStyle = '#8c4e20';
      if (laminate) {
        if (laminate.baseColor) fillStyle = laminate.baseColor;
      }
      if (config && config.tintColor && config.tintColor !== '#ffffff') {
        fillStyle = config.tintColor;
      }

      // Invert Y coordinate for SVG standard top-down (y=0 at top)
      const svgY = doorHeight - p.y - p.height;
      const strokeStyle = isSelected ? '#00d2ff' : 'rgba(255,255,255,0.3)';
      const strokeW = isSelected ? '10' : '3';

      let shapeSvg = '';
      if (p.shapeType === 'semicircle' || p.shapeType === 'semioval') {
        const rx = p.rx || p.radius || p.width;
        const ry = p.ry || p.radius || p.height / 2;
        const cx = p.cx || (p.x + rx);
        const cy = p.cy ? (doorHeight - p.cy) : (svgY + ry);
        const alpha = p.alpha !== undefined ? p.alpha : Math.PI / 2;

        const xCut = cx + rx * Math.cos(alpha);
        const yTop = cy - ry * Math.sin(alpha);
        const yBottom = cy + ry * Math.sin(alpha);

        if (p.side === 'left') {
          const largeArc = alpha > Math.PI / 2 ? 0 : 1;
          shapeSvg = `<path d="M ${xCut} ${yTop} A ${rx} ${ry} 0 ${largeArc} 0 ${xCut} ${yBottom} Z" fill="${fillStyle}" stroke="${strokeStyle}" stroke-width="${strokeW}" class="svg-panel-rect" />`;
        } else if (p.side === 'right') {
          const largeArc = alpha > Math.PI / 2 ? 1 : 0;
          shapeSvg = `<path d="M ${xCut} ${yTop} A ${rx} ${ry} 0 ${largeArc} 1 ${xCut} ${yBottom} Z" fill="${fillStyle}" stroke="${strokeStyle}" stroke-width="${strokeW}" class="svg-panel-rect" />`;
        } else if (p.side === 'top') {
          shapeSvg = `<path d="M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy} Z" fill="${fillStyle}" stroke="${strokeStyle}" stroke-width="${strokeW}" class="svg-panel-rect" />`;
        } else {
          shapeSvg = `<path d="M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy} Z" fill="${fillStyle}" stroke="${strokeStyle}" stroke-width="${strokeW}" class="svg-panel-rect" />`;
        }
      } else if (p.shapeType === 'circle' || p.radius) {
        const r = p.radius || p.width / 2;
        const cx = p.x + r;
        const cy = svgY + r;
        shapeSvg = `
          <circle
            cx="${cx}"
            cy="${cy}"
            r="${r}"
            fill="${fillStyle}"
            stroke="${strokeStyle}"
            stroke-width="${strokeW}"
            class="svg-panel-rect"
          />
        `;
      } else if (p.shapeType === 'oval' || (p.rx && p.ry)) {
        const rx = p.rx || p.width / 2;
        const ry = p.ry || p.height / 2;
        const cx = p.x + rx;
        const cy = svgY + ry;
        shapeSvg = `
          <ellipse
            cx="${cx}"
            cy="${cy}"
            rx="${rx}"
            ry="${ry}"
            fill="${fillStyle}"
            stroke="${strokeStyle}"
            stroke-width="${strokeW}"
            class="svg-panel-rect"
          />
        `;
      } else {
        shapeSvg = `
          <rect
            x="${p.x}"
            y="${svgY}"
            width="${p.width}"
            height="${p.height}"
            fill="${fillStyle}"
            stroke="${strokeStyle}"
            stroke-width="${strokeW}"
            rx="3"
            class="svg-panel-rect"
          />
        `;
      }

      html += `
        <g class="svg-panel-group ${isSelected ? 'selected' : ''}" data-panel-id="${pid}">
          ${shapeSvg}
          <!-- Grain indicator arrow & label -->
          <text
            x="${p.x + p.width / 2}"
            y="${svgY + p.height / 2}"
            text-anchor="middle"
            dominant-baseline="central"
            fill="${isSelected ? '#ffffff' : 'rgba(255,255,255,0.9)'}"
            font-size="${Math.min(p.width * 0.18, p.height * 0.38, 44)}"
            font-weight="bold"
            pointer-events="none"
          >
            ${grainAngle === 90 ? '↔' : '↕'} ${p.name ? (p.name.includes('Slat') ? p.name.replace('Right Horizontal Slat ', 'S') : (p.name.includes('Left') ? 'L-Vert' : (p.name.includes('Inlay') ? p.name.replace(' Inlay', '') : p.name.substring(0, 7)))) : ''}
          </text>
        </g>
      `;
    });

    html += `
          </svg>
        </div>
      </div>
    `;

    this.container.innerHTML = html;

    // Attach click listeners
    const groups = this.container.querySelectorAll('.svg-panel-group');
    groups.forEach((g) => {
      g.addEventListener('click', () => {
        const panelId = g.getAttribute('data-panel-id');
        if (this.onSelect) {
          this.onSelect(panelId);
        }
      });
    });
  }

  setSelected(panelId) {
    this.selectedPanelId = panelId;
    if (!this.container) return;
    const groups = this.container.querySelectorAll('.svg-panel-group');
    groups.forEach((g) => {
      if (g.getAttribute('data-panel-id') === panelId) {
        g.classList.add('selected');
        const rect = g.querySelector('.svg-panel-rect');
        if (rect) {
          rect.setAttribute('stroke', '#00d2ff');
          rect.setAttribute('stroke-width', '12');
        }
      } else {
        g.classList.remove('selected');
        const rect = g.querySelector('.svg-panel-rect');
        if (rect) {
          rect.setAttribute('stroke', 'rgba(255,255,255,0.25)');
          rect.setAttribute('stroke-width', '3');
        }
      }
    });
  }
}
