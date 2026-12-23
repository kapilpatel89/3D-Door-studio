// Fabrication & Carpenter Cut-List Generator Modal
import { formatArea, mmToInches, mmToFeetInches } from '../utils/helpers.js';

export class CutListModal {
  constructor(container) {
    this.container = container;
  }

  show(doorBuilder, doorConfig) {
    const { width, height, thickness, grooveWidth, grooveDepth, preset, grooveColorPreset, customShapes } = doorConfig;
    
    let panels = [];
    let totalGrooveLengthMm = 0;

    if (doorBuilder.panelMeshes && doorBuilder.panelMeshes.size > 0) {
      doorBuilder.panelMeshes.forEach((mesh) => {
        panels.push(mesh.userData);
      });
    } else if (preset && preset.calculatePanels) {
      const res = preset.calculatePanels(width, height, grooveWidth);
      panels = res.panels;
    }

    if (customShapes && customShapes.length > 0) {
      customShapes.forEach((s) => {
        if (s.type === 'line') totalGrooveLengthMm += Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
        else if (s.type === 'rect') totalGrooveLengthMm += 2 * (s.w + s.h);
        else if (s.type === 'circle') totalGrooveLengthMm += 2 * Math.PI * s.r;
        else if (s.type === 'oval') totalGrooveLengthMm += Math.PI * (3 * (s.rx + s.ry) - Math.sqrt((3 * s.rx + s.ry) * (s.rx + 3 * s.ry)));
        else if (s.type === 'pencil' && s.points) {
          for (let i = 1; i < s.points.length; i++) {
            totalGrooveLengthMm += Math.hypot(s.points[i].x - s.points[i - 1].x, s.points[i].y - s.points[i - 1].y);
          }
        }
      });
    } else if (preset && preset.calculatePanels) {
      const res = preset.calculatePanels(width, height, grooveWidth);
      res.grooves.forEach((g) => {
        totalGrooveLengthMm += g.length || 0;
      });
    }

    // Calculate metrics
    let totalLaminateAreaSqM = 0;

    const panelRows = panels.map((p, idx) => {
      const pid = p.panelId || p.id;
      const pConfig = doorBuilder.panelConfigs.get(pid);
      const laminate = pConfig ? pConfig.laminateDef : doorConfig.defaultLaminate;
      const grainAngle = pConfig ? pConfig.grainAngle : (p.defaultGrainAngle ?? p.grainAngle ?? 0);
      const area = formatArea(p.width, p.height);
      totalLaminateAreaSqM += (p.width * p.height) / 1000000;

      return `
        <tr>
          <td class="col-num">${idx + 1}</td>
          <td class="col-name"><strong>${p.name}</strong></td>
          <td class="col-dim"><code>${Math.round(p.width)} × ${Math.round(p.height)} mm</code></td>
          <td class="col-dim-in">${mmToInches(p.width)}" × ${mmToInches(p.height)}"</td>
          <td class="col-grain">
            <span class="grain-badge ${grainAngle === 90 ? 'horizontal' : 'vertical'}">
              ${grainAngle === 90 ? '↔ Horizontal' : '↕ Vertical'} (${grainAngle}°)
            </span>
          </td>
          <td class="col-finish">${laminate ? laminate.name : 'Standard'}</td>
          <td class="col-area">${area.sqFeet} sq.ft</td>
        </tr>
      `;
    }).join('');

    const totalAreaSqFt = (totalLaminateAreaSqM * 10.7639).toFixed(2);
    const totalGrooveMeters = (totalGrooveLengthMm / 1000).toFixed(2);
    const standardSheetAreaSqM = 2.44 * 1.22; // ~2.977 sq.m (8ft x 4ft)
    const sheetsNeeded = Math.ceil((totalLaminateAreaSqM * 1.2) / standardSheetAreaSqM); // 20% wastage factor

    const modalHtml = `
      <div class="modal-backdrop" id="cut-list-backdrop">
        <div class="modal-dialog glass-card">
          <div class="modal-header">
            <div class="modal-title-group">
              <span class="modal-icon">📋</span>
              <div>
                <h2 class="modal-title">Door Fabrication Cut-List & CNC Specifications</h2>
                <p class="modal-subtitle">Real-world cutting dimensions for carpentry, laminate sheet sizing and CNC router setup</p>
              </div>
            </div>
            <button class="modal-close-btn" id="modal-close-btn">✕</button>
          </div>

          <div class="modal-body">
            <!-- Summary KPI Cards -->
            <div class="modal-kpi-grid">
              <div class="kpi-card">
                <span class="kpi-label">Door Size</span>
                <span class="kpi-val">${width} × ${height} mm</span>
                <span class="kpi-sub">${mmToFeetInches(width)} × ${mmToFeetInches(height)} (${thickness}mm Core)</span>
              </div>

              <div class="kpi-card">
                <span class="kpi-label">CNC Grooves (${grooveWidth}mm × ${grooveDepth}mm)</span>
                <span class="kpi-val">${totalGrooveMeters} Linear M</span>
                <span class="kpi-sub">${(totalGrooveLengthMm / 304.8).toFixed(1)} Feet Total CNC Run (${grooveColorPreset.name})</span>
              </div>

              <div class="kpi-card">
                <span class="kpi-label">Laminate Net Area</span>
                <span class="kpi-val">${totalAreaSqFt} Sq.Ft</span>
                <span class="kpi-sub">${totalLaminateAreaSqM.toFixed(2)} m² Total Surface</span>
              </div>

              <div class="kpi-card highlight">
                <span class="kpi-label">8ft × 4ft Sheet Estimate</span>
                <span class="kpi-val">${sheetsNeeded} Sheet${sheetsNeeded > 1 ? 's' : ''}</span>
                <span class="kpi-sub">Standard 2440 × 1220mm (incl. grain & cuts)</span>
              </div>
            </div>

            <!-- Detailed Cut-List Table -->
            <div class="table-container">
              <table class="cut-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Component Name</th>
                    <th>Cut Size (mm)</th>
                    <th>Cut Size (Inches)</th>
                    <th>Grain Orientation</th>
                    <th>Laminate / Veneer Finish</th>
                    <th>Area</th>
                  </tr>
                </thead>
                <tbody>
                  ${panelRows}
                </tbody>
              </table>
            </div>

            <!-- Workshop Fabrication Notes -->
            <div class="fab-notes">
              <strong>🛠️ Fabrication & CNC Router Instructions:</strong>
              <ul>
                <li><strong>Groove Cutting:</strong> Cut <code>${grooveWidth}mm</code> width channels at <code>${grooveDepth}mm</code> depth into door substrate core using CNC flat end-mill bit.</li>
                <li><strong>Groove Finish:</strong> Apply <code>${grooveColorPreset.name}</code> spray stain / inlay before laminate skin pressing.</li>
                <li><strong>Laminate Non-Compression:</strong> Cut individual laminate pieces to exact panel bounding sizes listed above. Ensure grain runs in the specified directions (↕ Vertical on vertical strips, ↔ Horizontal on horizontal slats).</li>
                <li><strong>Edge Banding:</strong> 1.0mm matching PVC/edge tape on perimeter door edges.</li>
              </ul>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-modal secondary" id="btn-export-csv">📥 Export CSV Cut-List</button>
            <button class="btn-modal primary" id="btn-print-spec">🖨️ Print / Save PDF Spec Sheet</button>
          </div>
        </div>
      </div>
    `;

    this.container.innerHTML = modalHtml;

    // Attach listeners
    const closeBtn = this.container.querySelector('#modal-close-btn');
    const backdrop = this.container.querySelector('#cut-list-backdrop');

    const closeModal = () => {
      window.removeEventListener('keydown', onEsc);
      this.container.innerHTML = '';
    };

    const onEsc = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onEsc);

    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    // Export CSV
    const csvBtn = this.container.querySelector('#btn-export-csv');
    csvBtn.addEventListener('click', () => {
      this.#exportCsv(panels, doorBuilder, doorConfig);
    });

    // Print
    const printBtn = this.container.querySelector('#btn-print-spec');
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  #exportCsv(panels, doorBuilder, doorConfig) {
    let csv = 'Item,Component,Width_mm,Height_mm,Width_in,Height_in,Grain_Direction,Laminate_Finish,Area_sqft\n';
    panels.forEach((p, idx) => {
      const pid = p.panelId || p.id;
      const pConfig = doorBuilder.panelConfigs.get(pid);
      const laminate = pConfig ? pConfig.laminateDef : doorConfig.defaultLaminate;
      const grainAngle = pConfig ? pConfig.grainAngle : (p.defaultGrainAngle ?? p.grainAngle ?? 0);
      const area = formatArea(p.width, p.height);
      const safeName = (p.name || 'Panel').replace(/"/g, '""');
      const safeLam = (laminate ? laminate.name : 'Standard').replace(/"/g, '""');

      csv += `"${idx + 1}","${safeName}","${Math.round(p.width)}","${Math.round(p.height)}","${mmToInches(p.width)}","${mmToInches(p.height)}","${grainAngle === 90 ? 'Horizontal' : 'Vertical'}","${safeLam}","${area.sqFeet}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Door_CutList_${doorConfig.width}x${doorConfig.height}mm.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
