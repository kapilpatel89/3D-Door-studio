// Door Design Presets with exact panel geometry and groove parameters

export const DOOR_PRESETS = [
  {
    id: 'reference-6panel',
    name: 'Modern 6-Panel Groove (Reference)',
    description: '1 full-height vertical left plank + 5 stacked horizontal right slats with 6mm grooves',
    icon: 'layout-grid',
    calculatePanels: (doorWidth, doorHeight, grooveWidth) => {
      const leftWidth = Math.round(doorWidth * 0.22); // ~200mm on 900mm door
      const rightX = leftWidth + grooveWidth;
      const rightWidth = doorWidth - rightX;
      
      const numHoriz = 5;
      const totalGrooveH = (numHoriz - 1) * grooveWidth;
      const horizHeight = (doorHeight - totalGrooveH) / numHoriz;

      const panels = [
        {
          id: 'p_left_vert',
          name: 'Left Vertical Strip',
          x: 0,
          y: 0,
          width: leftWidth,
          height: doorHeight,
          defaultGrain: 'vertical',
          grainAngle: 0
        }
      ];

      for (let i = 0; i < numHoriz; i++) {
        const y = i * (horizHeight + grooveWidth);
        panels.push({
          id: `p_right_h${i + 1}`,
          name: `Right Horizontal Slat ${i + 1}`,
          x: rightX,
          y: y,
          width: rightWidth,
          height: horizHeight,
          defaultGrain: 'horizontal',
          grainAngle: 90
        });
      }

      // Linear groove lines metadata for wireframe & CNC cut-list
      const grooves = [
        // Vertical groove
        { type: 'vertical', x: leftWidth + grooveWidth / 2, y1: 0, y2: doorHeight, length: doorHeight }
      ];

      for (let i = 1; i < numHoriz; i++) {
        const y = i * horizHeight + (i - 0.5) * grooveWidth;
        grooves.push({
          type: 'horizontal',
          y: y,
          x1: rightX - grooveWidth,
          x2: doorWidth,
          length: rightWidth + grooveWidth
        });
      }

      return { panels, grooves };
    }
  },
  {
    id: 'horizontal-ladder-5',
    name: 'Equal Horizontal 5-Slat',
    description: '5 equal horizontal laminate planks separated by 4 continuous 6mm grooves',
    icon: 'align-justify',
    calculatePanels: (doorWidth, doorHeight, grooveWidth) => {
      const numPanels = 5;
      const totalGrooveH = (numPanels - 1) * grooveWidth;
      const panelHeight = (doorHeight - totalGrooveH) / numPanels;

      const panels = [];
      const grooves = [];

      for (let i = 0; i < numPanels; i++) {
        const y = i * (panelHeight + grooveWidth);
        panels.push({
          id: `p_h${i + 1}`,
          name: `Horizontal Plank ${i + 1}`,
          x: 0,
          y: y,
          width: doorWidth,
          height: panelHeight,
          defaultGrain: 'horizontal',
          grainAngle: 90
        });

        if (i > 0) {
          grooves.push({
            type: 'horizontal',
            y: y - grooveWidth / 2,
            x1: 0,
            x2: doorWidth,
            length: doorWidth
          });
        }
      }

      return { panels, grooves };
    }
  },
  {
    id: 'asymmetric-vertical-3',
    name: 'Triple Vertical Asymmetric',
    description: '3 vertical architectural panels with 2 continuous full-height 6mm CNC grooves',
    icon: 'columns',
    calculatePanels: (doorWidth, doorHeight, grooveWidth) => {
      const w1 = Math.round(doorWidth * 0.20);
      const w2 = Math.round(doorWidth * 0.45);
      const x2 = w1 + grooveWidth;
      const x3 = x2 + w2 + grooveWidth;
      const w3 = doorWidth - x3;

      const panels = [
        {
          id: 'p_v1',
          name: 'Left Vertical Column (20%)',
          x: 0,
          y: 0,
          width: w1,
          height: doorHeight,
          defaultGrain: 'vertical',
          grainAngle: 0
        },
        {
          id: 'p_v2',
          name: 'Center Vertical Column (45%)',
          x: x2,
          y: 0,
          width: w2,
          height: doorHeight,
          defaultGrain: 'vertical',
          grainAngle: 0
        },
        {
          id: 'p_v3',
          name: 'Right Vertical Column (35%)',
          x: x3,
          y: 0,
          width: w3,
          height: doorHeight,
          defaultGrain: 'vertical',
          grainAngle: 0
        }
      ];

      const grooves = [
        { type: 'vertical', x: w1 + grooveWidth / 2, y1: 0, y2: doorHeight, length: doorHeight },
        { type: 'vertical', x: x2 + w2 + grooveWidth / 2, y1: 0, y2: doorHeight, length: doorHeight }
      ];

      return { panels, grooves };
    }
  },
  {
    id: 'modern-grid-8',
    name: 'Contemporary 8-Panel Grid',
    description: '2 vertical columns × 4 horizontal rows with intersecting precision groove channels',
    icon: 'grid',
    calculatePanels: (doorWidth, doorHeight, grooveWidth) => {
      const colWidth = (doorWidth - grooveWidth) / 2;
      const numRows = 4;
      const totalRowGrooves = (numRows - 1) * grooveWidth;
      const rowHeight = (doorHeight - totalRowGrooves) / numRows;

      const panels = [];
      const grooves = [];

      for (let r = 0; r < numRows; r++) {
        const y = r * (rowHeight + grooveWidth);
        for (let c = 0; c < 2; c++) {
          const x = c * (colWidth + grooveWidth);
          panels.push({
            id: `p_grid_${r + 1}_${c + 1}`,
            name: `Grid Block (R${r + 1}, C${c + 1})`,
            x: x,
            y: y,
            width: colWidth,
            height: rowHeight,
            defaultGrain: c === 0 ? 'vertical' : 'horizontal',
            grainAngle: c === 0 ? 0 : 90
          });
        }

        if (r > 0) {
          grooves.push({
            type: 'horizontal',
            y: y - grooveWidth / 2,
            x1: 0,
            x2: doorWidth,
            length: doorWidth
          });
        }
      }

      grooves.push({
        type: 'vertical',
        x: colWidth + grooveWidth / 2,
        y1: 0,
        y2: doorHeight,
        length: doorHeight
      });

      return { panels, grooves };
    }
  },
  {
    id: 'perimeter-inlay',
    name: 'Modern Inlay Frame',
    description: 'Central main accent panel enclosed by a 100mm outer laminate border and 6mm groove',
    icon: 'square',
    calculatePanels: (doorWidth, doorHeight, grooveWidth) => {
      const borderSize = 100;
      const innerX = borderSize + grooveWidth;
      const innerY = borderSize + grooveWidth;
      const innerW = doorWidth - 2 * (borderSize + grooveWidth);
      const innerH = doorHeight - 2 * (borderSize + grooveWidth);

      const panels = [
        {
          id: 'p_frame_top',
          name: 'Top Frame Border',
          x: 0,
          y: doorHeight - borderSize,
          width: doorWidth,
          height: borderSize,
          defaultGrain: 'horizontal',
          grainAngle: 90
        },
        {
          id: 'p_frame_bottom',
          name: 'Bottom Frame Border',
          x: 0,
          y: 0,
          width: doorWidth,
          height: borderSize,
          defaultGrain: 'horizontal',
          grainAngle: 90
        },
        {
          id: 'p_frame_left',
          name: 'Left Frame Border',
          x: 0,
          y: borderSize + grooveWidth,
          width: borderSize,
          height: innerH,
          defaultGrain: 'vertical',
          grainAngle: 0
        },
        {
          id: 'p_frame_right',
          name: 'Right Frame Border',
          x: doorWidth - borderSize,
          y: borderSize + grooveWidth,
          width: borderSize,
          height: innerH,
          defaultGrain: 'vertical',
          grainAngle: 0
        },
        {
          id: 'p_center_main',
          name: 'Center Main Panel',
          x: innerX,
          y: innerY,
          width: innerW,
          height: innerH,
          defaultGrain: 'vertical',
          grainAngle: 0
        }
      ];

      const grooves = [
        { type: 'rect', x: borderSize + grooveWidth / 2, y: borderSize + grooveWidth / 2, width: doorWidth - 2 * (borderSize + grooveWidth / 2), height: doorHeight - 2 * (borderSize + grooveWidth / 2), length: 2 * (doorWidth + doorHeight - 4 * borderSize) }
      ];

      return { panels, grooves };
    }
  },
  {
    id: 'single-flush',
    name: 'Full Flush Door (Seamless)',
    description: 'Single seamless solid or wood grain laminate skin across the entire door',
    icon: 'maximize',
    calculatePanels: (doorWidth, doorHeight) => {
      return {
        panels: [
          {
            id: 'p_full_single',
            name: 'Full Door Laminate Skin',
            x: 0,
            y: 0,
            width: doorWidth,
            height: doorHeight,
            defaultGrain: 'vertical',
            grainAngle: 0
          }
        ],
        grooves: []
      };
    }
  }
];

export const GROOVE_COLOR_PRESETS = [
  { id: 'matte-black', name: 'CNC Matte Black (Standard)', color: '#121214', roughness: 0.85, metalness: 0.1 },
  { id: 'charcoal-grey', name: 'Dark Charcoal Inlay', color: '#28282e', roughness: 0.8, metalness: 0.2 },
  { id: 'brass-gold', name: 'Brushed Brass Inlay (6mm)', color: '#d4af37', roughness: 0.35, metalness: 0.9 },
  { id: 'chrome-silver', name: 'Polished Chrome Inlay', color: '#e8edf2', roughness: 0.15, metalness: 0.95 },
  { id: 'copper-bronze', name: 'Antique Bronze / Copper', color: '#a0583c', roughness: 0.4, metalness: 0.85 },
  { id: 'pure-white', name: 'White Inlay Strip', color: '#f5f5f7', roughness: 0.6, metalness: 0.05 },
  { id: 'deep-walnut', name: 'Deep Walnut Stained Groove', color: '#2b1b14', roughness: 0.9, metalness: 0.05 }
];
