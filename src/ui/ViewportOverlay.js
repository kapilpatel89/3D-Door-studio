// Viewport overlay controls (Top navigation bar & Floating 3D Studio Dock)
import { DOOR_PRESETS } from '../config/presets.js';

export class ViewportOverlay {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.annotationsVisible = true;
    this.currentEnv = 'dark-luxury';
  }

  render(doorConfig) {
    this.container.innerHTML = `
      <!-- Top Navigation Header -->
      <header class="studio-topbar">
        <div class="topbar-left">
          <div class="studio-brand">
            <span class="brand-icon">🏛️</span>
            <div class="brand-text">
              <span class="brand-title">DOOR STUDIO 3D</span>
              <span class="brand-subtitle">Precision CNC Laminate Customizer</span>
            </div>
          </div>

          <!-- Preset Quick Switcher -->
          <div class="preset-dropdown-container">
            <select id="topbar-preset-select" class="studio-select">
              ${doorConfig.preset && doorConfig.preset.id === 'custom_drawn' ? `
                <option value="custom_drawn" selected>
                  ${doorConfig.preset.name}
                </option>
              ` : ''}
              ${DOOR_PRESETS.map((p) => `
                <option value="${p.id}" ${doorConfig.preset && p.id === doorConfig.preset.id ? 'selected' : ''}>
                  ${p.name}
                </option>
              `).join('')}
            </select>
          </div>
        </div>

        <div class="topbar-center">
          <div class="dimension-pill-badge">
            <span class="dim-main">${doorConfig.width} × ${doorConfig.height} mm</span>
            <span class="dim-groove">Groove: ${doorConfig.grooveWidth}mm × ${doorConfig.grooveDepth}mm depth</span>
          </div>
        </div>

        <div class="topbar-right">
          <button id="btn-open-designer" class="btn-topbar highlight-btn" title="Open Custom Door Groove CAD Drawing Studio">
            <span>✏️</span> Draw Custom Door
          </button>
          <button id="btn-cut-list" class="btn-topbar secondary" title="View Fabrication Cut-List">
            <span>📋</span> Cut-List & BOM
          </button>
          <button id="btn-snapshot" class="btn-topbar primary" title="Download 4K Studio Snapshot">
            <span>📸</span> 4K Render
          </button>
          <button id="btn-save-json" class="btn-topbar icon-only" title="Save Design JSON">
            <span>💾</span>
          </button>
          <label class="btn-topbar icon-only" title="Load Design JSON" style="cursor: pointer;">
            <span>📂</span>
            <input type="file" id="btn-load-json" accept=".json" style="display: none;" />
          </label>
        </div>
      </header>

      <!-- Bottom Floating Glass Control Dock -->
      <div class="floating-dock">
        <!-- Camera View Angle Controls -->
        <div class="dock-group">
          <span class="dock-group-label">Camera</span>
          <div class="dock-btn-group">
            <button class="dock-btn active" data-cam-view="front" title="Front View">Front</button>
            <button class="dock-btn" data-cam-view="isometric" title="45° Isometric View">3D Iso</button>
            <button class="dock-btn" data-cam-view="groove-closeup" title="Inspect 6mm CNC Groove Depth">Groove Zoom</button>
            <button class="dock-btn" data-cam-view="handle-closeup" title="Handle Close-up">Handle</button>
            <button class="dock-btn" data-cam-view="reset" title="Reset View">Reset</button>
          </div>
        </div>

        <div class="dock-divider"></div>

        <!-- Door Action Controls -->
        <div class="dock-group">
          <button id="btn-toggle-door-swing" class="dock-action-btn" title="Open / Close Door">
            <span class="dock-action-icon">🚪</span>
            <span id="door-swing-label">Open Door</span>
          </button>
        </div>

        <div class="dock-divider"></div>

        <!-- Exploded View Slider -->
        <div class="dock-group exploded-group">
          <div class="exploded-header">
            <span>💥 Exploded Layers</span>
            <span id="exploded-val">0%</span>
          </div>
          <input type="range" id="exploded-slider" min="0" max="100" value="0" step="1" class="mini-slider" />
        </div>

        <div class="dock-divider"></div>

        <!-- 3D Dimensions Toggle -->
        <div class="dock-group">
          <button id="btn-toggle-annotations" class="dock-toggle-btn active" title="Toggle 3D Dimension Markers">
            <span>📏</span> Dimensions
          </button>
        </div>

        <div class="dock-divider"></div>

        <!-- Studio Lighting Switcher -->
        <div class="dock-group">
          <select id="studio-env-select" class="mini-select" title="Studio Ambience">
            <option value="dark-luxury">Dark Luxury Studio</option>
            <option value="warm-interior">Warm Interior</option>
            <option value="bright-showroom">Bright Showroom</option>
            <option value="charcoal-minimal">Minimal Charcoal</option>
          </select>
        </div>
      </div>

      <!-- Mobile Floating Customize Trigger Button -->
      <button id="btn-mobile-open-sidebar" class="mobile-drawer-pill-trigger" title="Open Customization Drawer">
        <span class="pill-icon">🎨</span>
        <span class="pill-text">Customize Door</span>
        <span class="pill-badge">Laminates & 3D</span>
      </button>
    `;

    this.#attachListeners();
  }

  updateDimensionPill(width, height, grooveWidth, grooveDepth) {
    const pill = this.container.querySelector('.dimension-pill-badge');
    if (pill) {
      pill.innerHTML = `
        <span class="dim-main">${width} × ${height} mm</span>
        <span class="dim-groove">Groove: ${grooveWidth}mm × ${grooveDepth}mm depth</span>
      `;
    }
  }

  updatePresetSelect(doorConfig) {
    const presetSelect = this.container.querySelector('#topbar-preset-select');
    if (!presetSelect) return;

    presetSelect.innerHTML = `
      ${doorConfig.preset && doorConfig.preset.id === 'custom_drawn' ? `
        <option value="custom_drawn" selected>
          ${doorConfig.preset.name}
        </option>
      ` : ''}
      ${DOOR_PRESETS.map((p) => `
        <option value="${p.id}" ${doorConfig.preset && p.id === doorConfig.preset.id ? 'selected' : ''}>
          ${p.name}
        </option>
      `).join('')}
    `;
  }

  #attachListeners() {
    // Preset dropdown
    const presetSelect = this.container.querySelector('#topbar-preset-select');
    if (presetSelect) {
      presetSelect.addEventListener('change', (e) => {
        const pid = e.target.value;
        const preset = DOOR_PRESETS.find((x) => x.id === pid);
        if (preset && this.callbacks.onPresetChange) {
          this.callbacks.onPresetChange(preset);
        }
      });
    }

    // Open Custom CAD Designer button
    const designerBtn = this.container.querySelector('#btn-open-designer');
    if (designerBtn) {
      designerBtn.addEventListener('click', () => {
        if (this.callbacks.onOpenDesigner) this.callbacks.onOpenDesigner();
      });
    }

    // Cut List button
    const cutListBtn = this.container.querySelector('#btn-cut-list');
    if (cutListBtn) {
      cutListBtn.addEventListener('click', () => {
        if (this.callbacks.onOpenCutList) this.callbacks.onOpenCutList();
      });
    }

    // Snapshot button
    const snapshotBtn = this.container.querySelector('#btn-snapshot');
    if (snapshotBtn) {
      snapshotBtn.addEventListener('click', () => {
        if (this.callbacks.onSnapshot) this.callbacks.onSnapshot();
      });
    }

    // Save JSON
    const saveJsonBtn = this.container.querySelector('#btn-save-json');
    if (saveJsonBtn) {
      saveJsonBtn.addEventListener('click', () => {
        if (this.callbacks.onSaveJson) this.callbacks.onSaveJson();
      });
    }

    // Load JSON
    const loadJsonInput = this.container.querySelector('#btn-load-json');
    if (loadJsonInput) {
      loadJsonInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && this.callbacks.onLoadJson) {
          this.callbacks.onLoadJson(file);
        }
        loadJsonInput.value = ''; // Allow re-loading the same file
      });
    }

    // Camera view buttons
    const camBtns = this.container.querySelectorAll('.dock-btn');
    camBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-cam-view');
        if (this.callbacks.onCameraView) {
          this.callbacks.onCameraView(view);
          camBtns.forEach((x) => x.classList.remove('active'));
          btn.classList.add('active');
        }
      });
    });

    // Door Swing button
    const doorSwingBtn = this.container.querySelector('#btn-toggle-door-swing');
    if (doorSwingBtn) {
      doorSwingBtn.addEventListener('click', () => {
        if (this.callbacks.onToggleDoorSwing) {
          const isOpen = this.callbacks.onToggleDoorSwing();
          const label = this.container.querySelector('#door-swing-label');
          if (label) label.textContent = isOpen ? 'Close Door' : 'Open Door';
          doorSwingBtn.classList.toggle('active', isOpen);
        }
      });
    }

    // Exploded View slider
    const expSlider = this.container.querySelector('#exploded-slider');
    if (expSlider) {
      expSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        const factor = val / 100;
        const valSpan = this.container.querySelector('#exploded-val');
        if (valSpan) valSpan.textContent = `${val}%`;
        if (this.callbacks.onExplodedChange) {
          this.callbacks.onExplodedChange(factor);
        }
      });
    }

    // Annotations toggle
    const annotBtn = this.container.querySelector('#btn-toggle-annotations');
    if (annotBtn) {
      annotBtn.addEventListener('click', () => {
        this.annotationsVisible = !this.annotationsVisible;
        annotBtn.classList.toggle('active', this.annotationsVisible);
        if (this.callbacks.onToggleAnnotations) {
          this.callbacks.onToggleAnnotations(this.annotationsVisible);
        }
      });
    }

    // Studio Environment select
    const envSelect = this.container.querySelector('#studio-env-select');
    if (envSelect) {
      envSelect.addEventListener('change', (e) => {
        const env = e.target.value;
        if (this.callbacks.onEnvironmentChange) {
          this.callbacks.onEnvironmentChange(env);
        }
      });
    }

    // Mobile Drawer Open Button
    const mobileDrawerBtn = this.container.querySelector('#btn-mobile-open-sidebar');
    if (mobileDrawerBtn) {
      mobileDrawerBtn.addEventListener('click', () => {
        const sidebar = document.getElementById('main-sidebar');
        if (sidebar) {
          sidebar.classList.toggle('mobile-open');
          document.body.classList.toggle('drawer-active', sidebar.classList.contains('mobile-open'));
        }
      });
    }
  }
}
