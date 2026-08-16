# 🏗️ Technical Architecture & System Design
## 🏛️ 3D Door Studio – Precision CNC Laminate Customizer & CAD Designer

---

## 1. High-Level System Architecture

```mermaid
graph TD
    User["👤 User Interaction"] --> Main["DoorStudioApp (src/main.js)"]

    subgraph "Core 3D Engine (src/core/)"
        SceneMgr["SceneManager.js\n- Three.js WebGL Scene\n- Camera & OrbitControls\n- Lighting & Environment\n- Raycasting Pipeline"]
        DoorBld["DoorBuilder.js\n- Hierarchical Geometry Assembly\n- 2D-to-3D Coordinate Normalizer\n- Shape-Slicing Engine\n- Recessed 3D Groove Cuts\n- Exploded View System"]
        MatMgr["MaterialManager.js\n- Physical PBR Materials\n- Real-Scale UV Engine\n- Custom Upload Loader\n- PolygonOffset Grooves"]
        TexGen["TextureGenerator.js\n- Procedural Canvas Textures\n- Normal/Bump Maps\n- Wood, Fluted & Marble"]
        HwBld["HardwareBuilder.js\n- Levers, Pulls & Smart Locks\n- Perimeter Jamb Frame"]
    end

    subgraph "UI & Custom CAD Studio (src/ui/)"
        Overlay["ViewportOverlay.js\n- Topbar Preset Switcher\n- Floating Studio Dock\n- Camera Controls & Exploded Slider"]
        Sidebar["Sidebar.js\n- Tabbed Navigation\n- Target Mode Switcher\n- Panel Info & Grain Angles\n- Laminate Catalog Grid"]
        Schematic["DoorSchematic.js\n- Interactive 2D SVG Door Map\n- Synchronized Selection Ring\n- Semicircles & Half-Panels"]
        CADModal["CustomDesignerModal.js\n- 2D Vector CAD Drawing\n- Auto-Measure & Guidelines\n- Magnetic Center Snapping\n- History Stack (Undo/Redo)\n- Transform Gizmos"]
        BOMModal["CutListModal.js\n- Fabrication Cut-List Table\n- BOM & Area Metrics"]
    end

    subgraph "Configuration & Utilities (src/config/, src/utils/)"
        Presets["presets.js\n- Standard Door Presets\n- Groove Color Presets"]
        Lams["laminates.js\n- Curated Laminate Library\n- Categories & Color Codes"]
        HW["hardware.js\n- Hardware Types & Finishes"]
        Exporter["exporter.js\n- 4K Snapshot Capture\n- JSON Save & Load"]
        Helpers["helpers.js\n- Metric/Imperial Conversions\n- Area Calculators"]
    end

    Main --> SceneMgr
    Main --> DoorBld
    Main --> MatMgr
    Main --> HwBld
    Main --> Overlay
    Main --> Sidebar
    Main --> Schematic
    Main --> CADModal
    Main --> BOMModal

    DoorBld --> MatMgr
    MatMgr --> TexGen
    DoorBld --> Presets
    Sidebar --> Lams
    Sidebar --> Presets
    Sidebar --> HW
    Main --> Exporter
```

---

## 2. Directory & Component Breakdown

```
3D Door studio/
├── index.html                  # Main application HTML entry point
├── package.json                # Project dependencies & Vite scripts
├── vite.config.js              # Vite bundler configuration (Port 3000)
├── architecture.md             # Technical architecture & engineering design
├── design.md                   # Visual design system & UX specification
├── phases.md                   # Development phases & milestone roadmap
├── prd.md                      # Product requirements document
└── src/
    ├── main.js                 # Master application controller (orchestrator)
    ├── style.css               # Complete Glassmorphic Dark Luxury UI Design System
    │
    ├── core/                   # 3D Graphics & Material Generation Engine
    │   ├── SceneManager.js     # WebGL rendering, camera rigs, lighting, and raycasting
    │   ├── DoorBuilder.js      # 3D door leaf mesh construction & multi-panel slicing
    │   ├── MaterialManager.js  # PBR physical material factory & physical UV scaling
    │   ├── TextureGenerator.js # Procedural wood grain, normal maps, and bump shaders
    │   └── HardwareBuilder.js  # Procedural handles, locks, pulls, and perimeter frames
    │
    ├── ui/                     # User Interface & Interactive Modals
    │   ├── ViewportOverlay.js  # Topbar preset switcher & floating glass control dock
    │   ├── Sidebar.js          # Right architectural drawer (Laminates, Grooves, Specs)
    │   ├── DoorSchematic.js    # Synchronized 2D interactive SVG door map
    │   ├── CustomDesignerModal.js # 2D Vector CAD studio with auto-measure & snapping
    │   └── CutListModal.js     # Fabrication Bill of Materials (BOM) & cut-list table
    │
    ├── config/                 # Static catalogs & design definitions
    │   ├── presets.js          # Predefined door layouts & groove color palettes
    │   ├── laminates.js        # 16 curated luxury laminates, veneers, stones & metals
    │   └── hardware.js         # 4 handle types & 4 architectural metal finishes
    │
    └── utils/                  # Utility helpers & export pipelines
        ├── exporter.js         # 4K canvas snapshot export & JSON save/load system
        └── helpers.js          # Unit conversions (mm, meters, inches, feet, sqft)
```

---

## 3. Detailed Component Architecture

### 3.1. Master Controller (`src/main.js`)
- **Role**: Central orchestrator maintaining the authoritative `doorConfig` state and coordinating events between the 3D core and UI modules.
- **State Management**:
  ```javascript
  this.doorConfig = {
    preset: DOOR_PRESETS[0],       // Active door preset or custom CAD design
    width: 900,                    // Door width (mm)
    height: 2100,                  // Door height (mm)
    thickness: 38,                 // Door thickness (mm)
    grooveWidth: 6.0,              // CNC groove cut width (mm)
    grooveDepth: 4.0,              // CNC groove cut depth (mm)
    defaultLaminate: LAMINATE_LIBRARY[0], // Base door laminate
    grooveColorPreset: GROOVE_COLOR_PRESETS[0], // Matte Black CNC groove
    hardwareType: HARDWARE_TYPES[0], // Selected handle type
    hardwareFinish: HARDWARE_FINISHES[0], // Selected hardware finish
    frameVisible: true,            // Toggle perimeter frame
    customShapes: null             // Array of user-drawn CAD shapes
  };
  ```
- **Lifecycle Cycle (`rebuildAll`)**:
  1. `DoorBuilder.buildDoor(this.doorConfig)`: Generates core, panels, and recessed grooves.
  2. `HardwareBuilder.buildHardware(...)`: Mounts 3D handles at ergonomic latch height.
  3. `HardwareBuilder.buildFrame(...)`: Builds perimeter jamb frame.
  4. `Sidebar.init(...)`: Refreshes sidebar panel lists and active target info.
  5. `ViewportOverlay.updatePresetSelect(...)`: Updates topbar dropdown without DOM destruction.
  6. `handleSelectPanel(firstPanelId)`: Selects default panel and highlights selection outline.
  7. `DoorSchematic.render(...)`: Renders 2D SVG door map with synchronized active outline.

---

### 3.2. 3D Scene & Rendering Engine (`src/core/SceneManager.js`)
- **Renderer**: `THREE.WebGLRenderer` configured with `antialias: true`, `alpha: true`, `powerPreference: "high-performance"`, and `outputColorSpace = THREE.SRGBColorSpace`.
- **Lighting Rig**:
  - Main Key Light: `THREE.DirectionalLight` (Intensity: 2.2, Shadow map resolution: 2048×2048 with PCF soft filtering).
  - Fill Light: `THREE.DirectionalLight` (Intensity: 1.0) positioned opposite.
  - Rim/Backlight: `THREE.SpotLight` highlighting door edges and 3D groove depth.
  - Ground Plane: Subtle metallic reflective circular disc with cyan glow spotlight ring.
- **Raycasting Pipeline**:
  - Captures `pointerdown` and `pointerup` on the WebGL canvas, filtering out drag-rotations (>4px threshold).
  - Intersects with `isPanel` user data to trigger instant panel selection on the 3D model.

---

### 3.3. 3D Geometry Assembly & Shape Slicing (`src/core/DoorBuilder.js`)
- **Layer Structure**:
  ```
  doorGroup (Master Container)
  └── doorLeaf (Revolving hinge pivot at X=0, Y=0, Z=0)
      ├── coreGroup        (Solid substrate core at Z = -0.019m, Thickness = 36mm)
      │   └── backLaminate (Z = -0.0375m, Thickness = 1mm)
      ├── groovesGroup     (Recessed 4mm groove channels at Z = +0.0002m)
      ├── panelsGroup      (Front laminate panels at Z = -0.0005m; Inlays at Z = -0.0003m)
      └── annotationsGroup (Leader lines and 3D dimension badges)
  ```
- **2D-to-3D Coordinate Normalization**:
  - Maps 2D SVG coordinates (where $Y=0$ is top) to 3D Cartesian coordinates (where $Y=0$ is floor):
    $$\begin{aligned}
    Y_{3D} &= H_{\text{door}} - (Y_{\text{SVG}} + \text{height}) \\
    \text{mid}Y_{3D} &= H_{\text{door}} - Y_{\text{SVG}} - \frac{\text{height}}{2}
    \end{aligned}$$
- **Shape-Slicing Algorithm**:
  - When a dividing line $L = (x_1, y_1) \to (x_2, y_2)$ intersects a shape $S$:
    - Calculates line X position at shape vertical center $Y_{\text{mid}}$:
      $$X_{\text{split}} = x_1 + \frac{Y_{\text{mid}} - y_1}{y_2 - y_1} \cdot (x_2 - x_1)$$
    - Slices **Rectangles** into two `THREE.BoxGeometry` halves.
    - Slices **Circles** into two `THREE.ExtrudeGeometry` semicircles using `absarc`.
    - Slices **Ovals** into two `THREE.ExtrudeGeometry` semi-ellipses using `absellipse`.
    - Gives each half a distinct ID (`p_inlay_circle_1_left`, `p_inlay_circle_1_right`), registering them as independent raycastable meshes.

---

### 3.4. Physical PBR Material & UV Engine (`src/core/MaterialManager.js` & `TextureGenerator.js`)
- **Non-Distorting Physical UV Mapping**:
  - Standard laminate sheet size: $W_{\text{sheet}} = 1220\,\text{mm}, H_{\text{sheet}} = 2440\,\text{mm}$.
  - Computes UV repetition and offset based on panel millimeter position:
    $$\begin{aligned}
    \text{repeat}_U &= \frac{W_{\text{panel}}}{W_{\text{sheet}} / \text{scale}} \\
    \text{repeat}_V &= \frac{H_{\text{panel}}}{H_{\text{sheet}} / \text{scale}} \\
    \text{offset}_U &= \left(\frac{X_{\text{panel}}}{W_{\text{sheet}}} + \text{offset}_X\right) \bmod 1 \\
    \text{offset}_V &= \left(\frac{Y_{\text{panel}}}{H_{\text{sheet}}} + \text{offset}_Y\right) \bmod 1
    \end{aligned}$$
  - For $90^\circ$ horizontal grain, axes are swapped and rotated around $(\text{center}_U, \text{center}_V) = (0.5, 0.5)$.
- **Shader Depth Priority for Grooves**:
  - Groove materials utilize `polygonOffset: true`, `polygonOffsetFactor: -3`, `polygonOffsetUnits: -3` to eliminate z-fighting against underlying laminate faces.

---

### 3.5. 2D Vector CAD Studio (`src/ui/CustomDesignerModal.js`)
- **Architecture**: Single-page vector SVG editor embedded in an architectural modal dialog.
- **State Model**:
  - `shapes`: Array of `{ id, type, coords, grooveWidth }`.
  - `history` & `redoStack`: Snapshots encoded as serialized JSON strings.
  - `transformMode`: `'move'`, `'resize-nw'`, `'resize-se'`, `'endpoint-1'`, etc.
- **Magnetic Snapping Engine**:
  - Snap threshold: $14\,\text{mm}$.
  - Snaps to Centerline $X = W_{\text{door}} / 2 = 450\,\text{mm}$ and Centerline $Y = H_{\text{door}} / 2 = 1050\,\text{mm}$.
  - Dynamically injects SVG marker arrows displaying exact distances to all four door edges.

---

## 4. Data Flow & State Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Viewport as "3D Viewport"
    participant CAD as "CAD Studio Modal"
    participant Main as "DoorStudioApp"
    participant Builder as "DoorBuilder"
    participant MatMgr as "MaterialManager"
    participant Sidebar as "Sidebar & Schematic"

    User->>CAD: Draw dividing lines & circle/box inlays
    User->>CAD: Click "Generate 3D Door & Apply Laminates"
    CAD->>Main: handleApplyCustomDesign(designData)
    Main->>Builder: buildDoor(doorConfig)
    Builder->>Builder: Slices intersecting shapes into Left/Right halves
    Builder->>MatMgr: Request PBR Materials for each half
    Builder->>Viewport: Mount 3D Meshes & Grooves
    Main->>Sidebar: init(doorBuilder, doorConfig)
    Main->>Sidebar: updateSchematic()
    Sidebar->>Sidebar: Render SVG semicircles & multi-panels
    User->>Viewport: Click Left Half of Circle
    Viewport->>Main: Raycast hit -> handleSelectPanel("p_inlay_circle_1_left")
    Main->>Sidebar: updateSelectedPanel("p_inlay_circle_1_left")
    Sidebar->>Sidebar: Highlight active panel & update laminate catalog
    User->>Sidebar: Click "Bleached Nordic Oak" laminate card
    Sidebar->>Main: handleLaminateChange("p_inlay_circle_1_left", laminateDef)
    Main->>Builder: updatePanelLaminate("p_inlay_circle_1_left", laminateDef)
    Builder->>Viewport: Update Three.js Mesh material live (<1ms)
```

---

## 5. Performance & Resource Optimization

1. **Procedural Texture Canvas Pooling**: Procedural diffuse and normal canvases are generated once per laminate definition and cached.
2. **Disposal Lifecycle**: Before rebuilding the door geometry, `DoorBuilder.#clearGroup()` recursively calls `.dispose()` on all geometries and material arrays to prevent WebGL memory leaks.
3. **Non-Destructive DOM Updates**: Topbar and dock elements are preserved during layout switches, updating only dynamic text/select nodes to prevent repainting.
4. **Vite Bundler Optimization**: Tree-shaking of Three.js modules and CSS minification ensuring ultra-fast initial load times.
