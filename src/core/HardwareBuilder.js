import * as THREE from 'three';
import { mmToMeters } from '../utils/helpers.js';

export class HardwareBuilder {
  constructor() {
    this.hardwareGroup = new THREE.Group();
    this.hardwareGroup.name = 'HardwareGroup';

    this.frameGroup = new THREE.Group();
    this.frameGroup.name = 'FrameGroup';
  }

  /**
   * Builds door handle hardware and attaches to door leaf
   */
  buildHardware(doorLeaf, config) {
    // Clear previous hardware
    while (this.hardwareGroup.children.length > 0) {
      const obj = this.hardwareGroup.children[0];
      obj.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material.dispose();
        }
      });
      this.hardwareGroup.remove(obj);
    }

    doorLeaf.remove(this.hardwareGroup);

    if (!config.hardwareType || config.hardwareType.id === 'none') return this.hardwareGroup;

    const finish = config.hardwareFinish;
    const handleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(finish.color),
      roughness: finish.roughness,
      metalness: finish.metalness
    });

    const wM = mmToMeters(config.width ?? config.doorWidth ?? 900);
    const hM = mmToMeters(config.height ?? config.doorHeight ?? 2100);
    const tM = mmToMeters(config.thickness ?? config.doorThickness ?? 38);
    const handleHM = mmToMeters(config.hardwareType.defaultHeight || 1000);
    const handleMarginX = mmToMeters(65); // 65mm from right edge
    const handleX = wM - handleMarginX;

    switch (config.hardwareType.type) {
      case 'lever': {
        // Modern Square Rosette Lever
        // 1. Escutcheon Plate (55x55x8mm)
        const plateGeo = new THREE.BoxGeometry(0.055, 0.055, 0.008);
        const plateMesh = new THREE.Mesh(plateGeo, handleMat);
        plateMesh.position.set(handleX, handleHM, 0.004);
        this.hardwareGroup.add(plateMesh);

        // Keyhole escutcheon below
        const keyPlateGeo = new THREE.BoxGeometry(0.055, 0.055, 0.008);
        const keyPlateMesh = new THREE.Mesh(keyPlateGeo, handleMat);
        keyPlateMesh.position.set(handleX, handleHM - 0.075, 0.004);
        this.hardwareGroup.add(keyPlateMesh);

        // Stem
        const stemGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.035, 16);
        const stemMesh = new THREE.Mesh(stemGeo, handleMat);
        stemMesh.rotation.x = Math.PI / 2;
        stemMesh.position.set(handleX, handleHM, 0.025);
        this.hardwareGroup.add(stemMesh);

        // Lever Bar (135mm length)
        const leverGeo = new THREE.BoxGeometry(0.135, 0.02, 0.012);
        const leverMesh = new THREE.Mesh(leverGeo, handleMat);
        leverMesh.position.set(handleX - 0.05, handleHM, 0.045);
        this.hardwareGroup.add(leverMesh);
        break;
      }

      case 'pull-bar': {
        // Luxury 600mm Vertical Pull Bar
        const barHeight = 0.60;
        const barProfile = 0.025;
        const standoffLen = 0.045;

        // Vertical Bar
        const barGeo = new THREE.BoxGeometry(barProfile, barHeight, barProfile);
        const barMesh = new THREE.Mesh(barGeo, handleMat);
        barMesh.position.set(handleX, handleHM, standoffLen + barProfile / 2);
        this.hardwareGroup.add(barMesh);

        // Top Standoff
        const sTopGeo = new THREE.CylinderGeometry(0.012, 0.012, standoffLen, 16);
        const sTopMesh = new THREE.Mesh(sTopGeo, handleMat);
        sTopMesh.rotation.x = Math.PI / 2;
        sTopMesh.position.set(handleX, handleHM + barHeight / 2 - 0.05, standoffLen / 2);
        this.hardwareGroup.add(sTopMesh);

        // Bottom Standoff
        const sBotMesh = sTopMesh.clone();
        sBotMesh.position.set(handleX, handleHM - barHeight / 2 + 0.05, standoffLen / 2);
        this.hardwareGroup.add(sBotMesh);
        break;
      }

      case 'digital': {
        // Smart Digital Lock with Keypad
        const lockW = 0.075;
        const lockH = 0.36;
        const lockD = 0.028;

        const bodyGeo = new THREE.BoxGeometry(lockW, lockH, lockD);
        const bodyMesh = new THREE.Mesh(bodyGeo, handleMat);
        bodyMesh.position.set(handleX, handleHM, lockD / 2);
        this.hardwareGroup.add(bodyMesh);

        // Glass Touchpad Screen
        const screenMat = new THREE.MeshPhysicalMaterial({
          color: 0x050507,
          roughness: 0.1,
          metalness: 0.1,
          clearcoat: 1.0
        });
        const screenGeo = new THREE.PlaneGeometry(lockW * 0.85, lockH * 0.45);
        const screenMesh = new THREE.Mesh(screenGeo, screenMat);
        screenMesh.position.set(handleX, handleHM + lockH * 0.22, lockD + 0.001);
        this.hardwareGroup.add(screenMesh);

        // Integrated Lever
        const dLeverGeo = new THREE.BoxGeometry(0.12, 0.024, 0.015);
        const dLeverMesh = new THREE.Mesh(dLeverGeo, handleMat);
        dLeverMesh.position.set(handleX - 0.045, handleHM - lockH * 0.12, lockD + 0.02);
        this.hardwareGroup.add(dLeverMesh);
        break;
      }

      case 'round-lever': {
        // Round Escutcheon Lever
        const rGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.008, 32);
        const rMesh = new THREE.Mesh(rGeo, handleMat);
        rMesh.rotation.x = Math.PI / 2;
        rMesh.position.set(handleX, handleHM, 0.004);
        this.hardwareGroup.add(rMesh);

        // Stem & Lever
        const rStemGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.035, 16);
        const rStemMesh = new THREE.Mesh(rStemGeo, handleMat);
        rStemMesh.rotation.x = Math.PI / 2;
        rStemMesh.position.set(handleX, handleHM, 0.025);
        this.hardwareGroup.add(rStemMesh);

        const rLeverGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.13, 16);
        const rLeverMesh = new THREE.Mesh(rLeverGeo, handleMat);
        rLeverMesh.rotation.z = Math.PI / 2;
        rLeverMesh.position.set(handleX - 0.055, handleHM, 0.042);
        this.hardwareGroup.add(rLeverMesh);
        break;
      }
    }

    // Hinges on left edge
    const hingeMat = new THREE.MeshStandardMaterial({ color: 0x222225, roughness: 0.4, metalness: 0.8 });
    const hingePositions = [0.25, 0.85, 1.85]; // meters
    hingePositions.forEach((hy) => {
      if (hy < hM) {
        const hingeKnuckle = new THREE.CylinderGeometry(0.008, 0.008, 0.09, 16);
        const hingeMesh = new THREE.Mesh(hingeKnuckle, hingeMat);
        hingeMesh.position.set(-0.004, hy, -tM / 2);
        this.hardwareGroup.add(hingeMesh);
      }
    });

    // Shadow flags
    this.hardwareGroup.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    doorLeaf.add(this.hardwareGroup);
    return this.hardwareGroup;
  }

  /**
   * Builds door frame and wall surrounding
   */
  buildFrame(parentScene, doorWidthMm, doorHeightMm, doorThicknessMm, visible = true) {
    while (this.frameGroup.children.length > 0) {
      const obj = this.frameGroup.children[0];
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
      this.frameGroup.remove(obj);
    }
    parentScene.remove(this.frameGroup);

    if (!visible) return this.frameGroup;

    const wM = mmToMeters(doorWidthMm);
    const hM = mmToMeters(doorHeightMm);
    const tM = mmToMeters(doorThicknessMm);
    const fW = 0.07; // 70mm frame architrave width
    const fD = 0.12; // 120mm wall jamb depth

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1f2127,
      roughness: 0.7,
      metalness: 0.1
    });

    // Left Jamb
    const leftJambGeo = new THREE.BoxGeometry(fW, hM + fW, fD);
    const leftJamb = new THREE.Mesh(leftJambGeo, frameMat);
    leftJamb.position.set(-fW / 2 - 0.003, (hM + fW) / 2, -fD / 2 + 0.02);
    this.frameGroup.add(leftJamb);

    // Right Jamb
    const rightJambGeo = new THREE.BoxGeometry(fW, hM + fW, fD);
    const rightJamb = new THREE.Mesh(rightJambGeo, frameMat);
    rightJamb.position.set(wM + fW / 2 + 0.003, (hM + fW) / 2, -fD / 2 + 0.02);
    this.frameGroup.add(rightJamb);

    // Top Header
    const topGeo = new THREE.BoxGeometry(wM + 2 * fW + 0.01, fW, fD);
    const topJamb = new THREE.Mesh(topGeo, frameMat);
    topJamb.position.set(wM / 2, hM + fW / 2 + 0.003, -fD / 2 + 0.02);
    this.frameGroup.add(topJamb);

    // Surrounding Architectural Wall
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x0e1117,
      roughness: 0.9,
      metalness: 0.02
    });
    const wallGeo = new THREE.BoxGeometry(4.0, 3.2, 0.05);
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(wM / 2, 1.6, -fD - 0.01);
    wallMesh.receiveShadow = true;
    this.frameGroup.add(wallMesh);

    this.frameGroup.traverse((c) => {
      if (c.isMesh) {
        c.receiveShadow = true;
        c.castShadow = true;
      }
    });

    parentScene.add(this.frameGroup);
    return this.frameGroup;
  }
}
