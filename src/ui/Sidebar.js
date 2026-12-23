import { LAMINATE_CATEGORIES, LAMINATE_LIBRARY } from '../config/laminates.js';
import { GROOVE_COLOR_PRESETS, DOOR_PRESETS } from '../config/presets.js';
import { HARDWARE_TYPES, HARDWARE_FINISHES } from '../config/hardware.js';
import { formatArea, mmToFeetInches } from '../utils/helpers.js';

export class Sidebar {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks;
    
    this.activeTab = 'laminates'; // 'laminates', 'grooves', 'hardware', 'dimensions'
    this.selectedCategory = 'all';
    this.searchQuery = '';
    this.targetMode = 'selected'; // 'selected' or 'all'
    this.selectedPanelId = 'p_left_vert';
    this.currentDoorConfig = null;
    this.doorBuilder = null;
    this.customLaminates = [];
  }

  init(doorBuilder, doorConfig) {
    this.doorBuilder = doorBuilder;
    this.currentDoorConfig = doorConfig;
    this.render();
  }

  updateSelectedPanel(panelId, panelData) {
    this.selectedPanelId = panelId;
    const infoContainer = this.container.querySelector('.panel-target-info');
    if (infoContainer) {
      infoContainer.innerHTML = this.#renderPanelInfoHtml(panelId, panelData);
      this.#attachPanelInfoListeners();
    }
    this.updateActiveLaminateCard();
  }

  updateActiveLaminateCard() {
    let currentLamId = null;
    if (this.doorBuilder) {
      const cfg = this.doorBuilder.panelConfigs.get(this.selectedPanelId);
      if (cfg && cfg.laminateDef) {
        currentLamId = cfg.laminateDef.id;
      } else if (this.currentDoorConfig && this.currentDoorConfig.defaultLaminate) {
        currentLamId = this.currentDoorConfig.defaultLaminate.id;
      }
    }

    const cards = this.container.querySelectorAll('.laminate-card');
    cards.forEach((card) => {
      const lamId = card.getAttribute('data-laminate-id');
      if (lamId === currentLamId) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
    });
  }

  render() {
    this.container.innerHTML = `
      <aside class="studio-sidebar" id="main-sidebar">
        <!-- Mobile Drawer Header & Drag Handle -->
        <div class="mobile-drawer-header">
          <div class="drawer-drag-pill"></div>
          <div class="drawer-title-row">
            <span class="drawer-title">🎨 Customize Door</span>
            <button id="btn-close-mobile-drawer" class="btn-drawer-close" title="Close Panel">✕</button>
          </div>
        </div>

        <!-- Navigation Tabs -->
        <nav class="sidebar-tabs">
          <button class="tab-btn ${this.activeTab === 'laminates' ? 'active' : ''}" data-tab="laminates">
            <span class="tab-icon">✨</span>
            <span class="tab-label">Laminates</span>
          </button>
          <button class="tab-btn ${this.activeTab === 'grooves' ? 'active' : ''}" data-tab="grooves">
            <span class="tab-icon">📐</span>
            <span class="tab-label">6mm Grooves</span>
          </button>
          <button class="tab-btn ${this.activeTab === 'hardware' ? 'active' : ''}" data-tab="hardware">
            <span class="tab-icon">🚪</span>
            <span class="tab-label">Hardware</span>
          </button>
          <button class="tab-btn ${this.activeTab === 'dimensions' ? 'active' : ''}" data-tab="dimensions">
            <span class="tab-icon">📏</span>
            <span class="tab-label">Specs</span>
          </button>
        </nav>

        <!-- Tab Content Body -->
        <div class="sidebar-content-scroll">
          ${this.#renderActiveTabContent()}
        </div>
      </aside>
    `;

    this.#attachTabListeners();
    this.updateActiveLaminateCard();

    // Mobile close button listener
    const closeBtn = this.container.querySelector('#btn-close-mobile-drawer');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        const sidebar = document.getElementById('main-sidebar');
        if (sidebar) sidebar.classList.remove('mobile-open');
        document.body.classList.remove('drawer-active');
      });
    }
  }

  #renderActiveTabContent() {
    switch (this.activeTab) {
      case 'laminates':
        return this.#renderLaminatesTab();
      case 'grooves':
        return this.#renderGroovesTab();
      case 'hardware':
        return this.#renderHardwareTab();
      case 'dimensions':
        return this.#renderDimensionsTab();
      default:
        return '';
    }
  }

  // --- 1. LAMINATES TAB ---
  #renderLaminatesTab() {
    const mesh = this.doorBuilder ? this.doorBuilder.panelMeshes.get(this.selectedPanelId) : null;
    const panelData = mesh ? mesh.userData : null;

    return `
      <div class="tab-section">
        <!-- Target Selection Control (Selected Box vs Whole Door) -->
        <div class="glass-card target-selector-card">
          <div class="card-label">Apply Finish To:</div>
          <div class="target-toggle-group">
            <button class="target-btn ${this.targetMode === 'selected' ? 'active' : ''}" data-target-mode="selected">
              🎯 Selected Box
            </button>
            <button class="target-btn ${this.targetMode === 'all' ? 'active' : ''}" data-target-mode="all">
              🚪 Entire Door (All)
            </button>
          </div>
          
          <!-- Selected Panel Info & Grain Direction -->
          <div class="panel-target-info">
            ${this.#renderPanelInfoHtml(this.selectedPanelId, panelData)}
          </div>
        </div>

        <!-- 2D Door Schematic Mount -->
        <div id="sidebar-schematic-mount" class="schematic-sidebar-box"></div>

        <!-- Custom CAD Drawing Launch Button -->
        <button id="sidebar-btn-draw-custom" class="cad-launch-btn">
          <span class="btn-icon">✏️</span>
          <div class="btn-text-block">
            <strong>Draw Custom Door Grooves</strong>
            <span>Pencil, Lines, Rectangles, Circles & Ovals</span>
          </div>
        </button>

        <!-- Custom Upload Laminate Area -->
        <div class="glass-card custom-upload-card">
          <div class="upload-header">
            <span class="upload-title">📁 Upload Custom Laminate Image</span>
            <span class="upload-subtitle">No compression / Auto-cropped to panel</span>
          </div>
          <label class="upload-dropzone" for="custom-laminate-input">
            <input type="file" id="custom-laminate-input" accept="image/png, image/jpeg, image/webp" style="display: none;" />
            <div class="dropzone-content">
              <span class="dropzone-icon">📷</span>
              <span class="dropzone-text">Click to upload sample image</span>
              <span class="dropzone-hint">PNG, JPG, WebP (Real-scale mapped)</span>
            </div>
          </label>
        </div>

        <!-- Laminate Library Catalog -->
        <div class="catalog-section">
          <div class="catalog-header">
            <span class="section-title">Laminate & Veneer Library</span>
          </div>

          <!-- Quick Search Input -->
          <div class="laminate-search-box">
            <span class="search-icon">🔍</span>
            <input
              type="search"
              id="laminate-search-input"
              class="laminate-search-input"
              placeholder="Search teak, walnut, marble, matte..."
              value="${this.searchQuery.replace(/"/g, '&quot;')}"
              autocomplete="off"
            />
          </div>

          <!-- Category Filter Pills -->
          <div class="category-pills-row">
            ${LAMINATE_CATEGORIES.map((cat) => `
              <button class="pill-btn ${this.selectedCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
                ${cat.name}
              </button>
            `).join('')}
          </div>

          <!-- Laminate Grid -->
          <div class="laminates-grid">
            ${this.#renderLaminateGridItems()}
          </div>
        </div>
      </div>
    `;
  }

  #renderPanelInfoHtml(panelId, panelData) {
    if (this.targetMode === 'all') {
      return `
        <div class="target-all-banner">
          <span>✨ Applying changes across all door panels simultaneously</span>
        </div>
      `;
    }

    if (!panelData) {
      return `<div class="target-none">Select a panel on the 3D door or schematic map</div>`;
    }

    const config = this.doorBuilder ? this.doorBuilder.panelConfigs.get(panelId) : null;
    const grainAngle = config ? config.grainAngle : (panelData.defaultGrainAngle ?? 0);
    const scale = config ? (config.scale ?? 1.0) : 1.0;
    const tint = config ? (config.tintColor ?? '#ffffff') : '#ffffff';
    const lamName = config && config.laminateDef ? config.laminateDef.name : (this.currentDoorConfig ? this.currentDoorConfig.defaultLaminate.name : 'Teak');
    const area = formatArea(panelData.width, panelData.height);

    return `
      <div class="panel-details-box">
        <div class="panel-meta-row">
          <span class="panel-name-tag">${panelData.name}</span>
          <span class="panel-dim-tag">${panelData.width} × ${Math.round(panelData.height)} mm (${area.sqFeet} sq.ft)</span>
        </div>
        <div class="panel-current-laminate">
          <span class="active-lam-label">Current Finish:</span>
          <strong class="active-lam-name">${lamName}</strong>
        </div>

        <div class="grain-control-row">
          <span class="grain-label">Grain Direction:</span>
          <div class="grain-btn-group">
            <button class="grain-btn ${grainAngle === 0 ? 'active' : ''}" data-grain="0">
              ↕ Vertical (0°)
            </button>
            <button class="grain-btn ${grainAngle === 90 ? 'active' : ''}" data-grain="90">
              ↔ Horizontal (90°)
            </button>
          </div>
        </div>

        <div class="fine-tune-accordion">
          <details open>
            <summary class="accordion-title">⚙️ Grain Scale, Angle & Live Tint</summary>
            <div class="fine-tune-body">
              <div class="control-slider-group">
                <div class="slider-header">
                  <span>Grain Angle</span>
                  <span id="grain-angle-val">${grainAngle}°</span>
                </div>
                <input type="range" id="grain-angle-slider" min="0" max="180" step="5" value="${grainAngle}" />
              </div>

              <div class="control-slider-group">
                <div class="slider-header">
                  <span>Texture Scale</span>
                  <span id="grain-scale-val">${scale.toFixed(1)}x</span>
                </div>
                <input type="range" id="grain-scale-slider" min="0.5" max="3.0" step="0.1" value="${scale}" />
              </div>

              <div class="control-color-group">
                <span>Custom Color Tint:</span>
                <input type="color" id="panel-tint-picker" value="${tint === '#ffffff' ? '#ffffff' : tint}" />
                <button id="reset-tint-btn" class="reset-tint-btn" title="Reset Tint">Reset</button>
              </div>
            </div>
          </details>
        </div>
      </div>
    `;
  }

  #renderLaminateGridItems() {
    let list = [...this.customLaminates, ...LAMINATE_LIBRARY];
    if (this.selectedCategory !== 'all') {
      list = list.filter((l) => l.category === this.selectedCategory || l.category === 'custom');
    }
    const q = (this.searchQuery || '').trim().toLowerCase();
    if (q) {
      list = list.filter((l) =>
        (l.name && l.name.toLowerCase().includes(q)) ||
        (l.category && l.category.toLowerCase().includes(q)) ||
        (l.tag && l.tag.toLowerCase().includes(q))
      );
    }

    if (list.length === 0) {
      return `<div class="empty-catalog-state">No finishes match "${this.searchQuery}". Try another keyword or category.</div>`;
    }

    let currentLamId = null;
    if (this.doorBuilder) {
      const cfg = this.doorBuilder.panelConfigs.get(this.selectedPanelId);
      if (cfg && cfg.laminateDef) {
        currentLamId = cfg.laminateDef.id;
      }
    }

    return list.map((lam) => {
      const isCustom = lam.type === 'custom-image';
      const isActive = lam.id === currentLamId;
      const bgStyle = isCustom
        ? `background-image: url('${lam.previewUrl}'); background-size: cover;`
        : `background: ${lam.previewGradient || lam.baseColor};`;

      return `
        <div class="laminate-card ${isActive ? 'active' : ''}" data-laminate-id="${lam.id}" title="${lam.name}">
          <div class="laminate-preview-swatch" style="${bgStyle}">
            ${lam.tag ? `<span class="laminate-tag">${lam.tag}</span>` : ''}
            ${isCustom ? `<span class="laminate-tag custom">Custom</span>` : ''}
            <span class="active-checkmark">✓</span>
          </div>
          <div class="laminate-info">
            <span class="laminate-title">${lam.name}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // --- 2. GROOVES TAB ---
  #renderGroovesTab() {
    const gw = this.doorBuilder ? this.doorBuilder.grooveWidth : 6.0;
    const gd = this.doorBuilder ? this.doorBuilder.grooveDepth : 4.0;
    const currColorPreset = this.doorBuilder ? this.doorBuilder.grooveColorPreset : GROOVE_COLOR_PRESETS[0];

    return `
      <div class="tab-section">
        <div class="glass-card">
          <div class="card-header">
            <span class="card-title">CNC Groove Cutting Specifications</span>
            <span class="card-badge">Precision CNC</span>
          </div>
          <p class="card-desc">
            Controls the recessed groove channels separating door laminate panels. Depth creates natural 3D inner shadows.
          </p>

          <!-- Groove Width -->
          <div class="control-slider-group">
            <div class="slider-header">
              <span>Groove Width</span>
              <span class="val-badge" id="groove-width-val">${gw} mm</span>
            </div>
            <input type="range" id="groove-width-slider" min="3" max="12" step="0.5" value="${gw}" />
            <div class="slider-ticks">
              <span>3mm</span>
              <span>6mm (Standard)</span>
              <span>12mm</span>
            </div>
          </div>

          <!-- Groove Depth -->
          <div class="control-slider-group" style="margin-top: 20px;">
            <div class="slider-header">
              <span>Cutting Depth</span>
              <span class="val-badge" id="groove-depth-val">${gd} mm</span>
            </div>
            <input type="range" id="groove-depth-slider" min="1" max="8" step="0.5" value="${gd}" />
            <div class="slider-ticks">
              <span>1mm</span>
              <span>4mm (Standard)</span>
              <span>8mm</span>
            </div>
          </div>
        </div>

        <!-- Groove Color & Finish -->
        <div class="glass-card" style="margin-top: 16px;">
          <div class="card-header">
            <span class="card-title">Groove Channel Finish / Inlay</span>
          </div>

          <div class="groove-colors-grid">
            ${GROOVE_COLOR_PRESETS.map((g) => `
              <div class="groove-color-card ${currColorPreset && currColorPreset.id === g.id ? 'active' : ''}" data-groove-color="${g.id}">
                <span class="color-swatch-circle" style="background-color: ${g.color}; border: 1px solid rgba(255,255,255,0.2);"></span>
                <span class="color-name">${g.name}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // --- 3. HARDWARE TAB ---
  #renderHardwareTab() {
    const currHw = this.currentDoorConfig ? this.currentDoorConfig.hardwareType : HARDWARE_TYPES[0];
    const currFinish = this.currentDoorConfig ? this.currentDoorConfig.hardwareFinish : HARDWARE_FINISHES[0];
    const frameVisible = this.currentDoorConfig ? this.currentDoorConfig.frameVisible : true;

    return `
      <div class="tab-section">
        <div class="glass-card">
          <div class="card-header">
            <span class="card-title">Door Handle & Lock Style</span>
          </div>

          <div class="hardware-types-list">
            ${HARDWARE_TYPES.map((h) => `
              <div class="hardware-card ${currHw.id === h.id ? 'active' : ''}" data-hw-id="${h.id}">
                <div class="hw-info">
                  <span class="hw-name">${h.name}</span>
                  <span class="hw-desc">${h.description}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="glass-card" style="margin-top: 16px;">
          <div class="card-header">
            <span class="card-title">Hardware Finish</span>
          </div>
          <div class="hw-finishes-grid">
            ${HARDWARE_FINISHES.map((f) => `
              <div class="hw-finish-card ${currFinish.id === f.id ? 'active' : ''}" data-hw-finish="${f.id}">
                <span class="color-swatch-circle" style="background-color: ${f.color};"></span>
                <span class="color-name">${f.name}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="glass-card" style="margin-top: 16px;">
          <div class="card-header">
            <span class="card-title">Surrounding Frame & Wall</span>
          </div>
          <div class="toggle-row">
            <span>Show Door Frame & Architrave</span>
            <label class="switch">
              <input type="checkbox" id="toggle-frame-checkbox" ${frameVisible ? 'checked' : ''} />
              <span class="slider round"></span>
            </label>
          </div>
        </div>
      </div>
    `;
  }

  // --- 4. DIMENSIONS & PRESETS TAB ---
  #renderDimensionsTab() {
    const currPreset = this.currentDoorConfig ? this.currentDoorConfig.preset : DOOR_PRESETS[0];
    const dw = this.doorBuilder ? this.doorBuilder.doorWidth : 900;
    const dh = this.doorBuilder ? this.doorBuilder.doorHeight : 2100;
    const dt = this.doorBuilder ? this.doorBuilder.doorThickness : 38;

    return `
      <div class="tab-section">
        <!-- Door Groove Design Presets -->
        <div class="glass-card">
          <div class="card-header">
            <span class="card-title">Door Groove Layouts</span>
          </div>

          <button id="sidebar-btn-draw-custom-2" class="cad-launch-btn" style="margin-bottom: 14px;">
            <span class="btn-icon">✏️</span>
            <div class="btn-text-block">
              <strong>Open Groove CAD Studio</strong>
              <span>Draw pencil, box, circle & oval inlays</span>
            </div>
          </button>

          <div class="presets-list">
            ${currPreset && currPreset.id === 'custom_drawn' ? `
              <div class="preset-card active" data-preset-id="custom_drawn">
                <div class="preset-info">
                  <span class="preset-name">${currPreset.name}</span>
                  <span class="preset-desc">${currPreset.description || 'Active custom CNC groove design'}</span>
                </div>
              </div>
            ` : ''}
            ${DOOR_PRESETS.map((p) => `
              <div class="preset-card ${currPreset && currPreset.id === p.id ? 'active' : ''}" data-preset-id="${p.id}">
                <div class="preset-info">
                  <span class="preset-name">${p.name}</span>
                  <span class="preset-desc">${p.description}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Physical Dimensions Inputs -->
        <div class="glass-card" style="margin-top: 16px;">
          <div class="card-header">
            <span class="card-title">Custom Door Physical Dimensions</span>
          </div>

          <div class="dimension-inputs-grid">
            <div class="dim-field">
              <label>Door Height (mm)</label>
              <input type="number" id="dim-height-input" value="${dh}" min="1800" max="2700" step="10" />
              <span class="dim-ft">${mmToFeetInches(dh)}</span>
            </div>

            <div class="dim-field">
              <label>Door Width (mm)</label>
              <input type="number" id="dim-width-input" value="${dw}" min="600" max="1200" step="10" />
              <span class="dim-ft">${mmToFeetInches(dw)}</span>
            </div>

            <div class="dim-field">
              <label>Door Thickness (mm)</label>
              <input type="number" id="dim-thick-input" value="${dt}" min="30" max="55" step="1" />
              <span class="dim-ft">${(dt / 25.4).toFixed(2)}"</span>
            </div>
          </div>

          <button id="apply-dimensions-btn" class="primary-action-btn" style="margin-top: 16px;">
            Apply Dimension Changes
          </button>
        </div>
      </div>
    `;
  }

  // --- Event Listeners Attachment ---
  #attachTabListeners() {
    // Navigation Tabs
    const tabBtns = this.container.querySelectorAll('.tab-btn');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.getAttribute('data-tab');
        this.render();
        if (this.callbacks.onTabChange) this.callbacks.onTabChange(this.activeTab);
      });
    });

    // Target Mode (Selected Box vs Entire Door)
    const targetBtns = this.container.querySelectorAll('.target-btn');
    targetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.targetMode = btn.getAttribute('data-target-mode');
        this.render();
        if (this.callbacks.onTargetChange) this.callbacks.onTargetChange(this.targetMode);
      });
    });

    // Category Filter Pills
    const pills = this.container.querySelectorAll('.pill-btn');
    pills.forEach((p) => {
      p.addEventListener('click', () => {
        this.selectedCategory = p.getAttribute('data-cat');
        const grid = this.container.querySelector('.laminates-grid');
        if (grid) grid.innerHTML = this.#renderLaminateGridItems();
        pills.forEach((x) => x.classList.remove('active'));
        p.classList.add('active');
        this.#attachLaminateCardListeners();
      });
    });

    // Live Laminate Search
    const searchInput = this.container.querySelector('#laminate-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        const grid = this.container.querySelector('.laminates-grid');
        if (grid) {
          grid.innerHTML = this.#renderLaminateGridItems();
          this.#attachLaminateCardListeners();
        }
      });
    }

    // Launch Custom CAD Groove Designer
    const drawBtn1 = this.container.querySelector('#sidebar-btn-draw-custom');
    if (drawBtn1) {
      drawBtn1.addEventListener('click', () => {
        if (this.callbacks.onOpenDesigner) this.callbacks.onOpenDesigner();
      });
    }

    const drawBtn2 = this.container.querySelector('#sidebar-btn-draw-custom-2');
    if (drawBtn2) {
      drawBtn2.addEventListener('click', () => {
        if (this.callbacks.onOpenDesigner) this.callbacks.onOpenDesigner();
      });
    }

    this.#attachLaminateCardListeners();
    this.#attachPanelInfoListeners();
    this.#attachCustomUploadListener();
    this.#attachGrooveListeners();
    this.#attachHardwareListeners();
    this.#attachDimensionListeners();
  }

  #attachLaminateCardListeners() {
    const cards = this.container.querySelectorAll('.laminate-card');
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        const lamId = card.getAttribute('data-laminate-id');
        const allLams = [...this.customLaminates, ...LAMINATE_LIBRARY];
        const laminateDef = allLams.find((l) => l.id === lamId);

        if (laminateDef && this.callbacks.onLaminateChange) {
          const target = this.targetMode === 'all' ? 'all' : this.selectedPanelId;
          this.callbacks.onLaminateChange(target, laminateDef);
          
          cards.forEach((c) => c.classList.remove('active'));
          card.classList.add('active');

          // Update active laminate label in panel info
          const activeNameEl = this.container.querySelector('.active-lam-name');
          if (activeNameEl) activeNameEl.textContent = laminateDef.name;
        }
      });
    });
  }

  #attachPanelInfoListeners() {
    // Grain Angle Buttons (0 vs 90)
    const grainBtns = this.container.querySelectorAll('.grain-btn');
    grainBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const grainAngle = parseInt(btn.getAttribute('data-grain'), 10);
        if (this.callbacks.onGrainChange) {
          const target = this.targetMode === 'all' ? 'all' : this.selectedPanelId;
          this.callbacks.onGrainChange(target, { grainAngle });
          
          grainBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const valSpan = this.container.querySelector('#grain-angle-val');
          if (valSpan) valSpan.textContent = `${grainAngle}°`;
          const slider = this.container.querySelector('#grain-angle-slider');
          if (slider) slider.value = grainAngle;
        }
      });
    });

    // Grain Angle Slider
    const angleSlider = this.container.querySelector('#grain-angle-slider');
    if (angleSlider) {
      angleSlider.addEventListener('input', (e) => {
        const angle = parseInt(e.target.value, 10);
        const valSpan = this.container.querySelector('#grain-angle-val');
        if (valSpan) valSpan.textContent = `${angle}°`;
        if (this.callbacks.onGrainChange) {
          const target = this.targetMode === 'all' ? 'all' : this.selectedPanelId;
          this.callbacks.onGrainChange(target, { grainAngle: angle });
        }
      });
    }

    // Scale Slider
    const scaleSlider = this.container.querySelector('#grain-scale-slider');
    if (scaleSlider) {
      scaleSlider.addEventListener('input', (e) => {
        const scale = parseFloat(e.target.value);
        const valSpan = this.container.querySelector('#grain-scale-val');
        if (valSpan) valSpan.textContent = `${scale.toFixed(1)}x`;
        if (this.callbacks.onGrainChange) {
          const target = this.targetMode === 'all' ? 'all' : this.selectedPanelId;
          this.callbacks.onGrainChange(target, { scale });
        }
      });
    }

    // Tint Picker
    const tintPicker = this.container.querySelector('#panel-tint-picker');
    if (tintPicker) {
      tintPicker.addEventListener('input', (e) => {
        const tintColor = e.target.value;
        if (this.callbacks.onGrainChange) {
          const target = this.targetMode === 'all' ? 'all' : this.selectedPanelId;
          this.callbacks.onGrainChange(target, { tintColor });
        }
      });
    }

    const resetTintBtn = this.container.querySelector('#reset-tint-btn');
    if (resetTintBtn) {
      resetTintBtn.addEventListener('click', () => {
        if (tintPicker) tintPicker.value = '#ffffff';
        if (this.callbacks.onGrainChange) {
          const target = this.targetMode === 'all' ? 'all' : this.selectedPanelId;
          this.callbacks.onGrainChange(target, { tintColor: null });
        }
      });
    }
  }

  #attachCustomUploadListener() {
    const input = this.container.querySelector('#custom-laminate-input');
    const dropzone = this.container.querySelector('.upload-dropzone');

    const handleFile = (file) => {
      if (!file || !this.callbacks.onCustomUpload) return;
      if (!file.type.startsWith('image/')) {
        if (window.doorStudio) window.doorStudio.showToast('⚠️ Please select a valid PNG, JPG, or WebP image.');
        return;
      }
      this.callbacks.onCustomUpload(file, (customDef) => {
        this.customLaminates.unshift(customDef);
        this.render();
      });
    };

    if (input) {
      input.addEventListener('change', (e) => {
        const file = e.target.files[0];
        handleFile(file);
        input.value = ''; // Allow re-uploading the same file
      });
    }

    if (dropzone) {
      ['dragenter', 'dragover'].forEach((evtName) => {
        dropzone.addEventListener(evtName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.add('drag-over');
        });
      });
      ['dragleave', 'drop'].forEach((evtName) => {
        dropzone.addEventListener(evtName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.remove('drag-over');
        });
      });
      dropzone.addEventListener('drop', (e) => {
        const file = e.dataTransfer?.files?.[0];
        handleFile(file);
      });
    }
  }

  #attachGrooveListeners() {
    const gwSlider = this.container.querySelector('#groove-width-slider');
    if (gwSlider) {
      gwSlider.addEventListener('input', (e) => {
        const gw = parseFloat(e.target.value);
        const valSpan = this.container.querySelector('#groove-width-val');
        if (valSpan) valSpan.textContent = `${gw} mm`;
        if (this.callbacks.onGrooveChange) {
          this.callbacks.onGrooveChange({ grooveWidth: gw });
        }
      });
    }

    const gdSlider = this.container.querySelector('#groove-depth-slider');
    if (gdSlider) {
      gdSlider.addEventListener('input', (e) => {
        const gd = parseFloat(e.target.value);
        const valSpan = this.container.querySelector('#groove-depth-val');
        if (valSpan) valSpan.textContent = `${gd} mm`;
        if (this.callbacks.onGrooveChange) {
          this.callbacks.onGrooveChange({ grooveDepth: gd });
        }
      });
    }

    const colorCards = this.container.querySelectorAll('.groove-color-card');
    colorCards.forEach((c) => {
      c.addEventListener('click', () => {
        const colorId = c.getAttribute('data-groove-color');
        const colorPreset = GROOVE_COLOR_PRESETS.find((x) => x.id === colorId);
        if (colorPreset && this.callbacks.onGrooveChange) {
          this.callbacks.onGrooveChange({ grooveColorPreset: colorPreset });
          colorCards.forEach((x) => x.classList.remove('active'));
          c.classList.add('active');
        }
      });
    });
  }

  #attachHardwareListeners() {
    const hwCards = this.container.querySelectorAll('.hardware-card');
    hwCards.forEach((card) => {
      card.addEventListener('click', () => {
        const hwId = card.getAttribute('data-hw-id');
        const hwType = HARDWARE_TYPES.find((x) => x.id === hwId);
        if (hwType && this.callbacks.onHardwareChange) {
          this.callbacks.onHardwareChange({ hardwareType: hwType });
          hwCards.forEach((x) => x.classList.remove('active'));
          card.classList.add('active');
        }
      });
    });

    const finishCards = this.container.querySelectorAll('.hw-finish-card');
    finishCards.forEach((card) => {
      card.addEventListener('click', () => {
        const finishId = card.getAttribute('data-hw-finish');
        const finish = HARDWARE_FINISHES.find((x) => x.id === finishId);
        if (finish && this.callbacks.onHardwareChange) {
          this.callbacks.onHardwareChange({ hardwareFinish: finish });
          finishCards.forEach((x) => x.classList.remove('active'));
          card.classList.add('active');
        }
      });
    });

    const frameCheckbox = this.container.querySelector('#toggle-frame-checkbox');
    if (frameCheckbox) {
      frameCheckbox.addEventListener('change', (e) => {
        if (this.callbacks.onHardwareChange) {
          this.callbacks.onHardwareChange({ frameVisible: e.target.checked });
        }
      });
    }
  }

  #attachDimensionListeners() {
    const presetCards = this.container.querySelectorAll('.preset-card');
    presetCards.forEach((card) => {
      card.addEventListener('click', () => {
        const pid = card.getAttribute('data-preset-id');
        const preset = DOOR_PRESETS.find((x) => x.id === pid);
        if (preset && this.callbacks.onPresetChange) {
          this.callbacks.onPresetChange(preset);
          presetCards.forEach((x) => x.classList.remove('active'));
          card.classList.add('active');
        }
      });
    });

    const hInput = this.container.querySelector('#dim-height-input');
    const wInput = this.container.querySelector('#dim-width-input');
    const tInput = this.container.querySelector('#dim-thick-input');

    const updateLiveUnitLabel = (input, formatter) => {
      if (!input) return;
      input.addEventListener('input', () => {
        const val = parseFloat(input.value);
        const ftLabel = input.parentElement?.querySelector('.dim-ft');
        if (ftLabel && Number.isFinite(val) && val > 0) {
          ftLabel.textContent = formatter(val);
        }
      });
    };

    updateLiveUnitLabel(hInput, (v) => mmToFeetInches(v));
    updateLiveUnitLabel(wInput, (v) => mmToFeetInches(v));
    updateLiveUnitLabel(tInput, (v) => `${(v / 25.4).toFixed(2)}"`);

    const applyDimBtn = this.container.querySelector('#apply-dimensions-btn');
    if (applyDimBtn) {
      applyDimBtn.addEventListener('click', () => {
        const rawH = parseInt(hInput?.value, 10);
        const rawW = parseInt(wInput?.value, 10);
        const rawT = parseInt(tInput?.value, 10);

        const h = Number.isFinite(rawH) ? Math.max(1800, Math.min(2700, rawH)) : 2100;
        const w = Number.isFinite(rawW) ? Math.max(600, Math.min(1200, rawW)) : 900;
        const t = Number.isFinite(rawT) ? Math.max(30, Math.min(55, rawT)) : 38;

        if (hInput) hInput.value = h;
        if (wInput) wInput.value = w;
        if (tInput) tInput.value = t;

        if (this.callbacks.onDimensionChange) {
          this.callbacks.onDimensionChange({ height: h, width: w, thickness: t });
        }
      });
    }
  }
}
