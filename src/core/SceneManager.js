import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class SceneManager {
  constructor(canvasContainer) {
    this.container = canvasContainer;
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;

    // 1. Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f1117);

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(40, this.width / this.height, 0.1, 50);
    this.camera.position.set(0.45, 1.15, 3.2);

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // 4. Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.target.set(0.45, 1.05, 0);
    this.controls.minDistance = 0.8;
    this.controls.maxDistance = 6.0;
    this.controls.maxPolarAngle = Math.PI / 2 + 0.05; // Don't go below floor

    // 5. Lighting Setup
    this.#setupStudioLighting();

    // 6. Studio Floor & Shadow Receiver
    this.#setupFloor();

    // 7. Raycasting for Panel Selection
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.#setupRaycasting();

    // 8. Animation States
    this.isDoorOpen = false;
    this.doorLeafTargetAngle = 0; // Radians
    this.doorLeafCurrentAngle = 0;
    this.doorLeafRef = null;

    // Callbacks
    this.onPanelSelected = null;

    // Event Listeners
    window.addEventListener('resize', this.#onWindowResize.bind(this));

    // Start render loop
    this.#animate();
  }

  #setupStudioLighting() {
    this.lightsGroup = new THREE.Group();
    this.lightsGroup.name = 'StudioLights';

    // Ambient light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    this.lightsGroup.add(this.ambientLight);

    // Main Key Light (Warm soft directional light casting deep shadows)
    this.keyLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
    this.keyLight.position.set(2.5, 3.5, 2.8);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 10;
    this.keyLight.shadow.camera.left = -2.0;
    this.keyLight.shadow.camera.right = 2.0;
    this.keyLight.shadow.camera.top = 2.8;
    this.keyLight.shadow.camera.bottom = -0.5;
    this.keyLight.shadow.bias = -0.0001;
    this.keyLight.shadow.radius = 2.5;
    this.lightsGroup.add(this.keyLight);

    // Secondary Fill Light (Cool soft diffuse from left)
    this.fillLight = new THREE.DirectionalLight(0xdbeafe, 0.8);
    this.fillLight.position.set(-2.5, 2.0, 2.0);
    this.lightsGroup.add(this.fillLight);

    // Rim / Grazing Light (Enhances groove cuts and edge bevel highlights)
    this.rimLight = new THREE.DirectionalLight(0xffffff, 1.1);
    this.rimLight.position.set(0.5, 2.8, -2.2);
    this.lightsGroup.add(this.rimLight);

    // Subtle Under-Glow / Bounce
    this.bounceLight = new THREE.DirectionalLight(0xedd8be, 0.35);
    this.bounceLight.position.set(0, -1.0, 1.5);
    this.lightsGroup.add(this.bounceLight);

    this.scene.add(this.lightsGroup);
  }

  #setupFloor() {
    // Luxury dark showroom floor with contact shadow
    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111318,
      roughness: 0.35,
      metalness: 0.15
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = -0.001;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Studio Circular Spotlight ground ring
    const ringGeo = new THREE.RingGeometry(0.8, 0.81, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00d2ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(0.45, 0.001, 0);
    this.scene.add(ringMesh);
  }

  #setupRaycasting() {
    let isDragging = false;
    let downX = 0;
    let downY = 0;

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      isDragging = false;
      downX = e.clientX;
      downY = e.clientY;
    });

    this.renderer.domElement.addEventListener('pointermove', (e) => {
      if (Math.abs(e.clientX - downX) > 4 || Math.abs(e.clientY - downY) > 4) {
        isDragging = true;
      }
    });

    this.renderer.domElement.addEventListener('pointerup', (e) => {
      if (isDragging) return; // Ignore drag rotation
      
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.mouse, this.camera);
      const intersects = this.raycaster.intersectObjects(this.scene.children, true);

      // Find the first intersected mesh that is a door panel
      for (const hit of intersects) {
        let curr = hit.object;
        if (curr.userData && curr.userData.isPanel) {
          if (this.onPanelSelected) {
            this.onPanelSelected(curr.userData.panelId, curr.userData);
          }
          break;
        }
      }
    });
  }

  /**
   * Sets Studio Environment ambience
   */
  setEnvironment(envId) {
    switch (envId) {
      case 'dark-luxury':
        this.scene.background = new THREE.Color(0x0f1117);
        this.floorMesh.material.color.setHex(0x111318);
        this.renderer.toneMappingExposure = 1.15;
        this.keyLight.color.setHex(0xfff7ed);
        this.keyLight.intensity = 1.8;
        break;
      case 'warm-interior':
        this.scene.background = new THREE.Color(0x1a1512);
        this.floorMesh.material.color.setHex(0x231d19);
        this.renderer.toneMappingExposure = 1.25;
        this.keyLight.color.setHex(0xffecd1);
        this.keyLight.intensity = 2.0;
        break;
      case 'bright-showroom':
        this.scene.background = new THREE.Color(0xdce2ec);
        this.floorMesh.material.color.setHex(0xe8edf5);
        this.renderer.toneMappingExposure = 1.05;
        this.keyLight.color.setHex(0xffffff);
        this.keyLight.intensity = 1.5;
        this.ambientLight.intensity = 0.9;
        break;
      case 'charcoal-minimal':
      default:
        this.scene.background = new THREE.Color(0x0a0c10);
        this.floorMesh.material.color.setHex(0x0e1015);
        this.renderer.toneMappingExposure = 1.1;
        this.keyLight.color.setHex(0xffffff);
        this.keyLight.intensity = 1.6;
        break;
    }
  }

  /**
   * Toggles Door Open / Close swing
   */
  toggleDoorOpen() {
    this.isDoorOpen = !this.isDoorOpen;
    this.doorLeafTargetAngle = this.isDoorOpen ? -Math.PI * 0.45 : 0; // Swing open 81 degrees
    return this.isDoorOpen;
  }

  /**
   * Smoothly changes camera view angle
   */
  setCameraView(viewName) {
    const doorCenterX = 0.45;
    const doorCenterY = 1.05;

    switch (viewName) {
      case 'front':
        this.#smoothAnimateCamera(
          new THREE.Vector3(doorCenterX, doorCenterY, 3.0),
          new THREE.Vector3(doorCenterX, doorCenterY, 0)
        );
        break;
      case 'isometric':
        this.#smoothAnimateCamera(
          new THREE.Vector3(1.8, 1.8, 2.2),
          new THREE.Vector3(doorCenterX, doorCenterY, 0)
        );
        break;
      case 'groove-closeup':
        this.#smoothAnimateCamera(
          new THREE.Vector3(0.28, 1.4, 0.7),
          new THREE.Vector3(0.22, 1.4, 0)
        );
        break;
      case 'handle-closeup':
        this.#smoothAnimateCamera(
          new THREE.Vector3(0.85, 1.0, 0.7),
          new THREE.Vector3(0.83, 1.0, 0)
        );
        break;
      case 'reset':
      default:
        this.#smoothAnimateCamera(
          new THREE.Vector3(0.45, 1.15, 3.2),
          new THREE.Vector3(doorCenterX, doorCenterY, 0)
        );
        break;
    }
  }

  #smoothAnimateCamera(targetPos, targetLookAt) {
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const startTime = performance.now();
    const duration = 650; // ms

    const animateStep = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1.0, elapsed / duration);
      // Smooth cubic ease-out
      const ease = 1 - Math.pow(1 - t, 3);

      this.camera.position.lerpVectors(startPos, targetPos, ease);
      this.controls.target.lerpVectors(startTarget, targetLookAt, ease);
      this.controls.update();

      if (t < 1.0) {
        requestAnimationFrame(animateStep);
      }
    };

    requestAnimationFrame(animateStep);
  }

  #onWindowResize() {
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
  }

  #animate() {
    requestAnimationFrame(this.#animate.bind(this));

    // Smooth door swing rotation interpolation
    if (this.doorLeafRef) {
      this.doorLeafCurrentAngle += (this.doorLeafTargetAngle - this.doorLeafCurrentAngle) * 0.08;
      this.doorLeafRef.rotation.y = this.doorLeafCurrentAngle;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Captures high resolution 4K snapshot
   */
  captureSnapshot(width = 3840, height = 2160) {
    const originalAspect = this.camera.aspect;
    const originalWidth = this.renderer.domElement.width;
    const originalHeight = this.renderer.domElement.height;

    // Temporarily resize renderer
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderer.render(this.scene, this.camera);

    const dataUrl = this.renderer.domElement.toDataURL('image/png', 1.0);

    // Restore original size
    this.camera.aspect = originalAspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.renderer.render(this.scene, this.camera);

    return dataUrl;
  }
}
