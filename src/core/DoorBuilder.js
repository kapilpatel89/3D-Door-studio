import * as THREE from 'three';
import { mmToMeters, metersToMm } from '../utils/helpers.js';
import { DOOR_PRESETS, GROOVE_COLOR_PRESETS } from '../config/presets.js';

export class DoorBuilder {
  constructor(materialManager) {
    this.materialManager = materialManager;

    // Main 3D Container Hierarchy
    this.doorGroup = new THREE.Group(); // Master container (holds door + frame)
    this.doorLeaf = new THREE.Group();  // Revolving door leaf (rotates around hinges)
    this.doorGroup.add(this.doorLeaf);

    // Layer Sub-groups for exploded view
    this.coreGroup = new THREE.Group();
    this.panelsGroup = new THREE.Group();
    this.groovesGroup = new THREE.Group();
    this.annotationsGroup = new THREE.Group();

    this.doorLeaf.add(this.coreGroup);
    this.doorLeaf.add(this.panelsGroup);
    this.doorLeaf.add(this.groovesGroup);
    this.doorLeaf.add(this.annotationsGroup);

    // Current State
    this.panelMeshes = new Map(); // panelId -> Mesh
    this.currentPreset = null;
    this.panelConfigs = new Map(); // panelId -> { laminateId, grainAngle, scale, tintColor, ... }
    this.doorWidth = 900; // mm
    this.doorHeight = 2100; // mm
    this.doorThickness = 38; // mm
    this.laminateThickness = 1.0; // mm
    this.grooveWidth = 6.0; // mm (user requested 6mm)
    this.grooveDepth = 4.0; // mm (user requested 4mm)
    this.grooveColorPreset = GROOVE_COLOR_PRESETS[0];
    this.selectedPanelId = null;
    this.explodedFactor = 0; // 0 to 1
  }

  /**
   * Builds the entire door model from configuration
   */
  buildDoor(config) {
    this.doorWidth = config.width || 900;
    this.doorHeight = config.height || 2100;
    this.doorThickness = config.thickness || 38;
    this.grooveWidth = config.grooveWidth || 6.0;
    this.grooveDepth = config.grooveDepth || 4.0;
    this.currentPreset = config.preset;
    this.grooveColorPreset = config.grooveColorPreset || GROOVE_COLOR_PRESETS[0];
    
    // Clear previous geometries
    this.#clearGroup(this.coreGroup);
    this.#clearGroup(this.panelsGroup);
    this.#clearGroup(this.groovesGroup);
    this.#clearGroup(this.annotationsGroup);
    this.panelMeshes.clear();

    const wM = mmToMeters(this.doorWidth);
    const hM = mmToMeters(this.doorHeight);
    const tM = mmToMeters(this.doorThickness);
    const lamM = mmToMeters(this.laminateThickness);
    const gDepthM = mmToMeters(this.grooveDepth);
    const gWM = mmToMeters(this.grooveWidth);

    // 1. Build Substrate Core Body
    const coreThickness = tM - lamM * 2;
    const coreGeo = new THREE.BoxGeometry(wM, hM, coreThickness);
    const coreMat = this.materialManager.getCoreMaterial();
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;
    coreMesh.position.set(wM / 2, hM / 2, -lamM - coreThickness / 2);
    this.coreGroup.add(coreMesh);

    // 2. Build Back Laminate Skin
    const backMat = this.materialManager.getPanelMaterial(
      config.defaultLaminate,
      { id: 'p_back', width: this.doorWidth, height: this.doorHeight, x: 0, y: 0, grainAngle: 0, scale: 1 }
    );
    const backGeo = new THREE.BoxGeometry(wM, hM, lamM);
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.position.set(wM / 2, hM / 2, -tM + lamM / 2);
    backMesh.receiveShadow = true;
    this.coreGroup.add(backMesh);

    // 3. Calculate Front Panels & Grooves
    let panels = [];
    let grooves = [];
    const customShapes = config.customShapes || (this.currentPreset && this.currentPreset.customShapes);

    if (customShapes && customShapes.length > 0) {
      ({ panels, grooves } = this.#buildCustomDoorPanelsAndGrooves(customShapes));
    } else if (this.currentPreset && this.currentPreset.calculatePanels) {
      ({ panels, grooves } = this.currentPreset.calculatePanels(
        this.doorWidth,
        this.doorHeight,
        this.grooveWidth
      ));
    }

    // 4. Build Front Laminate Panels (Individual 3D pieces with exact real-world dimensions)
    panels.forEach((p) => {
      const panelId = p.id;
      let panelState = this.panelConfigs.get(panelId);
      if (!panelState) {
        panelState = {
          laminateDef: config.defaultLaminate,
          grainAngle: p.grainAngle ?? 0,
          scale: 1.0,
          offsetX: 0,
          offsetY: 0,
          tintColor: null,
          customRoughness: null,
          customMetalness: null
        };
        this.panelConfigs.set(panelId, panelState);
      }

      const pWM = mmToMeters(p.width);
      const pHM = mmToMeters(p.height);
      const pXM = mmToMeters(p.x);
      const pYM = mmToMeters(p.y);

      let panelGeo;
      let meshPosX = pXM + pWM / 2;
      let meshPosY = pYM + pHM / 2;

      if (p.shapeType === 'circle') {
        const rM = mmToMeters(p.radius);
        panelGeo = new THREE.CylinderGeometry(rM, rM, lamM, 48);
        panelGeo.rotateX(Math.PI / 2);
      } else if (p.shapeType === 'oval') {
        const rxM = mmToMeters(p.rx);
        const ryM = mmToMeters(p.ry);
        const ellipseShape = new THREE.Shape();
        ellipseShape.absellipse(0, 0, rxM, ryM, 0, Math.PI * 2, false, 0);
        panelGeo = new THREE.ExtrudeGeometry(ellipseShape, { depth: lamM, bevelEnabled: false });
        panelGeo.translate(0, 0, -lamM / 2);
      } else if (p.shapeType === 'semioval' || p.shapeType === 'semicircle') {
        // Precise chord-sliced ellipse or circle at exact cut location
        const rxM = mmToMeters(p.rx || p.radius);
        const ryM = mmToMeters(p.ry || p.radius);
        const alpha = p.alpha !== undefined ? p.alpha : Math.PI / 2;
        const shape = new THREE.Shape();

        if (p.side === 'left') {
          // Arc from alpha around the left to (2*PI - alpha)
          shape.absellipse(0, 0, rxM, ryM, alpha, Math.PI * 2 - alpha, false, 0);
        } else if (p.side === 'right') {
          // Arc from (2*PI - alpha) around the right (0) to alpha
          shape.absellipse(0, 0, rxM, ryM, Math.PI * 2 - alpha, alpha, false, 0);
        } else if (p.side === 'top') {
          shape.absellipse(0, 0, rxM, ryM, alpha, Math.PI - alpha, false, 0);
        } else {
          shape.absellipse(0, 0, rxM, ryM, Math.PI - alpha, Math.PI * 2 + alpha, false, 0);
        }
        shape.closePath();

        panelGeo = new THREE.ExtrudeGeometry(shape, { depth: lamM, bevelEnabled: false });
        panelGeo.translate(0, 0, -lamM / 2);
        meshPosX = mmToMeters(p.cx);
        meshPosY = mmToMeters(p.cy);
      } else {
        // Standard rectangular panel or sliced rectangular column/cell
        panelGeo = new THREE.BoxGeometry(pWM, pHM, lamM);
      }

      const panelMat = this.materialManager.getPanelMaterial(
        panelState.laminateDef,
        {
          id: p.id,
          width: p.width,
          height: p.height,
          x: p.x,
          y: p.y,
          grainAngle: panelState.grainAngle,
          scale: panelState.scale,
          offsetX: panelState.offsetX,
          offsetY: panelState.offsetY,
          tintColor: panelState.tintColor,
          customRoughness: panelState.customRoughness,
          customMetalness: panelState.customMetalness
        }
      );

      const panelMesh = new THREE.Mesh(panelGeo, panelMat);
      panelMesh.castShadow = true;
      panelMesh.receiveShadow = true;
      
      const zOffset = p.isOverlay ? (-lamM / 2 + 0.0003) : (-lamM / 2);

      // Store reference & metadata for raycasting & selection
      panelMesh.userData = {
        isPanel: true,
        panelId: p.id,
        name: p.name,
        width: p.width,
        height: p.height,
        x: p.x,
        y: p.y,
        shapeType: p.shapeType || 'rect',
        side: p.side,
        alpha: p.alpha,
        cx: p.cx,
        cy: p.cy,
        radius: p.radius,
        rx: p.rx,
        ry: p.ry,
        defaultGrainAngle: p.grainAngle ?? 0,
        basePosition: new THREE.Vector3(meshPosX, meshPosY, zOffset)
      };

      panelMesh.position.copy(panelMesh.userData.basePosition);
      this.panelsGroup.add(panelMesh);
      this.panelMeshes.set(p.id, panelMesh);
    });

    // 5. Build CNC Grooves (Recessed 4mm depth channels with dark black / custom inlay)
    const grooveMat = this.materialManager.getGrooveMaterial(this.grooveColorPreset);
    
    // Background groove base plane recessed 4mm
    const grooveBaseGeo = new THREE.PlaneGeometry(wM, hM);
    const grooveBaseMesh = new THREE.Mesh(grooveBaseGeo, grooveMat);
    grooveBaseMesh.position.set(wM / 2, hM / 2, -lamM - gDepthM);
    grooveBaseMesh.receiveShadow = true;
    this.groovesGroup.add(grooveBaseMesh);

    // Build specific 3D groove channels with priority depth testing
    const grooveChannelDepthM = gDepthM + lamM + 0.0004;
    const grooveZM = 0.0002;

    grooves.forEach((g) => {
      let gMesh = null;
      if (g.type === 'vertical') {
        const gGeo = new THREE.BoxGeometry(gWM, mmToMeters(g.length), grooveChannelDepthM);
        gMesh = new THREE.Mesh(gGeo, grooveMat);
        gMesh.position.set(mmToMeters(g.x), (mmToMeters(g.y1) + mmToMeters(g.y2)) / 2, grooveZM);
      } else if (g.type === 'horizontal') {
        const gGeo = new THREE.BoxGeometry(mmToMeters(g.length), gWM, grooveChannelDepthM);
        gMesh = new THREE.Mesh(gGeo, grooveMat);
        gMesh.position.set((mmToMeters(g.x1) + mmToMeters(g.x2)) / 2, mmToMeters(g.y), grooveZM);
      } else if (g.type === 'line') {
        // Angled or Straight Line segment
        const dx = mmToMeters(g.x2 - g.x1);
        const dy = mmToMeters(g.y2 - g.y1);
        const len = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const gGeo = new THREE.BoxGeometry(len, gWM, grooveChannelDepthM);
        gMesh = new THREE.Mesh(gGeo, grooveMat);
        gMesh.position.set(
          mmToMeters((g.x1 + g.x2) / 2),
          mmToMeters((g.y1 + g.y2) / 2),
          grooveZM
        );
        gMesh.rotation.z = angle;
      } else if (g.type === 'rect') {
        // Frame groove (4 channel rails)
        const frameW = mmToMeters(g.width);
        const frameH = mmToMeters(g.height);
        const cx = mmToMeters(g.x + g.width / 2);
        const cy = mmToMeters(g.y + g.height / 2);

        const frameGroup = new THREE.Group();
        const hRailGeo = new THREE.BoxGeometry(frameW + gWM, gWM, grooveChannelDepthM);
        const topRail = new THREE.Mesh(hRailGeo, grooveMat);
        topRail.position.set(cx, cy + frameH / 2, grooveZM);
        const botRail = new THREE.Mesh(hRailGeo, grooveMat);
        botRail.position.set(cx, cy - frameH / 2, grooveZM);

        const vRailGeo = new THREE.BoxGeometry(gWM, frameH + gWM, grooveChannelDepthM);
        const leftRail = new THREE.Mesh(vRailGeo, grooveMat);
        leftRail.position.set(cx - frameW / 2, cy, grooveZM);
        const rightRail = new THREE.Mesh(vRailGeo, grooveMat);
        rightRail.position.set(cx + frameW / 2, cy, grooveZM);

        frameGroup.add(topRail, botRail, leftRail, rightRail);
        this.groovesGroup.add(frameGroup);
      } else if (g.type === 'circle') {
        // 3D Circular Groove
        const rM = mmToMeters(g.radius);
        const gGeo = new THREE.TorusGeometry(rM, gWM / 2, 16, 64);
        gMesh = new THREE.Mesh(gGeo, grooveMat);
        gMesh.position.set(mmToMeters(g.cx), mmToMeters(g.cy), grooveZM);
      } else if (g.type === 'oval') {
        // 3D Oval Groove Ring
        const rxM = mmToMeters(g.rx);
        const ryM = mmToMeters(g.ry);
        const curve = new THREE.EllipseCurve(0, 0, rxM, ryM, 0, Math.PI * 2, false, 0);
        const points = curve.getPoints(64).map(p => new THREE.Vector3(p.x, p.y, 0));
        const path = new THREE.CatmullRomCurve3(points, true);
        const gGeo = new THREE.TubeGeometry(path, 64, gWM / 2, 8, true);
        gMesh = new THREE.Mesh(gGeo, grooveMat);
        gMesh.position.set(mmToMeters(g.cx), mmToMeters(g.cy), grooveZM);
      } else if (g.type === 'pencil' && g.points && g.points.length > 2) {
        // 3D Freehand Spline Path
        const pts = g.points.map(p => new THREE.Vector3(mmToMeters(p.x), mmToMeters(p.y), grooveZM));
        const path = new THREE.CatmullRomCurve3(pts);
        const gGeo = new THREE.TubeGeometry(path, Math.min(pts.length * 4, 64), gWM / 2, 8, false);
        gMesh = new THREE.Mesh(gGeo, grooveMat);
      }

      if (gMesh) {
        gMesh.receiveShadow = true;
        gMesh.castShadow = true;
        this.groovesGroup.add(gMesh);
      }
    });

    // 6. Build 3D Dimensions Annotations
    this.#buildAnnotations();

    // 7. Update Highlight & Explosion
    this.updateSelectionHighlight();
    this.setExplodedFactor(this.explodedFactor);

    return this.doorLeaf;
  }

  /**
   * Updates an individual panel or all panels with a laminate material definition and options
   */
  updatePanelLaminate(targetPanelId, laminateDef, options = {}) {
    const panelsToUpdate = targetPanelId === 'all' 
      ? Array.from(this.panelMeshes.keys()) 
      : [targetPanelId];

    panelsToUpdate.forEach((pId) => {
      let cfg = this.panelConfigs.get(pId);
      if (!cfg) {
        cfg = {
          laminateDef: laminateDef || this.currentPreset?.defaultLaminate,
          grainAngle: 0,
          scale: 1.0,
          offsetX: 0,
          offsetY: 0,
          tintColor: null,
          customRoughness: null,
          customMetalness: null
        };
        this.panelConfigs.set(pId, cfg);
      }

      if (laminateDef) cfg.laminateDef = laminateDef;
      if (options.grainAngle !== undefined) cfg.grainAngle = options.grainAngle;
      if (options.scale !== undefined) cfg.scale = options.scale;
      if (options.offsetX !== undefined) cfg.offsetX = options.offsetX;
      if (options.offsetY !== undefined) cfg.offsetY = options.offsetY;
      if (options.tintColor !== undefined) cfg.tintColor = options.tintColor;
      if (options.customRoughness !== undefined) cfg.customRoughness = options.customRoughness;
      if (options.customMetalness !== undefined) cfg.customMetalness = options.customMetalness;

      const mesh = this.panelMeshes.get(pId);
      if (mesh && mesh.userData) {
        const u = mesh.userData;
        const newMat = this.materialManager.getPanelMaterial(
          cfg.laminateDef,
          {
            id: pId,
            width: u.width,
            height: u.height,
            x: u.x,
            y: u.y,
            grainAngle: cfg.grainAngle,
            scale: cfg.scale,
            offsetX: cfg.offsetX,
            offsetY: cfg.offsetY,
            tintColor: cfg.tintColor,
            customRoughness: cfg.customRoughness,
            customMetalness: cfg.customMetalness
          }
        );
        const oldMat = mesh.material;
        mesh.material = newMat;
        this.#disposeMaterial(oldMat);
      }
    });

    this.updateSelectionHighlight();
  }

  /**
   * Sets selected panel and draws an outline ring
   */
  selectPanel(panelId) {
    this.selectedPanelId = panelId;
    this.updateSelectionHighlight();
  }

  updateSelectionHighlight() {
    this.panelMeshes.forEach((mesh, pId) => {
      const isSelected = pId === this.selectedPanelId;
      if (mesh.material && mesh.material.emissive) {
        if (isSelected) {
          mesh.material.emissive = new THREE.Color(0x00d2ff);
          mesh.material.emissiveIntensity = 0.25;
        } else {
          mesh.material.emissive = new THREE.Color(0x000000);
          mesh.material.emissiveIntensity = 0.0;
        }
      }
    });
  }

  /**
   * Exploded view layer translation
   */
  setExplodedFactor(factor) {
    this.explodedFactor = factor;
    const maxExplodeZ = 0.08; // 80mm expansion
    const zPush = factor * maxExplodeZ;

    this.panelsGroup.position.z = zPush;
    this.groovesGroup.position.z = zPush * 0.5;
    this.coreGroup.position.z = -zPush * 0.25;
  }

  #buildAnnotations() {
    const wM = mmToMeters(this.doorWidth);
    const hM = mmToMeters(this.doorHeight);
    const textMat = new THREE.LineBasicMaterial({ color: 0x00d2ff });

    // Width leader line
    const wPoints = [
      new THREE.Vector3(0, -0.05, 0.01),
      new THREE.Vector3(wM, -0.05, 0.01)
    ];
    const wGeo = new THREE.BufferGeometry().setFromPoints(wPoints);
    const wLine = new THREE.Line(wGeo, textMat);
    this.annotationsGroup.add(wLine);

    const wLabel = this.#createTextSprite(`${this.doorWidth} mm`);
    wLabel.position.set(wM / 2, -0.08, 0.01);
    this.annotationsGroup.add(wLabel);

    // Height leader line
    const hPoints = [
      new THREE.Vector3(-0.05, 0, 0.01),
      new THREE.Vector3(-0.05, hM, 0.01)
    ];
    const hGeo = new THREE.BufferGeometry().setFromPoints(hPoints);
    const hLine = new THREE.Line(hGeo, textMat);
    this.annotationsGroup.add(hLine);

    const hLabel = this.#createTextSprite(`${this.doorHeight} mm`);
    hLabel.position.set(-0.10, hM / 2, 0.01);
    this.annotationsGroup.add(hLabel);
  }

  #createTextSprite(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.roundRect(4, 4, 248, 56, 12);
    ctx.fill();
    ctx.strokeStyle = '#00d2ff';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillStyle = '#00d2ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 32);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(0.35, 0.087, 1.0);
    sprite.renderOrder = 1000;
    return sprite;
  }

  toggleAnnotations(visible) {
    this.annotationsGroup.visible = visible;
  }

  #disposeMaterial(mat) {
    if (!mat) return;
    const disposeSingle = (m) => {
      if (!m) return;
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach((texKey) => {
        if (m[texKey] && typeof m[texKey].dispose === 'function') {
          m[texKey].dispose();
        }
      });
      if (typeof m.dispose === 'function') m.dispose();
    };
    if (Array.isArray(mat)) mat.forEach(disposeSingle);
    else disposeSingle(mat);
  }

  #clearGroup(group) {
    while (group.children.length > 0) {
      const obj = group.children[0];
      obj.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) this.#disposeMaterial(child.material);
      });
      group.remove(obj);
    }
  }

  /**
   * Translates user-drawn CAD shapes into 3D panels and grooves
   * Slices door fields, boxes, circles, and ovals along exact line coordinates
   */
  #buildCustomDoorPanelsAndGrooves(customShapes) {
    const panels = [];
    const grooves = [];
    const gw = this.grooveWidth;
    const w = this.doorWidth;
    const h = this.doorHeight;

    const lines = customShapes.filter((s) => s.type === 'line');
    const rects = customShapes.filter((s) => s.type === 'rect');
    const circles = customShapes.filter((s) => s.type === 'circle');
    const ovals = customShapes.filter((s) => s.type === 'oval');
    const pencils = customShapes.filter((s) => s.type === 'pencil');

    // 1. Build 3D Groove Channel specs (Normalized with inverted Y for 3D coordinate space)
    lines.forEach((l, i) => {
      grooves.push({
        id: l.id || `g_line_${i}`,
        type: 'line',
        x1: l.x1,
        y1: h - l.y1,
        x2: l.x2,
        y2: h - l.y2,
        grooveWidth: l.grooveWidth || gw
      });
    });

    rects.forEach((r, i) => {
      grooves.push({
        id: r.id || `g_rect_${i}`,
        type: 'rect',
        x: r.x,
        y: h - (r.y + r.h),
        width: r.w,
        height: r.h,
        grooveWidth: r.grooveWidth || gw
      });
    });

    circles.forEach((c, i) => {
      grooves.push({
        id: c.id || `g_circle_${i}`,
        type: 'circle',
        cx: c.cx,
        cy: h - c.cy,
        radius: c.r,
        grooveWidth: c.grooveWidth || gw
      });
    });

    ovals.forEach((o, i) => {
      grooves.push({
        id: o.id || `g_oval_${i}`,
        type: 'oval',
        cx: o.cx,
        cy: h - o.cy,
        rx: o.rx,
        ry: o.ry,
        grooveWidth: o.grooveWidth || gw
      });
    });

    pencils.forEach((p, i) => {
      grooves.push({
        id: p.id || `g_pencil_${i}`,
        type: 'pencil',
        points: (p.points || []).map(pt => ({ x: pt.x, y: h - pt.y })),
        grooveWidth: p.grooveWidth || gw
      });
    });

    // 2. Identify vertical/diagonal dividing lines and horizontal dividing lines
    const vertLines = lines
      .filter((l) => Math.abs(l.y2 - l.y1) > h * 0.35)
      .sort((a, b) => ((a.x1 + a.x2) / 2) - ((b.x1 + b.x2) / 2));

    const horizLines = lines
      .filter((l) => Math.abs(l.y1 - l.y2) < 40 && !vertLines.includes(l))
      .sort((a, b) => a.y1 - b.y1);

    // Helper to find intersection X of a line at any given Y (in SVG coordinates)
    const getLineXAtY = (line, yVal) => {
      if (Math.abs(line.y2 - line.y1) < 1) return (line.x1 + line.x2) / 2;
      const t = (yVal - line.y1) / (line.y2 - line.y1);
      return Math.round(line.x1 + t * (line.x2 - line.x1));
    };

    // Helper to find intersection Y of a line at any given X (in SVG coordinates)
    const getLineYAtX = (line, xVal) => {
      if (Math.abs(line.x2 - line.x1) < 1) return (line.y1 + line.y2) / 2;
      const t = (xVal - line.x1) / (line.x2 - line.x1);
      return Math.round(line.y1 + t * (line.y2 - line.y1));
    };

    // 3. Partition Base Door Field into columns and slats
    if (vertLines.length === 1 && horizLines.length > 0) {
      // Split Layout: 1 Left Vertical Strip + Stacked Right Horizontal Slats
      const splitLine = vertLines[0];
      const avgSplitX = Math.round((splitLine.x1 + splitLine.x2) / 2);
      const leftW = Math.max(20, avgSplitX - gw / 2);
      const rightW = Math.max(20, w - avgSplitX - gw / 2);
      const rightX = avgSplitX + gw / 2;

      panels.push({
        id: 'p_left_vert',
        name: 'Left Vertical Strip',
        x: 0,
        y: 0,
        width: leftW,
        height: h,
        grainAngle: 0
      });

      let prevSvgY = 0;
      horizLines.forEach((hl, i) => {
        const slatSvgY = prevSvgY;
        const slatH = hl.y1 - gw / 2 - prevSvgY;
        if (slatH > 10) {
          panels.push({
            id: `p_right_slat_${i + 1}`,
            name: `Right Horizontal Slat ${i + 1}`,
            x: rightX,
            y: h - (slatSvgY + slatH),
            width: rightW,
            height: slatH,
            grainAngle: 90
          });
        }
        prevSvgY = hl.y1 + gw / 2;
      });

      const topSlatH = h - prevSvgY;
      if (topSlatH > 10) {
        panels.push({
          id: `p_right_slat_${horizLines.length + 1}`,
          name: `Right Horizontal Slat ${horizLines.length + 1}`,
          x: rightX,
          y: 0,
          width: rightW,
          height: topSlatH,
          grainAngle: 90
        });
      }
    } else if (vertLines.length > 0 && horizLines.length === 0) {
      // Multi-Column Split: 1 line -> 2 columns, 2 lines -> 3 columns, etc.
      let prevX = 0;
      vertLines.forEach((vl, i) => {
        const midX = Math.round((vl.x1 + vl.x2) / 2);
        const colW = midX - gw / 2 - prevX;
        if (colW > 10) {
          panels.push({
            id: `p_col_${i + 1}`,
            name: vertLines.length === 1 ? (i === 0 ? 'Left Door Field' : 'Right Door Field') : `Vertical Column ${i + 1}`,
            x: prevX,
            y: 0,
            width: colW,
            height: h,
            grainAngle: 0
          });
        }
        prevX = midX + gw / 2;
      });

      if (w - prevX > 10) {
        panels.push({
          id: `p_col_${vertLines.length + 1}`,
          name: vertLines.length === 1 ? 'Right Door Field' : `Vertical Column ${vertLines.length + 1}`,
          x: prevX,
          y: 0,
          width: w - prevX,
          height: h,
          grainAngle: 0
        });
      }
    } else if (horizLines.length > 0 && vertLines.length === 0) {
      // Multi-Slat Horizontal Split
      let prevSvgY = 0;
      horizLines.forEach((hl, i) => {
        const slatH = hl.y1 - gw / 2 - prevSvgY;
        if (slatH > 10) {
          panels.push({
            id: `p_slat_${i + 1}`,
            name: `Horizontal Slat ${i + 1}`,
            x: 0,
            y: h - (prevSvgY + slatH),
            width: w,
            height: slatH,
            grainAngle: 90
          });
        }
        prevSvgY = hl.y1 + gw / 2;
      });
      if (h - prevSvgY > 10) {
        panels.push({
          id: `p_slat_${horizLines.length + 1}`,
          name: `Horizontal Slat ${horizLines.length + 1}`,
          x: 0,
          y: 0,
          width: w,
          height: h - prevSvgY,
          grainAngle: 90
        });
      }
    } else {
      // Main Base Door Field
      panels.push({
        id: 'p_base_panel',
        name: 'Door Main Field (Base)',
        x: 0,
        y: 0,
        width: w,
        height: h,
        grainAngle: 0
      });
    }

    // 4. Inlaid Shapes Slicing (Rectangles, Circles, Ovals)
    // Slices shapes along exact line intersection coordinates
    rects.forEach((r, i) => {
      const midY = r.y + r.h / 2;
      const cuttingLine = vertLines.find((vl) => {
        const lineX = getLineXAtY(vl, midY);
        return lineX > r.x + 8 && lineX < r.x + r.w - 8;
      });

      if (cuttingLine) {
        const splitX = getLineXAtY(cuttingLine, midY);
        const leftW = Math.max(5, splitX - r.x - gw / 2);
        const rightW = Math.max(5, r.x + r.w - splitX - gw / 2);
        const rightX = splitX + gw / 2;

        panels.push({
          id: `p_inlay_rect_${i + 1}_left`,
          name: `Box Inlay ${i + 1} (Left Half)`,
          x: r.x + gw / 2,
          y: h - (r.y + r.h) + gw / 2,
          width: leftW,
          height: Math.max(10, r.h - gw),
          isOverlay: true,
          grainAngle: 90
        });

        panels.push({
          id: `p_inlay_rect_${i + 1}_right`,
          name: `Box Inlay ${i + 1} (Right Half)`,
          x: rightX,
          y: h - (r.y + r.h) + gw / 2,
          width: rightW,
          height: Math.max(10, r.h - gw),
          isOverlay: true,
          grainAngle: 90
        });
      } else {
        panels.push({
          id: `p_inlay_rect_${i + 1}`,
          name: `Box Inlay ${i + 1}`,
          x: r.x + gw / 2,
          y: h - (r.y + r.h) + gw / 2,
          width: Math.max(10, r.w - gw),
          height: Math.max(10, r.h - gw),
          isOverlay: true,
          grainAngle: 90
        });
      }
    });

    circles.forEach((c, i) => {
      const rInner = Math.max(5, c.r - gw / 2);
      const cuttingLine = vertLines.find((vl) => {
        const lineX = getLineXAtY(vl, c.cy);
        return Math.abs(lineX - c.cx) < c.r * 0.95;
      });

      if (cuttingLine) {
        const splitX = getLineXAtY(cuttingLine, c.cy);
        const xLocal = splitX - c.cx;
        const ratio = Math.max(-0.98, Math.min(0.98, xLocal / rInner));
        const alpha = Math.acos(ratio);

        panels.push({
          id: `p_inlay_circle_${i + 1}_left`,
          name: `Circle Inlay ${i + 1} (Left Half)`,
          shapeType: 'semicircle',
          side: 'left',
          alpha,
          radius: rInner,
          cx: c.cx,
          cy: h - c.cy,
          x: c.cx - rInner,
          y: (h - c.cy) - rInner,
          width: Math.max(5, (c.cx + rInner * Math.cos(alpha)) - (c.cx - rInner)),
          height: rInner * 2,
          isOverlay: true,
          grainAngle: 0
        });

        panels.push({
          id: `p_inlay_circle_${i + 1}_right`,
          name: `Circle Inlay ${i + 1} (Right Half)`,
          shapeType: 'semicircle',
          side: 'right',
          alpha,
          radius: rInner,
          cx: c.cx,
          cy: h - c.cy,
          x: c.cx + rInner * Math.cos(alpha),
          y: (h - c.cy) - rInner,
          width: Math.max(5, (c.cx + rInner) - (c.cx + rInner * Math.cos(alpha))),
          height: rInner * 2,
          isOverlay: true,
          grainAngle: 0
        });
      } else {
        panels.push({
          id: `p_inlay_circle_${i + 1}`,
          name: `Circle Inlay ${i + 1}`,
          shapeType: 'circle',
          radius: rInner,
          cx: c.cx,
          cy: h - c.cy,
          x: c.cx - rInner,
          y: (h - c.cy) - rInner,
          width: rInner * 2,
          height: rInner * 2,
          isOverlay: true,
          grainAngle: 0
        });
      }
    });

    ovals.forEach((o, i) => {
      const rxInner = Math.max(5, o.rx - gw / 2);
      const ryInner = Math.max(5, o.ry - gw / 2);
      const cuttingLine = vertLines.find((vl) => {
        const lineX = getLineXAtY(vl, o.cy);
        return Math.abs(lineX - o.cx) < o.rx * 0.95;
      });

      if (cuttingLine) {
        const splitX = getLineXAtY(cuttingLine, o.cy);
        const xLocal = splitX - o.cx;
        const ratio = Math.max(-0.98, Math.min(0.98, xLocal / rxInner));
        const alpha = Math.acos(ratio);

        panels.push({
          id: `p_inlay_oval_${i + 1}_left`,
          name: `Oval Inlay ${i + 1} (Left Half)`,
          shapeType: 'semioval',
          side: 'left',
          alpha,
          rx: rxInner,
          ry: ryInner,
          cx: o.cx,
          cy: h - o.cy,
          x: o.cx - rxInner,
          y: (h - o.cy) - ryInner,
          width: Math.max(5, (o.cx + rxInner * Math.cos(alpha)) - (o.cx - rxInner)),
          height: ryInner * 2,
          isOverlay: true,
          grainAngle: 0
        });

        panels.push({
          id: `p_inlay_oval_${i + 1}_right`,
          name: `Oval Inlay ${i + 1} (Right Half)`,
          shapeType: 'semioval',
          side: 'right',
          alpha,
          rx: rxInner,
          ry: ryInner,
          cx: o.cx,
          cy: h - o.cy,
          x: o.cx + rxInner * Math.cos(alpha),
          y: (h - o.cy) - ryInner,
          width: Math.max(5, (o.cx + rxInner) - (o.cx + rxInner * Math.cos(alpha))),
          height: ryInner * 2,
          isOverlay: true,
          grainAngle: 0
        });
      } else {
        panels.push({
          id: `p_inlay_oval_${i + 1}`,
          name: `Oval Inlay ${i + 1}`,
          shapeType: 'oval',
          rx: rxInner,
          ry: ryInner,
          cx: o.cx,
          cy: h - o.cy,
          x: o.cx - rxInner,
          y: (h - o.cy) - ryInner,
          width: rxInner * 2,
          height: ryInner * 2,
          isOverlay: true,
          grainAngle: 0
        });
      }
    });

    return { panels, grooves };
  }
}
