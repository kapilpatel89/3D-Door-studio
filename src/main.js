import './style.css';
import { SceneManager } from './core/SceneManager.js';
import { MaterialManager } from './core/MaterialManager.js';
import { DoorBuilder } from './core/DoorBuilder.js';
import { HardwareBuilder } from './core/HardwareBuilder.js';
import { Sidebar } from './ui/Sidebar.js';
import { DoorSchematic } from './ui/DoorSchematic.js';
import { ViewportOverlay } from './ui/ViewportOverlay.js';
import { CutListModal } from './ui/CutListModal.js';
import { CustomDesignerModal } from './ui/CustomDesignerModal.js';
import { Exporter } from './utils/exporter.js';

import { DOOR_PRESETS, GROOVE_COLOR_PRESETS } from './config/presets.js';
import { LAMINATE_LIBRARY } from './config/laminates.js';
import { HARDWARE_TYPES, HARDWARE_FINISHES } from './config/hardware.js';

class DoorStudioApp {
  constructor() {
    // 1. Initial State Configuration
    this.doorConfig = {
      preset: DOOR_PRESETS[0], // Reference 6-Panel (Left vertical + 5 horizontal slats)
      width: 900, // mm
      height: 2100, // mm
      thickness: 38, // mm
      grooveWidth: 6.0, // mm (User requested 6mm)
      grooveDepth: 4.0, // mm (User requested 4mm)
      defaultLaminate: LAMINATE_LIBRARY[0], // Honey Imperial Teak (Reference match)
      grooveColorPreset: GROOVE_COLOR_PRESETS[0], // Matte Black
      hardwareType: HARDWARE_TYPES[0], // Modern Architectural Lever
      hardwareFinish: HARDWARE_FINISHES[0], // Matte Black
      frameVisible: true,
      customShapes: null
    };

    this.selectedPanelId = 'p_left_vert';
    this.targetMode = 'selected'; // 'selected' or 'all'

    // 2. Initialize Core Systems
    this.initCore();

    // 3. Initialize UI Components
    this.initUi();

    // 4. Build Initial 3D Scene
    this.rebuildAll();

    // Dismiss luxury loading overlay
    setTimeout(() => {
      const loader = document.getElementById('loading-screen');
      if (loader) loader.classList.add('loaded');
    }, 450);

    // Show initial welcome toast
    this.showToast('✨ 3D Door Studio Initialized. Click any panel to customize or click "Draw Custom Door" to create designs!');
  }

  initCore() {
    const viewportMount = document.getElementById('viewport-container');
    this.sceneManager = new SceneManager(viewportMount);
    this.materialManager = new MaterialManager();
    this.doorBuilder = new DoorBuilder(this.materialManager);
    this.hardwareBuilder = new HardwareBuilder();

    // Link Door Leaf to Scene
    this.sceneManager.scene.add(this.doorBuilder.doorGroup);
    this.sceneManager.doorLeafRef = this.doorBuilder.doorLeaf;

    // Raycast panel selection callback
    this.sceneManager.onPanelSelected = (panelId, panelData) => {
      this.handleSelectPanel(panelId);
    };
  }

  initUi() {
    const sidebarMount = document.getElementById('sidebar-mount');
    const overlayMount = document.getElementById('viewport-overlay-mount');
    const modalMount = document.getElementById('modal-mount');

    this.cutListModal = new CutListModal(modalMount);
    this.customDesignerModal = new CustomDesignerModal(modalMount, (designData) => {
      this.handleApplyCustomDesign(designData);
    });

    // Sidebar Controller
    this.sidebar = new Sidebar(sidebarMount, {
      onLaminateChange: (target, laminateDef) => this.handleLaminateChange(target, laminateDef),
      onGrainChange: (target, options) => this.handleGrainChange(target, options),
      onGrooveChange: (options) => this.handleGrooveChange(options),
      onHardwareChange: (options) => this.handleHardwareChange(options),
      onDimensionChange: (dims) => this.handleDimensionChange(dims),
      onPresetChange: (preset) => this.handlePresetChange(preset),
      onOpenDesigner: () => this.customDesignerModal.show(this.doorConfig, this.doorConfig.customShapes),
      onTargetChange: (mode) => {
        this.targetMode = mode;
        this.updateSchematic();
      },
      onCustomUpload: (file, onComplete) => this.handleCustomUpload(file, onComplete),
      onTabChange: () => this.updateSchematic()
    });

    // Viewport Overlay Controller
    this.viewportOverlay = new ViewportOverlay(overlayMount, {
      onPresetChange: (preset) => this.handlePresetChange(preset),
      onCameraView: (view) => this.sceneManager.setCameraView(view),
      onToggleDoorSwing: () => this.sceneManager.toggleDoorOpen(),
      onExplodedChange: (factor) => this.doorBuilder.setExplodedFactor(factor),
      onToggleAnnotations: (visible) => this.doorBuilder.toggleAnnotations(visible),
      onEnvironmentChange: (env) => this.sceneManager.setEnvironment(env),
      onSnapshot: () => this.handleSnapshot(),
      onOpenCutList: () => this.cutListModal.show(this.doorBuilder, this.doorConfig),
      onOpenDesigner: () => this.customDesignerModal.show(this.doorConfig, this.doorConfig.customShapes),
      onSaveJson: () => this.handleSaveJson(),
      onLoadJson: (file) => this.handleLoadJson(file)
    });

    this.viewportOverlay.render(this.doorConfig);
    this.sidebar.init(this.doorBuilder, this.doorConfig);
    this.updateSchematic();
  }

  /**
   * Rebuilds door geometry, hardware, frame and UI
   */
  rebuildAll() {
    // 1. Build Door Mesh with CNC Grooves
    this.doorBuilder.buildDoor(this.doorConfig);

    // 2. Build Hardware
    this.hardwareBuilder.buildHardware(this.doorBuilder.doorLeaf, this.doorConfig);

    // 3. Build Frame & Surroundings
    this.hardwareBuilder.buildFrame(
      this.sceneManager.scene,
      this.doorConfig.width,
      this.doorConfig.height,
      this.doorConfig.thickness,
      this.doorConfig.frameVisible
    );

    // Keep camera target & floor spotlight ring aligned to current door dimensions
    this.sceneManager.setDoorDimensions(this.doorConfig.width, this.doorConfig.height);

    // 4. Update UI Components with active configuration
    if (this.sidebar) {
      this.sidebar.init(this.doorBuilder, this.doorConfig);
    }
    if (this.viewportOverlay) {
      this.viewportOverlay.updatePresetSelect(this.doorConfig);
      this.viewportOverlay.updateDimensionPill(
        this.doorConfig.width,
        this.doorConfig.height,
        this.doorConfig.grooveWidth,
        this.doorConfig.grooveDepth
      );
    }

    // 5. Select Default Panel
    const firstPanelId = this.doorBuilder.panelMeshes.keys().next().value || 'p_base_panel';
    this.handleSelectPanel(firstPanelId);

    // 6. Update Schematic
    this.updateSchematic();
  }

  handleSelectPanel(panelId) {
    this.selectedPanelId = panelId;
    this.doorBuilder.selectPanel(panelId);
    
    const mesh = this.doorBuilder.panelMeshes.get(panelId);
    const panelData = mesh ? mesh.userData : null;
    
    this.sidebar.updateSelectedPanel(panelId, panelData);
    if (this.doorSchematic) {
      this.doorSchematic.setSelected(panelId);
    }
  }

  handleLaminateChange(target, laminateDef) {
    if (target === 'all') {
      this.doorBuilder.updatePanelLaminate('all', laminateDef);
      this.showToast(`✨ Applied "${laminateDef.name}" to all door panels`);
    } else {
      this.doorBuilder.updatePanelLaminate(target, laminateDef);
      const mesh = this.doorBuilder.panelMeshes.get(target);
      const name = mesh ? mesh.userData.name : target;
      this.showToast(`🎯 Applied "${laminateDef.name}" to ${name}`);
    }

    const currentPanelMesh = this.doorBuilder.panelMeshes.get(this.selectedPanelId);
    const panelData = currentPanelMesh ? currentPanelMesh.userData : null;
    this.sidebar.updateSelectedPanel(this.selectedPanelId, panelData);

    this.updateSchematic();
  }

  handleGrainChange(target, options) {
    this.doorBuilder.updatePanelLaminate(target, null, options);
    this.updateSchematic();
  }

  handleGrooveChange(options) {
    if (options.grooveWidth !== undefined) this.doorConfig.grooveWidth = options.grooveWidth;
    if (options.grooveDepth !== undefined) this.doorConfig.grooveDepth = options.grooveDepth;
    if (options.grooveColorPreset !== undefined) this.doorConfig.grooveColorPreset = options.grooveColorPreset;

    this.viewportOverlay.updateDimensionPill(
      this.doorConfig.width,
      this.doorConfig.height,
      this.doorConfig.grooveWidth,
      this.doorConfig.grooveDepth
    );

    // Debounce heavy 3D geometry rebuilds for silky-smooth slider dragging
    clearTimeout(this._grooveRebuildTimer);
    this._grooveRebuildTimer = setTimeout(() => {
      this.doorBuilder.buildDoor(this.doorConfig);
      this.updateSchematic();
    }, options.grooveColorPreset !== undefined ? 0 : 40);
  }

  handleHardwareChange(options) {
    if (options.hardwareType !== undefined) this.doorConfig.hardwareType = options.hardwareType;
    if (options.hardwareFinish !== undefined) this.doorConfig.hardwareFinish = options.hardwareFinish;
    if (options.frameVisible !== undefined) this.doorConfig.frameVisible = options.frameVisible;

    this.hardwareBuilder.buildHardware(this.doorBuilder.doorLeaf, this.doorConfig);
    this.hardwareBuilder.buildFrame(
      this.sceneManager.scene,
      this.doorConfig.width,
      this.doorConfig.height,
      this.doorConfig.thickness,
      this.doorConfig.frameVisible
    );
  }

  handleDimensionChange(dims) {
    this.doorConfig.width = dims.width;
    this.doorConfig.height = dims.height;
    this.doorConfig.thickness = dims.thickness;

    this.rebuildAll();
    this.showToast(`📏 Dimensions updated: ${dims.width} × ${dims.height} mm`);
  }

  handlePresetChange(preset) {
    this.doorConfig.preset = preset;
    this.doorConfig.customShapes = null; // Clear custom shapes on preset switch
    this.doorBuilder.panelConfigs.clear(); // Reset custom panel configs
    this.rebuildAll();
    this.showToast(`🚪 Layout changed: ${preset.name}`);
  }

  handleApplyCustomDesign(designData) {
    try {
      this.doorConfig.customShapes = designData.shapes;
      this.doorConfig.grooveWidth = designData.grooveWidth;
      this.doorConfig.preset = {
        id: 'custom_drawn',
        name: '✏️ Custom Drawn CAD Door',
        description: `${designData.shapes.length} custom drawn CNC groove paths`,
        customShapes: designData.shapes,
        calculatePanels: (w, h, gw) => {
          const panels = [];
          if (this.doorBuilder && this.doorBuilder.panelMeshes) {
            this.doorBuilder.panelMeshes.forEach((mesh) => panels.push(mesh.userData));
          }
          return { panels, grooves: [] };
        }
      };

      this.doorBuilder.panelConfigs.clear();
      this.rebuildAll();
      this.showToast(`✨ Generated 3D Door with ${designData.shapes.length} custom groove cuts! Click any box to select laminates.`);
    } catch (err) {
      console.error('Error applying custom design:', err);
    }
  }

  async handleCustomUpload(file, onComplete) {
    try {
      this.showToast('⏳ Processing custom laminate image...');
      const customId = `custom_${Date.now()}`;
      const customDef = await this.materialManager.registerCustomImageLaminate(customId, file.name.replace(/\.[^/.]+$/, ''), file);
      
      if (onComplete) onComplete(customDef);
      
      const target = this.targetMode === 'all' ? 'all' : this.selectedPanelId;
      this.handleLaminateChange(target, customDef);
      this.showToast('✅ Custom laminate uploaded and applied without compression!');
    } catch (err) {
      console.error(err);
      this.showToast('❌ Failed to load custom image. Please try another PNG or JPG.');
    }
  }

  handleSnapshot() {
    this.showToast('📸 Rendering 4K Studio Snapshot...');
    setTimeout(() => {
      Exporter.exportSnapshot(this.sceneManager, this.doorConfig);
    }, 100);
  }

  handleSaveJson() {
    Exporter.saveDesignToJson(this.doorBuilder, this.doorConfig);
    this.showToast('💾 Design configuration downloaded as JSON');
  }

  async handleLoadJson(file) {
    try {
      const data = await Exporter.loadDesignFromJson(file);
      if (!data.door) throw new Error('Invalid JSON format');

      const preset = DOOR_PRESETS.find((p) => p.id === data.door.presetId) || DOOR_PRESETS[0];
      const grooveColor = GROOVE_COLOR_PRESETS.find((g) => g.id === data.door.grooveColorId) || GROOVE_COLOR_PRESETS[0];
      const hwType = HARDWARE_TYPES.find((h) => h.id === data.door.hardwareTypeId) || HARDWARE_TYPES[0];
      const hwFinish = HARDWARE_FINISHES.find((f) => f.id === data.door.hardwareFinishId) || HARDWARE_FINISHES[0];

      this.doorConfig.preset = preset;
      this.doorConfig.width = data.door.width;
      this.doorConfig.height = data.door.height;
      this.doorConfig.thickness = data.door.thickness;
      this.doorConfig.grooveWidth = data.door.grooveWidth;
      this.doorConfig.grooveDepth = data.door.grooveDepth;
      this.doorConfig.grooveColorPreset = grooveColor;
      this.doorConfig.hardwareType = hwType;
      this.doorConfig.hardwareFinish = hwFinish;
      this.doorConfig.frameVisible = data.door.frameVisible;
      this.doorConfig.customShapes = Array.isArray(data.door.customShapes) ? data.door.customShapes : null;

      if (data.door.presetId === 'custom_drawn' && this.doorConfig.customShapes) {
        this.doorConfig.preset = {
          id: 'custom_drawn',
          name: '✏️ Custom Drawn CAD Door',
          description: `${this.doorConfig.customShapes.length} custom drawn CNC groove paths`,
          customShapes: this.doorConfig.customShapes,
          calculatePanels: () => {
            const panels = [];
            if (this.doorBuilder && this.doorBuilder.panelMeshes) {
              this.doorBuilder.panelMeshes.forEach((mesh) => panels.push(mesh.userData));
            }
            return { panels, grooves: [] };
          }
        };
      }

      // Rebuild base door
      this.rebuildAll();

      // Restore individual panels
      if (Array.isArray(data.panels)) {
        data.panels.forEach((p) => {
          const lam = LAMINATE_LIBRARY.find((l) => l.id === p.laminateId) || this.doorConfig.defaultLaminate;
          this.doorBuilder.updatePanelLaminate(p.panelId, lam, {
            grainAngle: p.grainAngle,
            scale: p.scale,
            offsetX: p.offsetX,
            offsetY: p.offsetY,
            tintColor: p.tintColor
          });
        });
      }

      this.updateSchematic();
      this.showToast('📂 Design loaded successfully!');
    } catch (err) {
      console.error(err);
      this.showToast('❌ Error parsing JSON file');
    }
  }

  updateSchematic() {
    const mount = document.getElementById('sidebar-schematic-mount');
    if (mount) {
      if (!this.doorSchematic) {
        this.doorSchematic = new DoorSchematic(mount, (panelId) => {
          this.handleSelectPanel(panelId);
        });
      } else {
        this.doorSchematic.setContainer(mount);
      }
      this.doorSchematic.render(
        this.doorConfig.preset,
        this.doorConfig.width,
        this.doorConfig.height,
        this.doorConfig.grooveWidth,
        this.selectedPanelId,
        this.doorBuilder.panelConfigs,
        this.doorBuilder
      );
    }
  }

  showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    // Keep at most 3 toasts visible so rapid interactions don't flood the viewport
    while (container.children.length >= 3) {
      container.firstElementChild.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toast.title = 'Click to dismiss';
    toast.style.pointerEvents = 'auto';
    toast.style.cursor = 'pointer';
    container.appendChild(toast);

    const dismiss = () => {
      if (toast._dismissing) return;
      toast._dismissing = true;
      toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 260);
    };

    toast.addEventListener('click', dismiss);
    setTimeout(dismiss, 3200);
  }
}

// Bootstrap App
function initDoorStudio() {
  if (!window.doorStudio) {
    window.doorStudio = new DoorStudioApp();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDoorStudio);
} else {
  initDoorStudio();
}
