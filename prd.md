# 📄 Product Requirements Document (PRD)
## 🏛️ 3D Door Studio – Precision CNC Laminate Customizer & CAD Designer

---

## 1. Executive Summary

**3D Door Studio** is a state-of-the-art, browser-based 3D architectural configuration and CAD customization platform for interior and exterior flush doors. It bridges the gap between architectural aesthetic visualization and fabrication reality by allowing interior designers, architects, homeowners, and CNC fabricators to:
1. Visualize doors in photorealistic real-time 3D with physically accurate materials (PBR).
2. Design custom CNC groove cuts (6mm width, 4mm recessed depth) using an integrated interactive 2D vector CAD studio with lines, pencil paths, frames, circles, and ovals.
3. Apply individual laminate, veneer, fluted, metallic, and marble finishes to separate door zones, slats, and inlaid shapes with true real-world scaling (no texture compression or distortion).
4. Automatically slice door panels and inlaid shapes when dividing lines pass through them, unlocking total customization freedom.
5. Generate instant fabrication Bills of Materials (BOM) and exact cut-lists with millimeter-level precision.

---

## 2. Target Audience & User Personas

| Persona | Primary Goal | Key Features Used |
| :--- | :--- | :--- |
| **Interior Designers & Architects** | Showcase bespoke door designs to clients in luxury lighting environments. | 3D Viewport, Studio Ambience Lighting, 4K Snapshot Export, Custom Image Upload. |
| **CNC Fabricators & Woodworkers** | Extract exact linear cut lengths and cut-list dimensions for fabrication. | Cut-List & BOM Modal, 6mm Groove Specs, Linear Cut Meters, JSON Export. |
| **Homeowners & End Consumers** | Experiment with door aesthetics, grain orientations, and color combinations. | Preset Switcher, 2D Door Map, 1-Click Laminate Palette, Live Door Swing. |
| **Laminate Manufacturers** | Digital showcase of surface catalogs mapped accurately across complex door profiles. | Real-Scale UV Mapping, Grain Rotation (0°/90°), Procedural & Custom Textures. |

---

## 3. Product Vision & Core Principles

- **Zero Texture Distortion**: Real-world laminate sheets (8ft × 4ft / 2440mm × 1220mm) are mathematically mapped without stretching or compression.
- **True CNC Groove Depth**: Groove cuts realistically penetrate 4mm into the door substrate with dark recessed channel geometry, cast shadows, and edge chamfers.
- **Unrestricted Customization**: Any drawn line (vertical, horizontal, or diagonal) automatically slices the underlying door and overlapping inlays into independent selectable pieces.
- **Seamless 2D & 3D Synchronization**: Modifications made in 3D, the 2D CAD studio, or the sidebar schematic update all views instantly.
- **Local & Fast**: Operates 100% in-browser with zero mandatory server latency, sub-50ms procedural texture generation, and 60 FPS WebGL rendering.

---

## 4. Functional Requirements

### 4.1. Real-Time 3D Viewport & Scene Interaction
- **Rendering Engine**: Three.js WebGL renderer with PBR Physical Materials, realistic lighting, directional shadows, and subtle ground reflection.
- **Interactive Orbit Controls**: Smooth rotation, panning, and zoom with constrained polar angles (preventing disorienting camera flips).
- **Camera Presets**: 1-click camera views:
  - **Front View**: Orthographic-aligned perspective for full door inspection.
  - **3D Isometric View**: 45° angle highlighting depth, thickness, and lighting.
  - **Groove Zoom**: Macro close-up inspecting 6mm CNC cut channels and 4mm depth.
  - **Handle Close-Up**: Focuses on architectural handle geometry and finish.
  - **Reset View**: Returns camera to initial studio framing.
- **Interactive Door Swing**: Animated door leaf swing (0° to 95° open/close) around authentic hinge pivot points.
- **Exploded Layer View**: Continuous 0–100% slider expanding the door into its architectural layers (Front Laminate Skins → CNC Grooves → Substrate Core → Back Laminate Skin).
- **3D Dimension Annotations**: Live leader lines and dimension badges indicating exact door width and height in millimeters.
- **Studio Ambience Switcher**: 4 curated HD lighting environments:
  1. *Dark Luxury Studio* (Deep charcoal, cyan rim light).
  2. *Warm Interior* (Warm tungsten residential ambience).
  3. *Bright Showroom* (Neutral daylight architectural gallery).
  4. *Minimal Charcoal* (High-contrast studio lighting).

### 4.2. Precision CNC Groove System
- **Groove Dimensions**:
  - Standard width: **6.0 mm** (configurable from 4mm to 12mm).
  - Standard cut depth: **4.0 mm** (configurable from 2mm to 8mm).
- **Groove Inlay Finishes**:
  - *Matte Black (Standard CNC cut)*
  - *Brushed Brass / Gold Inlay*
  - *Polished Chrome Inlay*
  - *Rose Gold Inlay*
  - *Dark Walnut V-Groove*
- **Visual Realism**: Grooves use depth-tested recessed geometry with `polygonOffset` shader priority, ensuring channels cut visibly into laminate faces without z-fighting.

### 4.3. 2D Vector CAD Groove Studio
- **Modal Workspace**: Dedicated CAD overlay with high-resolution SVG canvas matching door aspect ratio.
- **Vector Drawing Tools**:
  - **👆 Select & Move Tool (`V`)**: Select drawn shapes, drag to reposition, and resize via corner/edge handles.
  - **📏 Straight Line Tool (`L`)**: Draw straight or angled groove cuts with auto-snapping.
  - **✏️ Pencil / Freehand Tool (`P`)**: Draw smooth organic spline groove channels.
  - **🔲 Box / Frame Tool (`R`)**: Draw rectangular frame inlays.
  - **⭕ Circle Tool (`C`)**: Draw circular groove inlays with radial sizing.
  - **⬭ Oval / Ellipse Tool (`O`)**: Draw proportional elliptical inlays.
  - **🧽 Eraser Tool (`E`)**: Click any element to remove it.
- **Smart Auto-Measure & Magnetic Guidelines**:
  - **Centerline Snapping**: Automatically snaps shapes to Vertical Center (`X = 450mm`) and Horizontal Center (`Y = 1050mm`) within 14mm tolerance.
  - **Visual Center Badges**: Displays glowing `🎯 CENTER X` and `🎯 CENTER Y` callouts.
  - **Real-Time Dimension Arrows**: Live CAD measurement arrows displaying exact distances from shape bounds to Left, Right, Top, and Bottom door edges in millimeters.
  - **Toggleable**: Button to toggle auto-measure guides on/off.
- **Inspector Bar**:
  - Numeric inputs for exact millimeter positioning (`X`, `Y`, `W`, `H`, `Radius`).
  - Alignment buttons: `↔ Center H`, `↕ Center V`.
  - Action buttons: `📋 Duplicate (Ctrl+D)`, `🗑️ Delete (Del)`.
- **History Stack**: Full Undo (`Ctrl+Z`) and Redo (`Ctrl+Y`) supporting up to 30 history states.
- **Quick Architectural Templates**:
  - *Ref 6-Panel*: 1 vertical strip + 5 horizontal slats.
  - *5-Slat Ladder*: 5 equal horizontal slats.
  - *Center Circle*: Concentric circles with horizontal cross cut.
  - *Double Frame*: Contemporary nested rectangular inlays.
  - *Chevron V*: Modern geometric V-groove array.

### 4.4. Automated Shape Slicing & Multi-Zone Customization
- **Full Partitioning**: Dividing lines (vertical, horizontal, or angled) segment the door into independent selectable fields (`Left Door Field`, `Right Door Field`, `Vertical Columns`, `Horizontal Slats`).
- **Intersecting Shape Slicing**: When any dividing line crosses an inlaid box, circle, or oval:
  - Circles are automatically sliced into `Circle Inlay (Left Half)` and `Circle Inlay (Right Half)` (true 3D extruded semicircles).
  - Ovals are sliced into `Oval Inlay (Left Half)` and `Oval Inlay (Right Half)`.
  - Boxes are sliced into `Box Inlay (Left Half)` and `Box Inlay (Right Half)`.
- **Independent Material Application**: Each sliced half can be selected independently in 3D or on the 2D map to apply different laminates, grain angles, and tints.

### 4.5. Laminate & Material Library
- **Categories**:
  - *Natural Wood Veneers* (Honey Teak, American Walnut, Bleached Oak, Smoked Oak, Ebony Ash).
  - *Solid Mattes* (Obsidian Black, Nordic White, Cashmere Grey, Sage Green).
  - *Modern Metallics* (Brushed Brass, Brushed Champagne, Anodized Titanium).
  - *Luxury Stones* (Carrara White Marble, Nero Marquina Marble).
  - *Fluted & Textured* (Ribbed Fluted Oak, Linear Acoustic Slats).
- **Physical UV Texture Engine**:
  - Maps textures using real 1220mm × 2440mm sheet proportions.
  - Preserves continuous grain pattern across adjacent panels or rotates grain 90° for horizontal slats.
  - Supports user scaling (`0.5x` to `3.0x`), offset translation, and custom RGB color tinting.
- **Custom Image Upload**:
  - Upload PNG, JPG, or WebP images.
  - Generates instant PBR materials with non-compressing real-scale mapping.

### 4.6. Architectural Hardware & Frame
- **Hardware Types**:
  - *Modern Architectural Lever* (Square escutcheon with ergonomic lever).
  - *Minimalist Smart Lock* (Digital keypad + integrated biometric pull).
  - *Long Vertical Pull Bar* (Full-height modern commercial pull).
  - *Flush Recessed Pocket Pull* (Sleek minimalist sliding profile).
- **Hardware Finishes**: *Matte Black*, *Brushed Brass / Gold*, *Brushed Stainless Steel*, *Gunmetal Anthracite*.
- **Perimeter Frame**: Optional matching architectural jamb frame with rebate and dark shadow reveal.

### 4.7. Fabrication Cut-List & BOM System
- Computes exact dimensions for every individual laminate piece (Width, Height, Area in sqft & m², Grain Direction).
- Calculates total linear meters of CNC groove routing.
- Computes total door surface area and hardware specification summary.
- Modal presentation formatted for workshop fabrication handoff.

### 4.8. Design Export & Persistence
- **4K Studio Snapshot**: Captures clean, high-resolution PNG renders directly from the WebGL canvas.
- **JSON Save/Load**: Exports complete door specifications (dimensions, presets, custom shapes, individual panel laminates, hardware) to `.json` files and restores them instantly.

---

## 5. Non-Functional Requirements

- **Performance**: 60 FPS viewport rendering on modern desktop/laptop GPUs; procedural texture generation under 50ms.
- **Browser Compatibility**: Chrome, Edge, Firefox, Safari (WebGL 2.0 supported).
- **Responsiveness**: Fluid layout adapting from wide desktop screens down to tablets.
- **Zero Cloud Latency**: All geometry generation, texture synthesis, and BOM calculations execute client-side.

---

## 6. Success Metrics & KPIs

1. **Customization Speed**: Users can create a custom CAD door design from scratch and apply multi-laminate finishes in under 2 minutes.
2. **Fabrication Accuracy**: 100% mathematical correlation between 3D visual panels and the fabrication cut-list dimensions.
3. **Engagement**: Average user session includes multiple custom CAD drawings, exploded view inspections, and laminate swaps.
