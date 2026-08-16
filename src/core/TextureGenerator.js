// Ultra-fast, high-aesthetic procedural texture generator for realistic PBR laminates

export class TextureGenerator {
  static #cache = new Map();

  /**
   * Generates or retrieves cached canvas textures for a laminate definition (in < 3ms)
   */
  static getLaminateTextures(laminateDef, resolution = 512) {
    const cacheKey = `${laminateDef.id}_${resolution}`;
    if (this.#cache.has(cacheKey)) {
      return this.#cache.get(cacheKey);
    }

    let diffuseCanvas, normalCanvas, roughnessCanvas;

    switch (laminateDef.type) {
      case 'procedural-wood':
        ({ diffuseCanvas, normalCanvas, roughnessCanvas } = this.#generateWoodTextures(laminateDef, resolution));
        break;
      case 'procedural-marble':
        ({ diffuseCanvas, normalCanvas, roughnessCanvas } = this.#generateMarbleTextures(laminateDef, resolution));
        break;
      case 'procedural-stone':
        ({ diffuseCanvas, normalCanvas, roughnessCanvas } = this.#generateStoneTextures(laminateDef, resolution));
        break;
      case 'metallic':
        ({ diffuseCanvas, normalCanvas, roughnessCanvas } = this.#generateBrushedMetalTextures(laminateDef, resolution));
        break;
      case 'solid-color':
      default:
        ({ diffuseCanvas, normalCanvas, roughnessCanvas } = this.#generateSolidTextures(laminateDef, resolution));
        break;
    }

    const textures = {
      diffuseCanvas,
      normalCanvas,
      roughnessCanvas
    };

    this.#cache.set(cacheKey, textures);
    return textures;
  }

  // --- Fast & Beautiful Procedural Wood Synthesis ---
  static #generateWoodTextures(def, res) {
    const dCanvas = document.createElement('canvas');
    dCanvas.width = res;
    dCanvas.height = res;
    const ctx = dCanvas.getContext('2d');

    const cBase = def.baseColor || '#b46e38';
    const cGrain = def.grainColor || '#6d3c1a';
    const cDark = def.darkGrainColor || '#44220c';

    // 1. Base Gradient along grain
    const baseGrad = ctx.createLinearGradient(0, 0, res, 0);
    baseGrad.addColorStop(0.0, cBase);
    baseGrad.addColorStop(0.25, cGrain);
    baseGrad.addColorStop(0.5, cBase);
    baseGrad.addColorStop(0.75, cDark);
    baseGrad.addColorStop(1.0, cBase);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, res, res);

    // 2. Organic Wood Planks & Growth Ring Stripes (Canvas 2D Bezier Waves)
    ctx.lineWidth = 1.5;
    const numStripes = 55;
    for (let i = 0; i < numStripes; i++) {
      const xBase = (i / numStripes) * res;
      ctx.beginPath();
      ctx.moveTo(xBase, 0);
      
      const cp1x = xBase + Math.sin(i * 0.7) * 14;
      const cp2x = xBase + Math.cos(i * 0.9) * 18;
      const endX = xBase + Math.sin(i * 1.3) * 10;
      
      ctx.bezierCurveTo(cp1x, res * 0.33, cp2x, res * 0.66, endX, res);
      
      const isDark = (i % 3 === 0);
      ctx.strokeStyle = isDark ? cDark : cGrain;
      ctx.globalAlpha = isDark ? 0.35 : 0.22;
      ctx.stroke();
    }

    // 3. Wood Knots & Swirls (if defined)
    if (def.knotCount && def.knotCount > 0) {
      for (let k = 0; k < def.knotCount; k++) {
        const kx = (0.35 + k * 0.3) * res;
        const ky = (0.25 + k * 0.45) * res;
        for (let r = 8; r < 40; r += 6) {
          ctx.beginPath();
          ctx.ellipse(kx, ky, r * 0.5, r * 1.6, 0.05, 0, Math.PI * 2);
          ctx.strokeStyle = cDark;
          ctx.globalAlpha = 0.25;
          ctx.stroke();
        }
      }
    }

    // 4. Fine Wood Micro-Pores along grain
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = cDark;
    const stepX = 4;
    for (let x = 0; x < res; x += stepX) {
      if (Math.sin(x * 0.8) > 0.1) {
        for (let y = (x * 7) % 20; y < res; y += 14) {
          ctx.fillRect(x, y, 1, 6 + (x % 5));
        }
      }
    }
    ctx.globalAlpha = 1.0;

    // Normal Map Canvas
    const nCanvas = document.createElement('canvas');
    nCanvas.width = 128;
    nCanvas.height = 128;
    const nCtx = nCanvas.getContext('2d');
    nCtx.fillStyle = '#8080ff';
    nCtx.fillRect(0, 0, 128, 128);
    nCtx.fillStyle = 'rgba(110, 110, 240, 0.3)';
    for (let x = 0; x < 128; x += 4) {
      nCtx.fillRect(x, 0, 1.5, 128);
    }

    // Roughness Map Canvas
    const rCanvas = document.createElement('canvas');
    rCanvas.width = 64;
    rCanvas.height = 64;
    const rCtx = rCanvas.getContext('2d');
    const rVal = Math.round((def.roughness || 0.45) * 255);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, 0, 64, 64);

    return { diffuseCanvas: dCanvas, normalCanvas: nCanvas, roughnessCanvas: rCanvas };
  }

  // --- Fast Procedural Marble Synthesis ---
  static #generateMarbleTextures(def, res) {
    const dCanvas = document.createElement('canvas');
    dCanvas.width = res;
    dCanvas.height = res;
    const ctx = dCanvas.getContext('2d');

    const cBase = def.baseColor || '#f3f4f6';
    const cVein = def.veinColor || '#786e64';
    const cGold = def.goldVeinColor || '#b89045';

    ctx.fillStyle = cBase;
    ctx.fillRect(0, 0, res, res);

    // Dynamic Marble Veins
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Main Vein Branch
    ctx.beginPath();
    ctx.moveTo(0, res * 0.2);
    ctx.bezierCurveTo(res * 0.3, res * 0.4, res * 0.6, res * 0.1, res, res * 0.8);
    ctx.strokeStyle = cVein;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 6;
    ctx.stroke();

    // Fine branching veins
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      const sx = (i / 6) * res;
      ctx.moveTo(sx, 0);
      ctx.bezierCurveTo(sx + 80, res * 0.4, sx - 60, res * 0.7, sx + 40, res);
      ctx.strokeStyle = (i % 2 === 0) ? cGold : cVein;
      ctx.globalAlpha = (i % 2 === 0) ? 0.35 : 0.25;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    const nCanvas = document.createElement('canvas');
    nCanvas.width = 32;
    nCanvas.height = 32;
    const nCtx = nCanvas.getContext('2d');
    nCtx.fillStyle = '#8080ff';
    nCtx.fillRect(0, 0, 32, 32);

    const rCanvas = document.createElement('canvas');
    rCanvas.width = 32;
    rCanvas.height = 32;
    const rCtx = rCanvas.getContext('2d');
    const rVal = Math.round((def.roughness || 0.15) * 255);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, 0, 32, 32);

    return { diffuseCanvas: dCanvas, normalCanvas: nCanvas, roughnessCanvas: rCanvas };
  }

  // --- Fast Procedural Stone / Concrete ---
  static #generateStoneTextures(def, res) {
    const dCanvas = document.createElement('canvas');
    dCanvas.width = res;
    dCanvas.height = res;
    const ctx = dCanvas.getContext('2d');

    const cBase = def.baseColor || '#76787d';
    const cSpot = def.spotColor || '#4f5054';

    ctx.fillStyle = cBase;
    ctx.fillRect(0, 0, res, res);

    ctx.fillStyle = cSpot;
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 400; i++) {
      const rx = Math.random() * res;
      const ry = Math.random() * res;
      const rs = Math.random() * 4 + 1;
      ctx.fillRect(rx, ry, rs, rs);
    }
    ctx.globalAlpha = 1.0;

    const nCanvas = document.createElement('canvas');
    nCanvas.width = 64;
    nCanvas.height = 64;
    const nCtx = nCanvas.getContext('2d');
    nCtx.fillStyle = '#8080ff';
    nCtx.fillRect(0, 0, 64, 64);

    const rCanvas = document.createElement('canvas');
    rCanvas.width = 32;
    rCanvas.height = 32;
    const rCtx = rCanvas.getContext('2d');
    const rVal = Math.round((def.roughness || 0.85) * 255);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, 0, 32, 32);

    return { diffuseCanvas: dCanvas, normalCanvas: nCanvas, roughnessCanvas: rCanvas };
  }

  // --- Fast Brushed Metal ---
  static #generateBrushedMetalTextures(def, res) {
    const dCanvas = document.createElement('canvas');
    dCanvas.width = res;
    dCanvas.height = res;
    const ctx = dCanvas.getContext('2d');

    const cBase = def.baseColor || '#d6a84f';
    ctx.fillStyle = cBase;
    ctx.fillRect(0, 0, res, res);

    // Fine anisotropic brushed streaks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    for (let x = 0; x < res; x += 2) {
      if (Math.sin(x * 1.5) > 0) {
        ctx.fillRect(x, 0, 1, res);
      }
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    for (let x = 1; x < res; x += 3) {
      if (Math.cos(x * 1.2) > 0) {
        ctx.fillRect(x, 0, 1, res);
      }
    }

    const nCanvas = document.createElement('canvas');
    nCanvas.width = 64;
    nCanvas.height = 64;
    const nCtx = nCanvas.getContext('2d');
    nCtx.fillStyle = '#8080ff';
    nCtx.fillRect(0, 0, 64, 64);

    const rCanvas = document.createElement('canvas');
    rCanvas.width = 32;
    rCanvas.height = 32;
    const rCtx = rCanvas.getContext('2d');
    const rVal = Math.round((def.roughness || 0.32) * 255);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, 0, 32, 32);

    return { diffuseCanvas: dCanvas, normalCanvas: nCanvas, roughnessCanvas: rCanvas };
  }

  // --- Solid Color ---
  static #generateSolidTextures(def, res) {
    const dCanvas = document.createElement('canvas');
    dCanvas.width = 32;
    dCanvas.height = 32;
    const ctx = dCanvas.getContext('2d');
    ctx.fillStyle = def.baseColor || '#171719';
    ctx.fillRect(0, 0, 32, 32);

    const nCanvas = document.createElement('canvas');
    nCanvas.width = 16;
    nCanvas.height = 16;
    const nCtx = nCanvas.getContext('2d');
    nCtx.fillStyle = '#8080ff';
    nCtx.fillRect(0, 0, 16, 16);

    const rCanvas = document.createElement('canvas');
    rCanvas.width = 16;
    rCanvas.height = 16;
    const rCtx = rCanvas.getContext('2d');
    const rVal = Math.round((def.roughness || 0.85) * 255);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, 0, 16, 16);

    return { diffuseCanvas: dCanvas, normalCanvas: nCanvas, roughnessCanvas: rCanvas };
  }
}
