import * as THREE from 'three';

/**
 * Unified WebXR interaction pipeline following the XR Blocks architectural pattern:
 * routes controller rays, hand-tracking pinch gestures, and gaze reticle fallback
 * through one consistent ray/grab/two-hand-scale interface for the 3D plot volume.
 */
export interface XRRayState {
  origin: THREE.Vector3;
  direction: THREE.Vector3;
  source: 'controller' | 'hand' | 'gaze';
  pinching: boolean;
  index: number;
}

export interface XRPipelineCallbacks {
  onSelectRay: (ray: XRRayState) => void;
  onHoverRay: (ray: XRRayState | null) => void;
  onSessionStateChange: (active: boolean, mode: 'immersive-vr' | 'immersive-ar' | null) => void;
}

interface InputSlot {
  controller: THREE.XRTargetRaySpace;
  grip: THREE.XRGripSpace;
  hand: THREE.XRHandSpace;
  rayLine: THREE.Line;
  selecting: boolean;
  pinching: boolean;
  lastPinchDist: number;
  handPos: THREE.Vector3;
  prevGrabPos: THREE.Vector3;
  prevGrabQuat: THREE.Quaternion;
  isGrabbing: boolean;
}

export class UnifiedXRPipeline {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly plotRoot: THREE.Group;
  private readonly callbacks: XRPipelineCallbacks;

  private readonly slots: InputSlot[] = [];
  private readonly rayGroup = new THREE.Group();
  private readonly gazeReticle: THREE.Mesh;
  private session: XRSession | null = null;
  private activeMode: 'immersive-vr' | 'immersive-ar' | null = null;

  // Two-hand pinch scaling state
  private twoHandActive = false;
  private twoHandInitialDist = 1;
  private twoHandInitialScale = 1;

  // Reusable math scratch (zero per-frame allocations)
  private readonly _mat4 = new THREE.Matrix4();
  private readonly _vecA = new THREE.Vector3();
  private readonly _vecB = new THREE.Vector3();
  private readonly _vecC = new THREE.Vector3();
  private readonly _quatDelta = new THREE.Quaternion();
  private readonly _quatInv = new THREE.Quaternion();

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    plotRoot: THREE.Group,
    callbacks: XRPipelineCallbacks
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.plotRoot = plotRoot;
    this.callbacks = callbacks;

    this.rayGroup.name = 'xr-unified-rays';
    this.scene.add(this.rayGroup);

    // Subtle gaze reticle shown inside XR when no controller/hand ray is actively tracked
    const reticleGeo = new THREE.RingGeometry(0.008, 0.012, 24);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    this.gazeReticle = new THREE.Mesh(reticleGeo, reticleMat);
    this.gazeReticle.position.set(0, 0, -1.25);
    this.gazeReticle.visible = false;
    this.camera.add(this.gazeReticle);

    for (let i = 0; i < 2; i++) {
      const controller = renderer.xr.getController(i);
      const grip = renderer.xr.getControllerGrip(i);
      const hand = renderer.xr.getHand(i);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -2.5),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: i === 0 ? 0x38bdf8 : 0x34d399,
        transparent: true,
        opacity: 0.75,
      });
      const rayLine = new THREE.Line(lineGeo, lineMat);
      rayLine.visible = false;
      controller.add(rayLine);

      const slot: InputSlot = {
        controller,
        grip,
        hand,
        rayLine,
        selecting: false,
        pinching: false,
        lastPinchDist: 1,
        handPos: new THREE.Vector3(),
        prevGrabPos: new THREE.Vector3(),
        prevGrabQuat: new THREE.Quaternion(),
        isGrabbing: false,
      };

      controller.addEventListener('selectstart', () => {
        slot.selecting = true;
        const ray = this.buildRayState(slot, i, 'controller');
        this.callbacks.onSelectRay(ray);
      });
      controller.addEventListener('selectend', () => {
        slot.selecting = false;
        slot.isGrabbing = false;
      });
      controller.addEventListener('squeezestart', () => {
        slot.isGrabbing = true;
        slot.prevGrabPos.copy(controller.position);
        slot.prevGrabQuat.copy(controller.quaternion);
      });
      controller.addEventListener('squeezeend', () => {
        slot.isGrabbing = false;
      });

      this.rayGroup.add(controller, grip, hand);
      this.slots.push(slot);
    }
  }

  static async probeSupport(): Promise<{ vr: boolean; ar: boolean }> {
    const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
    if (!xr || typeof xr.isSessionSupported !== 'function') {
      return { vr: false, ar: false };
    }
    try {
      const [vr, ar] = await Promise.all([
        xr.isSessionSupported('immersive-vr').catch(() => false),
        xr.isSessionSupported('immersive-ar').catch(() => false),
      ]);
      return { vr, ar };
    } catch {
      return { vr: false, ar: false };
    }
  }

  async enterXR(preferredMode: 'immersive-vr' | 'immersive-ar' = 'immersive-vr'): Promise<void> {
    if (this.session) {
      await this.session.end();
      return;
    }
    const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
    if (!xr) {
      throw new Error('WebXR is not available in this browser.');
    }
    const supported = await UnifiedXRPipeline.probeSupport();
    const mode: 'immersive-vr' | 'immersive-ar' | null =
      preferredMode === 'immersive-ar' && supported.ar
        ? 'immersive-ar'
        : supported.vr
          ? 'immersive-vr'
          : supported.ar
            ? 'immersive-ar'
            : null;
    if (!mode) {
      throw new Error('No WebXR headset or emulator session detected.');
    }

    const session = await xr.requestSession(mode, {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'],
    });
    this.session = session;
    this.activeMode = mode;
    this.renderer.xr.enabled = true;
    this.renderer.xr.setReferenceSpaceType('local-floor');

    // Place the 1.0m cube floating comfortably at eye level (~1.25m high, 1.35m ahead)
    this.plotRoot.position.set(0, 1.25, -1.35);
    this.gazeReticle.visible = true;
    for (const s of this.slots) {
      s.rayLine.visible = true;
    }

    session.addEventListener('end', () => {
      this.session = null;
      this.activeMode = null;
      this.twoHandActive = false;
      this.gazeReticle.visible = false;
      for (const s of this.slots) {
        s.rayLine.visible = false;
        s.selecting = false;
        s.pinching = false;
        s.isGrabbing = false;
      }
      // Restore desktop eye-level origin
      this.plotRoot.position.set(0, 0.56, 0);
      this.callbacks.onSessionStateChange(false, null);
    });

    await this.renderer.xr.setSession(session);
    this.callbacks.onSessionStateChange(true, mode);
  }

  async exitXR(): Promise<void> {
    if (this.session) {
      await this.session.end();
    }
  }

  isActive(): boolean {
    return this.session !== null;
  }

  getMode(): 'immersive-vr' | 'immersive-ar' | null {
    return this.activeMode;
  }

  private buildRayState(
    slot: InputSlot,
    index: number,
    source: XRRayState['source']
  ): XRRayState {
    this._mat4.identity().extractRotation(slot.controller.matrixWorld);
    this._vecA.setFromMatrixPosition(slot.controller.matrixWorld);
    this._vecB.set(0, 0, -1).applyMatrix4(this._mat4).normalize();
    return {
      origin: this._vecA.clone(),
      direction: this._vecB.clone(),
      source,
      pinching: slot.pinching || slot.selecting,
      index,
    };
  }

  update(): void {
    if (!this.session) return;

    // 1. Update hand-tracking pinch detection (thumb-tip to index-finger-tip distance < 2.2cm)
    let activePinchSlots = 0;
    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      const joints = (slot.hand as unknown as { joints?: Record<string, THREE.Object3D> }).joints;
      if (joints?.['thumb-tip'] && joints?.['index-finger-tip']) {
        const d = joints['thumb-tip'].position.distanceTo(joints['index-finger-tip'].position);
        slot.lastPinchDist = d;
        const wasPinching = slot.pinching;
        slot.pinching = d < 0.022;
        slot.handPos.copy(joints['index-finger-tip'].position);
        if (slot.pinching && !wasPinching) {
          this.callbacks.onSelectRay(this.buildRayState(slot, i, 'hand'));
        }
      } else {
        slot.handPos.copy(slot.controller.position);
      }
      if (slot.pinching || slot.isGrabbing) activePinchSlots++;
    }

    // 2. Two-hand pinch / squeeze scaling of the entire 3D plot volume
    if (activePinchSlots === 2) {
      const dist = this.slots[0].handPos.distanceTo(this.slots[1].handPos);
      if (!this.twoHandActive) {
        this.twoHandActive = true;
        this.twoHandInitialDist = Math.max(0.05, dist);
        this.twoHandInitialScale = this.plotRoot.scale.x;
      } else {
        const ratio = dist / this.twoHandInitialDist;
        const nextScale = THREE.MathUtils.clamp(this.twoHandInitialScale * ratio, 0.4, 2.4);
        this.plotRoot.scale.setScalar(nextScale);
      }
      return;
    } else {
      this.twoHandActive = false;
    }

    // 3. Single-hand grab / squeeze to reposition & rotate the plot volume
    for (const slot of this.slots) {
      if (slot.isGrabbing) {
        this._vecC.subVectors(slot.controller.position, slot.prevGrabPos);
        this.plotRoot.position.add(this._vecC);

        this._quatInv.copy(slot.prevGrabQuat).invert();
        this._quatDelta.multiplyQuaternions(slot.controller.quaternion, this._quatInv);
        this.plotRoot.quaternion.premultiply(this._quatDelta);

        slot.prevGrabPos.copy(slot.controller.position);
        slot.prevGrabQuat.copy(slot.controller.quaternion);
        break;
      }
    }

    // 4. Unified hover ray: prefer controller/hand ray, fall back to gaze reticle
    const primary = this.slots[0];
    if (primary.controller.visible || primary.hand.visible) {
      this.gazeReticle.visible = false;
      this.callbacks.onHoverRay(
        this.buildRayState(primary, 0, primary.hand.visible ? 'hand' : 'controller')
      );
    } else {
      this.gazeReticle.visible = true;
      this.camera.getWorldPosition(this._vecA);
      this.camera.getWorldDirection(this._vecB);
      this.callbacks.onHoverRay({
        origin: this._vecA.clone(),
        direction: this._vecB.clone(),
        source: 'gaze',
        pinching: false,
        index: 0,
      });
    }
  }

  dispose(): void {
    this.camera.remove(this.gazeReticle);
    this.gazeReticle.geometry.dispose();
    (this.gazeReticle.material as THREE.Material).dispose();
    for (const slot of this.slots) {
      slot.rayLine.geometry.dispose();
      (slot.rayLine.material as THREE.Material).dispose();
    }
    this.scene.remove(this.rayGroup);
  }
}
