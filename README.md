# 🏛️ 3D Door Studio – Precision CNC Laminate Customizer & Vector CAD Designer

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-Try_App_on_GitHub_Pages-00d2ff?style=for-the-badge)](https://kapilpatel89.github.io/3D-Door-studio/)

A high-performance, real-time 3D architectural door customization platform and interactive 2D vector CAD studio built with **Three.js**, **Vite**, and **Vanilla CSS Glassmorphism**.

👉 **[Try Live Demo on GitHub Pages](https://kapilpatel89.github.io/3D-Door-studio/)**

---

## 🌟 Key Features

- **Real-Time 3D Viewport**: Photorealistic PBR physical materials, directional soft shadows, ground reflection, and 4 studio lighting ambiences (*Dark Luxury*, *Warm Interior*, *Bright Showroom*, *Minimal Charcoal*).
- **Interactive Door Swing & Exploded View**: Smooth animated door swing ($0^\circ$ to $95^\circ$) and continuous exploded layer inspection slider ($0$ to $100\%$).
- **Precision 6mm CNC Grooving**: True 4mm recessed depth cuts with `polygonOffset` depth-testing priority to prevent z-fighting.
- **2D Vector CAD Groove Studio**:
  - Drawing tools: Straight Lines (`L`), Freehand Pencil Splines (`P`), Rectangle Frames (`R`), Circles (`C`), Ovals (`O`), Eraser (`E`).
  - Auto-Measure & Smart Guidelines with magnetic centerline snapping ($X = 450\,\text{mm}$, $Y = 1050\,\text{mm}$) and live dimension arrows.
  - Transform Gizmos for dragging, resizing, and precise numeric inspector inputs.
  - 30-level Undo/Redo history stack.
- **Exact Dynamic Chord Slicing**:
  - When dividing lines intersect circles, ovals, or boxes, shapes are automatically sliced along the line into independent selectable pieces for multi-laminate styling.
- **Non-Compressing Physical UV Laminate Engine**:
  - Standard $1220\,\text{mm} \times 2440\,\text{mm}$ calibration ensuring zero texture distortion.
  - Continuous grain direction, $90^\circ$ grain rotation, scale controls, and custom RGB tinting.
  - Custom user image upload with real-time procedural normal/roughness synthesis.
- **Fabrication BOM & Cut-List**: Instant calculation of laminate sheet cut pieces, surface area (sqft & $\text{m}^2$), and linear CNC routing meters.
- **Multi-Format Export**: 4K high-resolution PNG snapshot capture and complete JSON design save/load.

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18+ recommended)

### Installation
```bash
# Clone the repository
git clone https://github.com/kapilpatel89/3D-Door-studio.git
cd 3D-Door-studio

# Install dependencies
npm install

# Start the local development server
npm run dev
```

The application will be running at `http://localhost:3000/`.

### Production Build
```bash
npm run build
npm run preview
```

---

## 📁 Project Structure

```
├── architecture.md             # Detailed technical architecture document
├── design.md                   # UI/UX design system & aesthetic guidelines
├── phases.md                   # Development phases & milestone roadmap
├── prd.md                      # Product requirements document
├── index.html                  # HTML entry point
├── package.json                # Project dependencies
├── vite.config.js              # Vite configuration
└── src/
    ├── main.js                 # Master orchestrator & state manager
    ├── style.css               # Dark luxury glassmorphic design system
    ├── core/                   # 3D Graphics Engine
    │   ├── SceneManager.js     # WebGL renderer, camera rigs, lighting, raycasting
    │   ├── DoorBuilder.js      # 3D door leaf mesh construction & shape slicing
    │   ├── MaterialManager.js  # PBR physical material factory & real-scale UVs
    │   ├── TextureGenerator.js # Procedural wood grains, fluted textures, bump maps
    │   └── HardwareBuilder.js  # Procedural handles, locks, pulls & jamb frames
    ├── ui/                     # Interactive UI Components
    │   ├── ViewportOverlay.js  # Topbar preset switcher & floating dock
    │   ├── Sidebar.js          # Right architectural drawer & laminate catalog
    │   ├── DoorSchematic.js    # Synchronized 2D SVG door map
    │   ├── CustomDesignerModal.js # 2D Vector CAD studio with auto-measure
    │   └── CutListModal.js     # Fabrication BOM & cut-list modal
    ├── config/                 # Catalogs & Design Libraries
    │   ├── presets.js          # Predefined door layouts & groove palettes
    │   ├── laminates.js        # 16 luxury laminates, veneers, stones & metals
    │   └── hardware.js         # Handle types & architectural finishes
    └── utils/                  # Helpers & Export
        ├── exporter.js         # 4K snapshot export & JSON serialization
        └── helpers.js          # Mathematical & unit conversion utilities
```

---

## 📄 License
MIT License.
