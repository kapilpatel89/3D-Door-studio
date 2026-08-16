# 🚀 Development Phases, Milestones & Roadmap
## 🏛️ 3D Door Studio – Precision CNC Laminate Customizer & CAD Designer

---

## 1. Development Timeline Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DEVELOPMENT ROADMAP                               │
├──────────────┬──────────────┬──────────────┬──────────────┬─────────────────┤
│   PHASE 1    │   PHASE 2    │   PHASE 3    │   PHASE 4    │    PHASE 5      │
│  Foundations │   Laminate   │  Schematic   │  Vector CAD  │ Shape Slicing & │
│   & 3D Core  │  PBR Engine  │  & Raycast   │ Groove Studio│ Custom Freedom  │
│  [COMPLETED] │ [COMPLETED]  │ [COMPLETED]  │ [COMPLETED]  │   [COMPLETED]   │
└──────────────┴──────────────┴──────────────┴──────────────┴─────────────────┘
```

---

## 2. Phase-by-Phase Milestone Details

### ✅ Phase 1: Core 3D Architecture & Substrate Engine
- **Milestone Objectives**: Establish real-time WebGL rendering, orbit controls, door leaf hierarchy, and hardware mounting.
- **Deliverables**:
  - `SceneManager.js`: High-performance WebGL 2.0 renderer with PCF soft directional shadows and 4 studio lighting environments (*Dark Luxury*, *Warm Interior*, *Bright Showroom*, *Minimal Charcoal*).
  - `DoorBuilder.js`: Multi-layered 3D hierarchy (`doorLeaf`, `coreGroup`, `panelsGroup`, `groovesGroup`, `annotationsGroup`).
  - `HardwareBuilder.js`: Procedural architectural handles (lever, smart lock, long vertical pull bar, flush pocket pull) and jamb frame.
  - Interactive camera view presets (*Front*, *3D Iso*, *Groove Zoom*, *Handle*, *Reset*).
  - Continuous Exploded View layer expansion slider ($0$–$100\%$).
  - Animated door swing toggle ($0^\circ$ to $95^\circ$).

---

### ✅ Phase 2: Laminate Materials & Non-Compressing Texture Engine
- **Milestone Objectives**: Implement photorealistic PBR materials with physical world-scale UV mapping.
- **Deliverables**:
  - `MaterialManager.js` & `TextureGenerator.js`: Fast procedural canvas shaders generating diffuse, normal, and bump maps for wood grains, fluted ribs, marbles, and metals.
  - **Real-Scale UV Engine**: Standard sheet calibration ($1220\,\text{mm} \times 2440\,\text{mm}$) ensuring textures are cropped accurately without stretching or compression.
  - Interactive grain orientation switcher ($0^\circ$ vertical vs. $90^\circ$ horizontal).
  - Custom image dropzone supporting PNG/JPG/WebP uploads with non-distorting UV mapping.
  - Real-time grain scale slider ($0.5\text{x}$ to $3.0\text{x}$) and custom RGB color tinting.

---

### ✅ Phase 3: Interactive 2D Door Schematic & Raycasting Selection
- **Milestone Objectives**: Provide bidirectional synchronization between the 3D viewport, 2D door map, and sidebar controls.
- **Deliverables**:
  - `DoorSchematic.js`: 2D SVG door map displaying real-time slat dimensions, grain direction arrows, and active panel highlights.
  - 3D Raycasting pipeline: Click any panel or inlay directly on the 3D door leaf to select it.
  - Target Mode Switcher: Toggle between styling an individual box/slat (`🎯 Selected Box`) or the entire door (`🚪 Entire Door`).
  - Active panel inspector displaying millimeter dimensions, area (sqft & $\text{m}^2$), and assigned laminate details.

---

### ✅ Phase 4: Vector CAD Groove Studio & Smart Measurement Tools
- **Milestone Objectives**: Enable users to draw custom CNC grooves with live auto-measure guides and transform tools.
- **Deliverables**:
  - `CustomDesignerModal.js`: Complete 2D vector CAD studio with drawing tools:
    - Straight Lines (`L`)
    - Freehand Pencil Splines (`P`)
    - Rectangle / Box Inlays (`R`)
    - Circle Inlays (`C`)
    - Oval / Ellipse Inlays (`O`)
    - Eraser (`E`)
  - **Transform Gizmos**: Drag to move, corner handles for 2D resize, and edge handles for 1D sizing.
  - **Auto-Measure & Magnetic Snapping**:
    - Magnetic snap to centerlines ($X = 450\,\text{mm}$, $Y = 1050\,\text{mm}$).
    - Glowing magenta center badges (`🎯 CENTER X: 450mm`, `🎯 CENTER Y: 1050mm`).
    - Dynamic CAD dimension arrows displaying clearances to all 4 door edges in millimeters.
  - History stack supporting 30 levels of Undo (`Ctrl+Z`) and Redo (`Ctrl+Y`).
  - Architectural preset templates (*Ref 6-Panel*, *5-Slat Ladder*, *Center Circle*, *Double Frame*, *Chevron V*).

---

### ✅ Phase 5: Automated Shape Slicing & Multi-Zone Customization
- **Milestone Objectives**: Allow dividing lines to partition both the door field and overlapping inlays into independent selectable pieces.
- **Deliverables**:
  - **Line Intersection Slicing**:
    - Circles cut by lines automatically split into **Left Semicircle** & **Right Semicircle** (3D extruded geometries + SVG paths).
    - Ovals cut by lines split into **Left Semi-oval** & **Right Semi-oval**.
    - Boxes cut by lines split into **Left Box Half** & **Right Box Half**.
  - **Multi-Column & Slat Partitioning**: Angled and vertical dividing lines segment doors into independent `Left Door Field`, `Right Door Field`, and vertical column arrays.
  - **Independent Styling**: Users can assign contrasting laminates, grain angles, and tints to each sliced half independently.
  - **3D Groove Depth Cutting**: Grooves use `polygonOffset` depth testing to guarantee sharp, recessed 3D channels across all sliced geometries.

---

### ✅ Phase 6: Fabrication Cut-List, 4K Snapshot & JSON Export
- **Milestone Objectives**: Export production-ready fabrication data and high-res presentation graphics.
- **Deliverables**:
  - `CutListModal.js`: Computes exact cutting sizes for all individual laminate pieces, surface areas in sqft/$\text{m}^2$, and total linear CNC cut meters.
  - `Exporter.js`: High-resolution 4K PNG snapshot generator capturing the 3D model with realistic lighting and transparent/dark studio background.
  - Complete JSON configuration export and import to save and reload complex custom door designs.

---

## 3. Future Roadmap (Phase 7 & Beyond)

| Milestone | Target Feature | Description |
| :--- | :--- | :--- |
| **Phase 7.1** | **Augmented Reality (WebXR)** | View configured doors at 1:1 scale in real rooms using smartphone AR (iOS QuickLook / Android SceneViewer). |
| **Phase 7.2** | **CNC G-Code / DXF Export** | Direct download of `.dxf` vector toolpaths and CNC G-code routing scripts for Biesse, Homag, and Masterwood routers. |
| **Phase 7.3** | **Multi-Door Configurations** | Support for double doors, pivot doors, sliding barn doors, and pocket systems. |
| **Phase 7.4** | **Glass Inlays & Vision Lites** | Frosted, fluted, reeded, and tinted tempered glass inserts with aluminum glazing beads. |
| **Phase 7.5** | **Cloud Workspace & Sharing** | Shareable project URLs and cloud client presentation mode with custom branding. |
