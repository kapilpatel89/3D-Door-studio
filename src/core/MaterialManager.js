import * as THREE from 'three';
import { TextureGenerator } from './TextureGenerator.js';

export class MaterialManager {
  constructor() {
    this.textureLoader = new THREE.TextureLoader();
    this.customUploadedTextures = new Map();

    // Standard real-world laminate sheet reference dimensions in mm (8ft x 4ft = 2440mm x 1220mm)
    this.sheetWidthMm = 1220;
    this.sheetHeightMm = 2440;
  }

  /**
   * Registers a user-uploaded image texture
   */
  async registerCustomImageLaminate(id, name, imageFileOrUrl) {
    return new Promise((resolve, reject) => {
      let url = imageFileOrUrl;
      if (imageFileOrUrl instanceof File || imageFileOrUrl instanceof Blob) {
        url = URL.createObjectURL(imageFileOrUrl);
      }
      this.textureLoader.load(
        url,
        (texture) => {
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.RepeatWrapping;
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.needsUpdate = true;
          const customDef = {
            id,
            name: name || 'Custom Uploaded Laminate',
            category: 'custom',
            type: 'custom-image',
            textureInstance: texture,
            roughness: 0.45,
            metalness: 0.02,
            clearcoat: 0.1,
            bumpScale: 0.03,
            previewUrl: url
          };
          this.customUploadedTextures.set(id, customDef);
          resolve(customDef);
        },
        undefined,
        (err) => {
          console.error('Error loading custom laminate:', err);
          reject(err);
        }
      );
    });
  }

  /**
   * Creates a high-end Physical PBR material for a panel with physical UV non-distorting mapping
   */
  getPanelMaterial(laminateDef, panelConfig) {
    const {
      width = 900,
      height = 2100,
      x = 0,
      y = 0,
      grainAngle = 0,
      scale = 1.0,
      offsetX = 0,
      offsetY = 0,
      tintColor = null,
      customRoughness = null,
      customMetalness = null
    } = panelConfig;

    const roughness = customRoughness !== null ? customRoughness : (laminateDef.roughness ?? 0.45);
    const metalness = customMetalness !== null ? customMetalness : (laminateDef.metalness ?? 0.02);

    let diffuseMap, normalMap, roughnessMap;

    // 1. Custom Image Texture
    if (laminateDef.type === 'custom-image' && laminateDef.textureInstance) {
      diffuseMap = laminateDef.textureInstance.clone();
      diffuseMap.wrapS = THREE.RepeatWrapping;
      diffuseMap.wrapT = THREE.RepeatWrapping;
      diffuseMap.colorSpace = THREE.SRGBColorSpace;
      this.#applyUV(diffuseMap, width, height, x, y, grainAngle, scale, offsetX, offsetY);
      diffuseMap.needsUpdate = true;
    } else {
      // 2. Fast Procedural Texture (< 2ms)
      const canvases = TextureGenerator.getLaminateTextures(laminateDef, 512);

      diffuseMap = new THREE.CanvasTexture(canvases.diffuseCanvas);
      diffuseMap.wrapS = THREE.RepeatWrapping;
      diffuseMap.wrapT = THREE.RepeatWrapping;
      diffuseMap.colorSpace = THREE.SRGBColorSpace;
      this.#applyUV(diffuseMap, width, height, x, y, grainAngle, scale, offsetX, offsetY);
      diffuseMap.needsUpdate = true;

      if (canvases.normalCanvas) {
        normalMap = new THREE.CanvasTexture(canvases.normalCanvas);
        normalMap.wrapS = THREE.RepeatWrapping;
        normalMap.wrapT = THREE.RepeatWrapping;
        this.#applyUV(normalMap, width, height, x, y, grainAngle, scale, offsetX, offsetY);
        normalMap.needsUpdate = true;
      }

      if (canvases.roughnessCanvas) {
        roughnessMap = new THREE.CanvasTexture(canvases.roughnessCanvas);
        roughnessMap.wrapS = THREE.RepeatWrapping;
        roughnessMap.wrapT = THREE.RepeatWrapping;
        this.#applyUV(roughnessMap, width, height, x, y, grainAngle, scale, offsetX, offsetY);
        roughnessMap.needsUpdate = true;
      }
    }

    const material = new THREE.MeshPhysicalMaterial({
      map: diffuseMap,
      normalMap: normalMap || null,
      normalScale: new THREE.Vector2(laminateDef.bumpScale || 0.03, laminateDef.bumpScale || 0.03),
      roughnessMap: roughnessMap || null,
      roughness,
      metalness,
      clearcoat: laminateDef.clearcoat || 0.0,
      clearcoatRoughness: 0.1,
      color: tintColor ? new THREE.Color(tintColor) : new THREE.Color(0xffffff),
      side: THREE.FrontSide,
      shadowSide: THREE.FrontSide
    });

    material.userData = {
      laminateId: laminateDef.id,
      panelId: panelConfig.id,
      grainAngle,
      scale,
      tintColor
    };

    material.needsUpdate = true;
    return material;
  }

  /**
   * Applies physical world-scale UV coordinates (Non-compressed / Non-distorted)
   */
  #applyUV(texture, widthMm, heightMm, xMm, yMm, grainAngleDeg, userScale, userOffX, userOffY) {
    const sW = this.sheetWidthMm / (userScale || 1.0);
    const sH = this.sheetHeightMm / (userScale || 1.0);

    if (grainAngleDeg === 90 || grainAngleDeg === 270) {
      // Horizontal grain orientation (Swap axes)
      texture.repeat.set(heightMm / sW, widthMm / sH);
      texture.offset.set(((yMm / sW) + userOffX) % 1, ((xMm / sH) + userOffY) % 1);
    } else {
      // Vertical grain orientation
      texture.repeat.set(widthMm / sW, heightMm / sH);
      texture.offset.set(((xMm / sW) + userOffX) % 1, ((yMm / sH) + userOffY) % 1);
    }

    texture.center.set(0.5, 0.5);
    texture.rotation = (grainAngleDeg * Math.PI) / 180;
    texture.needsUpdate = true;
  }

  /**
   * Creates a groove channel material (Matte Black, Brass, Chrome, etc.)
   */
  getGrooveMaterial(groovePreset) {
    const color = groovePreset ? (groovePreset.color || '#111113') : '#111113';
    const roughness = groovePreset ? (groovePreset.roughness ?? 0.85) : 0.85;
    const metalness = groovePreset ? (groovePreset.metalness ?? 0.1) : 0.1;

    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness,
      metalness,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3
    });
  }

  /**
   * Creates door core / substrate material
   */
  getCoreMaterial() {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3a2318'),
      roughness: 0.85,
      metalness: 0.05
    });
  }
}
