// Door Hardware (Handles, Locks, Hinges) presets

export const HARDWARE_TYPES = [
  {
    id: 'modern-lever',
    name: 'Modern Architectural Lever Handle',
    description: 'Sleek geometric square rosette with minimalist ergonomic lever handle',
    type: 'lever',
    defaultHeight: 1000 // mm from bottom of door
  },
  {
    id: 'long-pull-bar',
    name: 'Luxury Vertical Pull Bar (600mm)',
    description: 'Contemporary square profile vertical pull handle for main entrance doors',
    type: 'pull-bar',
    defaultHeight: 1000
  },
  {
    id: 'smart-digital-lock',
    name: 'Smart Digital Keypad & Fingerprint Lock',
    description: 'High-tech matte black biometric lock with numeric touch panel and integrated handle',
    type: 'digital',
    defaultHeight: 1020
  },
  {
    id: 'round-rosette-lever',
    name: 'Minimalist Round Rosette Lever',
    description: 'Timeless cylindrical escutcheon with soft-edged curved lever',
    type: 'round-lever',
    defaultHeight: 1000
  },
  {
    id: 'none',
    name: 'No Hardware (Bare Door Panel)',
    description: 'Display door panel without any handles or locks',
    type: 'none',
    defaultHeight: 1000
  }
];

export const HARDWARE_FINISHES = [
  { id: 'matte-black', name: 'Matte Black', color: '#1a1a1d', roughness: 0.55, metalness: 0.4 },
  { id: 'brushed-brass', name: 'Brushed Brass / Satin Gold', color: '#d9b358', roughness: 0.32, metalness: 0.85 },
  { id: 'satin-chrome', name: 'Satin Stainless Steel', color: '#c8ced6', roughness: 0.28, metalness: 0.9 },
  { id: 'gunmetal-grey', name: 'Gunmetal Titanium', color: '#43474d', roughness: 0.35, metalness: 0.8 },
  { id: 'rose-gold', name: 'Brushed Rose Gold', color: '#c58474', roughness: 0.3, metalness: 0.85 }
];
