# 🎨 UI/UX Design System & Visual Aesthetic Guide
## 🏛️ 3D Door Studio – Precision CNC Laminate Customizer & CAD Designer

---

## 1. Design Philosophy & Aesthetic Pillars

3D Door Studio embraces a **Dark Luxury Architectural Glassmorphism** visual language inspired by high-end 3D CAD suites and modern architectural studios. The interface combines dark obsidian surfaces, luminous frosted glass overlays, crisp neon cyan guidelines, and vibrant electric pink magnetic alignment indicators.

```
       ┌─────────────────────────────────────────────────────────────┐
       │                     DESIGN PRINCIPLES                       │
       ├───────────────────┬───────────────────┬─────────────────────┤
       │  ARCHITECTURAL    │  PRECISION &      │  FLUIDITY &         │
       │  ELEGANCE         │  CLARITY          │  TACTILITY          │
       │                   │                   │                     │
       │  • Deep dark      │  • High-contrast  │  • 60 FPS spring    │
       │    surfaces       │    CAD leaders    │    micro-animations │
       │  • Frosted glass  │  • Real-time mm   │  • Luminous hover   │
       │    cards          │    readouts       │    feedback         │
       │  • Luminous cyan  │  • Snapping       │  • Tactile audio-   │
       │    accents        │    markers        │    visual response  │
       └───────────────────┴───────────────────┴─────────────────────┘
```

---

## 2. Color Palette & Design Tokens

### 2.1. Core Palette

```css
:root {
  /* Base Surfaces */
  --bg-primary: #0a0c10;          /* Deep obsidian background */
  --bg-surface: #12161f;          /* Elevated container surface */
  --bg-surface-elevated: #1a202c; /* Card & modal surface */
  
  /* Glassmorphic Layering */
  --glass-bg: rgba(18, 22, 31, 0.72);
  --glass-border: rgba(255, 255, 255, 0.08);
  --glass-border-hover: rgba(0, 210, 255, 0.4);
  --glass-blur: blur(16px);

  /* Architectural Accents */
  --accent-cyan: #00d2ff;         /* Primary brand accent & active selection */
  --accent-cyan-glow: rgba(0, 210, 255, 0.25);
  --accent-magenta: #ff007f;      /* Centerline magnetic snap & alerts */
  --accent-gold: #e5a93c;         /* Premium badges & warnings */
  --accent-success: #10b981;      /* Success & verification */

  /* Text & Typography */
  --text-primary: #f8fafc;        /* High-contrast crisp text */
  --text-secondary: #94a3b8;      /* Subtitles & metadata */
  --text-muted: #64748b;          /* Hints & inactive states */

  /* CNC Groove Reference Colors */
  --groove-black: #121214;        /* Matte black CNC cut channel */
  --groove-brass: #d4af37;        /* Metallic brass inlay */
  --groove-chrome: #e2e8f0;       /* Polished chrome inlay */
}
```

---

## 3. Typography Hierarchy

The studio utilizes Google's **Inter** typeface for optimal legibility across both technical CAD numbers and luxury product labels.

| Element | Size / Weight | Letter Spacing | Purpose |
| :--- | :--- | :--- | :--- |
| **Brand Title** | `18px` / Bold (700) | `+0.05em` | Topbar Studio Logo & Identity |
| **Modal Title** | `20px` / Bold (700) | `-0.01em` | CAD Studio & Cut-List Dialog Headers |
| **Section Header** | `14px` / Semi-Bold (600) | `+0.03em` | Sidebar category titles (Uppercase) |
| **Body Primary** | `13px` / Medium (500) | `normal` | Panel names, laminate cards, buttons |
| **Technical Badges** | `11px` / Bold (700) | `+0.04em` | Dimensions, cut depths, part counts |
| **CAD Tooltips** | `12px` / Mono (600) | `+0.02em` | Live X/Y coordinates & distance callouts |

---

## 4. UI Layout & Component Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 🏛️ DOOR STUDIO 3D  [ Equal Horizontal 5-Slat ▼ ]  [ 900 × 2100 mm ]  [✏️ Draw] [📋 BOM] [📸 4K] │
├──────────────────────────────────────────────────────────────┬──────────────┤
│                                                              │ ┌──────────┐ │
│                                                              │ │  TABS    │ │
│                                                              │ ├──────────┤ │
│                                                              │ │ 🎯 Target│ │
│                                                              │ ├──────────┤ │
│                                                              │ │ 🗺️ 2D Map│ │
│                        3D VIEWPORT                           │ ├──────────┤ │
│                     (WebGL Canvas)                           │ │ 📁 Upload│ │
│                                                              │ ├──────────┤ │
│                                                              │ │ 🎨 Library│ │
│                                                              │ │          │ │
│                                                              │ │ [Card 1] │ │
│                                                              │ │ [Card 2] │ │
│  ┌────────────────────────────────────────────────────────┐  │ │ [Card 3] │ │
│  │ [Front][3D Iso][Zoom][Reset] | [🚪 Open] | 💥 Explode 0%│  │ │ [Card 4] │ │
│  └────────────────────────────────────────────────────────┘  │ └──────────┘ │
└──────────────────────────────────────────────────────────────┴──────────────┘
```

### 4.1. Top Navigation Bar (`studio-topbar`)
- **Brand Identity**: Metallic door icon with illuminated typography.
- **Dynamic Preset Dropdown**: Native-styled dark select with subtle glass borders, immediately showing active preset or `✏️ Custom Drawn CAD Door`.
- **Dimension Pill**: Pill-shaped glowing badge displaying current physical dimensions and groove depth.
- **Action Group**: High-prominence action triggers (`Draw Custom Door`, `Cut-List BOM`, `4K Render`, `Save/Load JSON`).

### 4.2. Floating 3D Studio Dock (`floating-dock`)
- **Camera View Controller**: Segmented glass buttons for instant camera perspectives (*Front*, *3D Iso*, *Groove Zoom*, *Handle*, *Reset*).
- **Door Swing Trigger**: Glowing toggle button opening/closing the door leaf with smooth angular interpolation.
- **Exploded View Slider**: Interactive range control with live percentage pill (`0%` to `100%`).
- **3D Dimensions Toggle**: Quick switch to hide/show viewport dimension markers.
- **Studio Ambience Switcher**: Dropdown selecting the 3D lighting environment.

### 4.3. Right Architectural Sidebar (`studio-sidebar`)
- **Navigation Tabs**: High-contrast icon + text tabs (*✨ Laminates*, *📐 6mm Grooves*, *🚪 Hardware*, *📏 Specs*).
- **Target Selection Card**: Dual-button toggle:
  - `🎯 Selected Box`: Applies laminates/tints exclusively to the clicked panel or sliced half.
  - `🚪 Entire Door (All)`: Applies finishes across all door panels simultaneously.
- **2D Interactive Door Schematic (`schematic-sidebar-box`)**:
  - Live SVG schematic representing the authentic 3D door layout.
  - Sliced semicircles, semi-ovals, and rectangular slats highlight with glowing cyan borders (`#00d2ff`) when active.
- **Laminate Catalog Grid**: Two-column visual cards with procedural preview swatches, material names, category pills, and active check badges.

---

## 5. 2D Vector CAD Studio UI/UX (`designer-dialog`)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 📐 Custom Door Groove CAD Studio                                         ✕ │
├──────────────┬──────────────────────────────────────────────────────────────┤
│ TOOLS        │ [📏 900×2100mm] [⚡ Elements: 3] [🔪 Cut: 4.2m] [↩ Undo][🗑️ Clear] │
│ ──────────── ├──────────────────────────────────────────────────────────────┤
│ 👆 Select    │ INSPECTOR: [⭕ CIRCLE] CX: 450 CY: 1050 R: 280mm [↔ Center] [🗑️] │
│ 📏 Line      ├──────────────────────────────────────────────────────────────┤
│ ✏️ Pencil    │                                                              │
│ 🔲 Box       │                  ┌──────────────────────┐                    │
│ ⭕ Circle    │                  │                      │                    │
│ ⬭ Oval       │  <-- 170mm -->   │   🎯 CENTER X: 450   │   <-- 170mm -->    │
│ 🧽 Eraser    │                  │                      │                    │
│ ──────────── │                  └──────────────────────┘                    │
│ 📐 Guides    │                                                              │
│ 📋 Templates │                                                              │
│ ⚙️ Width: 6mm│                  X: 450 mm  |  Y: 1050 mm                    │
├──────────────┴──────────────────────────────────────────────────────────────┤
│ [Cancel]                                 [✨ Generate 3D Door & Apply Laminates] │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 5.1. Smart Magnetic Guidelines & Snapping
- **Magnetic Snapping**: Shapes smoothly snap to the door's centerline when within 14mm.
- **Luminous Alignment Badges**: Neon magenta (`#ff007f`) dashed centerlines and pill badges highlight `🎯 CENTER X: 450mm` and `🎯 CENTER Y: 1050mm`.
- **Dynamic Dimension Arrows**: Cyan double-ended arrows dynamically display the exact clearance distance (in mm) between the shape bounds and the Left, Right, Top, and Bottom door edges.

### 5.2. Transform Gizmo Handles
- **Move Zone**: Clicking and dragging inside any shape moves the element.
- **Resize Handles**:
  - Corner square handles for proportional 2D scaling.
  - Edge square handles for 1D width/height scaling.
  - Circle/Oval radial circular handles for radius adjustments.
  - Line circular endpoints for moving start and end positions.

---

## 6. Micro-Interactions & Motion Choreography

1. **Hover Elevations**: Laminate cards elevate by `-2px` with a cyan shadow glow (`box-shadow: 0 8px 24px rgba(0, 210, 255, 0.25)`).
2. **Active Outline Glow**: Sliced panels in 3D pulse with a subtle cyan emissive glow (`emissive: #00d2ff, intensity: 0.25`).
3. **Door Swing Animation**: Easing curve (`Cubic-Bezier`) rotating the door leaf smoothly from $0^\circ$ to $95^\circ$.
4. **Exploded View Transition**: Spring interpolation pushing front laminate panels forward, grooves midway, and core backward.
5. **Toast Notifications**: Smooth translateY fade-in with 3.2s auto-dismissal.
