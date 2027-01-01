import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Eye,
  Glasses,
  Move3d,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import type { AppStateSnapshot, ReasoningStageStatus } from '../../types';
import {
  buildMindMapCotGraph,
  CATEGORY_PALETTE,
  continuousColorHex,
  COT_STAGES,
  COT_STATUS_COLOR,
  EDGE_RELATION_COLOR,
  formatRawNum,
  generateSampleCsv,
  NODE_STATUS_COLOR,
  normalizeToUnitCube,
  parseCsvText,
  type Graph3DCotStage,
  type Graph3DNode,
  type NormalizedAxisInfo,
  type NormalizedPoint,
  type ParsedCsvDataset,
} from './dataset';
import { UnifiedXRPipeline, type XRRayState } from './xrPipeline';

type ViewMode = 'combined' | 'mindmap' | 'csv';
type ColorScaleMode = 'auto' | 'category' | 'continuous';

type SelectedEntity =
  | { kind: 'csv'; point: NormalizedPoint }
  | { kind: 'node'; node: Graph3DNode }
  | { kind: 'cot'; stage: Graph3DCotStage; parent?: Graph3DNode };

interface Visualizer3DViewProps {
  state: AppStateSnapshot;
}

const SAMPLE_CSV_TEXT = generateSampleCsv();
const INITIAL_DATASET = parseCsvText(SAMPLE_CSV_TEXT, 'Sample Spectral Dataset (250 pts)');

// Reusable scratch objects at module scope (zero per-frame allocations)
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _scaleVec = new THREE.Vector3();
const _color = new THREE.Color();

function createLabelSprite(
  text: string,
  maxAnisotropy: number,
  options?: { color?: string; fontSize?: number; scale?: number; bg?: string }
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const fontSize = options?.fontSize ?? 36;
  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  const metrics = ctx.measureText(text);
  const padX = 18;
  const padY = 12;
  canvas.width = Math.max(64, Math.ceil(metrics.width + padX * 2));
  canvas.height = Math.max(40, Math.ceil(fontSize + padY * 2));

  if (options?.bg) {
    ctx.fillStyle = options.bg;
    ctx.beginPath();
    ctx.roundRect(2, 2, canvas.width - 4, canvas.height - 4, 8);
    ctx.fill();
  }

  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  ctx.fillStyle = options?.color ?? '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  const baseScale = options?.scale ?? 0.055;
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(baseScale * aspect, baseScale, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function disposeGroupContents(group: THREE.Group): void {
  while (group.children.length > 0) {
    const child = group.children.pop()!;
    child.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const mat = (obj as THREE.Mesh).material;
      if (mat) {
        const mats = Array.isArray(mat) ? mat : [mat];
        for (const m of mats) {
          const map = (m as THREE.SpriteMaterial).map;
          if (map) map.dispose();
          m.dispose();
        }
      }
    });
  }
}

export function Visualizer3DView({ state }: Visualizer3DViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Mode & Dataset state
  const [viewMode, setViewMode] = useState<ViewMode>('combined');
  const [dataset, setDataset] = useState<ParsedCsvDataset>(INITIAL_DATASET);
  const [xCol, setXCol] = useState<string>(INITIAL_DATASET.numericColumns[0] ?? '');
  const [yCol, setYCol] = useState<string>(INITIAL_DATASET.numericColumns[1] ?? '');
  const [zCol, setZCol] = useState<string>(INITIAL_DATASET.numericColumns[2] ?? '');
  const [colorCol, setColorCol] = useState<string>(
    INITIAL_DATASET.categoricalColumns.find((c) => /cat|group|class|type/i.test(c)) ??
      INITIAL_DATASET.categoricalColumns[0] ??
      INITIAL_DATASET.numericColumns[3] ??
      ''
  );
  const [colorScaleMode, setColorScaleMode] = useState<ColorScaleMode>('auto');
  const [sizeCol, setSizeCol] = useState<string>(
    INITIAL_DATASET.numericColumns.find((c) => /val|size|score|weight/i.test(c)) ?? 'uniform'
  );

  // Visual tuning state
  const [pointSize, setPointSize] = useState<number>(1.0);
  const [plotScale, setPlotScale] = useState<number>(1.0);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showDropLines, setShowDropLines] = useState<boolean>(true);
  const [showBoundingBox, setShowBoundingBox] = useState<boolean>(true);
  const [showCotChains, setShowCotChains] = useState<boolean>(true);
  const [controlsOpen, setControlsOpen] = useState<boolean>(false);

  // Interaction & XR state
  const [flyMode, setFlyMode] = useState<boolean>(false);
  const [xrSupported, setXrSupported] = useState<{ vr: boolean; ar: boolean }>({
    vr: false,
    ar: false,
  });
  const [xrActive, setXrActive] = useState<boolean>(false);
  const [xrNotice, setXrNotice] = useState<string | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  // Selection & hover state
  const [hovered, setHovered] = useState<SelectedEntity | null>(null);
  const [selected, setSelected] = useState<SelectedEntity | null>(null);

  // Normalized CSV data inside 1.0m cube
  const normalized = useMemo(
    () => normalizeToUnitCube(dataset, xCol, yCol, zCol),
    [dataset, xCol, yCol, zCol]
  );

  // Mind Map + 7-Stage CoT 3D graph
  const graph3D = useMemo(() => buildMindMapCotGraph(state), [state]);
  const nodeById = useMemo(() => {
    const m = new Map<string, Graph3DNode>();
    for (const n of graph3D.nodes) m.set(n.id, n);
    return m;
  }, [graph3D.nodes]);

  // Derived color mode
  const effectiveColorMode: 'category' | 'continuous' = useMemo(() => {
    if (colorScaleMode === 'category') return 'category';
    if (colorScaleMode === 'continuous') return 'continuous';
    return dataset.numericColumns.includes(colorCol) ? 'continuous' : 'category';
  }, [colorScaleMode, colorCol, dataset.numericColumns]);

  // Category legend entries
  const categoryLegend = useMemo(() => {
    if (viewMode === 'mindmap') {
      return [
        { label: 'Verified', color: NODE_STATUS_COLOR.verified },
        { label: 'Conjectured', color: NODE_STATUS_COLOR.conjectured },
        { label: 'Blocked', color: NODE_STATUS_COLOR.blocked },
        { label: 'Literature', color: NODE_STATUS_COLOR.literature },
      ];
    }
    if (effectiveColorMode === 'continuous' || !colorCol) return [];
    const unique = Array.from(new Set(dataset.rawRows.map((r) => r[colorCol] || '—')));
    return unique.slice(0, 8).map((label, idx) => ({
      label,
      color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
    }));
  }, [viewMode, effectiveColorMode, colorCol, dataset.rawRows]);

  // Refs for Three.js scene graph so prop changes update cleanly without recreating renderer
  const sceneCtxRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    plotRoot: THREE.Group;
    gridGroup: THREE.Group;
    boxGroup: THREE.Group;
    axesGroup: THREE.Group;
    csvGroup: THREE.Group;
    mindMapGroup: THREE.Group;
    dropLinesGroup: THREE.Group;
    highlightRing: THREE.Mesh;
    raycaster: THREE.Raycaster;
    xrPipeline: UnifiedXRPipeline;
    maxAnisotropy: number;
    isSoftwareGl: boolean;
    requestRender: () => void;
    csvMesh: THREE.InstancedMesh | null;
    nodeMesh: THREE.InstancedMesh | null;
    cotMesh: THREE.InstancedMesh | null;
    flyActive: boolean;
    moveKeys: Set<string>;
    lookDragging: boolean;
    lastMouse: { x: number; y: number };
    yaw: number;
    pitch: number;
    activeAnim: boolean;
  } | null>(null);

  const normalizedRef = useRef(normalized);
  normalizedRef.current = normalized;
  const graph3DRef = useRef(graph3D);
  graph3DRef.current = graph3D;
  const nodeByIdRef = useRef(nodeById);
  nodeByIdRef.current = nodeById;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const flyModeRef = useRef(flyMode);
  flyModeRef.current = flyMode;

  // Apply CSV dataset upload
  const loadCsvFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const parsed = parseCsvText(text, file.name);
        setDataset(parsed);
        const nums = parsed.numericColumns;
        setXCol(nums[0] ?? parsed.headers[0] ?? '');
        setYCol(nums[1] ?? nums[0] ?? parsed.headers[1] ?? '');
        setZCol(nums[2] ?? nums[1] ?? nums[0] ?? parsed.headers[2] ?? '');
        setColorCol(
          parsed.categoricalColumns[0] ?? nums[3] ?? nums[0] ?? parsed.headers[0] ?? ''
        );
        setSizeCol('uniform');
        setSelected(null);
        setHovered(null);
        setCsvError(null);
        if (viewModeRef.current === 'mindmap') {
          setViewMode('combined');
        }
      } catch (err) {
        setCsvError(err instanceof Error ? err.message : 'Unable to parse CSV file.');
      }
    };
    reader.onerror = () => {
      setCsvError('Failed to read file.');
    };
    reader.readAsText(file);
  }, []);

  const handleResetSample = useCallback(() => {
    setDataset(INITIAL_DATASET);
    setXCol(INITIAL_DATASET.numericColumns[0] ?? '');
    setYCol(INITIAL_DATASET.numericColumns[1] ?? '');
    setZCol(INITIAL_DATASET.numericColumns[2] ?? '');
    setColorCol(
      INITIAL_DATASET.categoricalColumns.find((c) => /cat|group|class|type/i.test(c)) ??
        INITIAL_DATASET.categoricalColumns[0] ??
        ''
    );
    setColorScaleMode('auto');
    setSizeCol(
      INITIAL_DATASET.numericColumns.find((c) => /val|size|score|weight/i.test(c)) ?? 'uniform'
    );
    setPointSize(1.0);
    setPlotScale(1.0);
    setSelected(null);
    setHovered(null);
    setCsvError(null);
  }, []);

  // Probe WebXR availability once on mount
  useEffect(() => {
    let cancelled = false;
    UnifiedXRPipeline.probeSupport().then((res) => {
      if (!cancelled) setXrSupported(res);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Update highlight ring position helper
  const updateHighlightRing = useCallback((entity: SelectedEntity | null) => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    if (!entity) {
      ctx.highlightRing.visible = false;
      ctx.requestRender();
      return;
    }
    if (entity.kind === 'csv') {
      ctx.highlightRing.position.set(entity.point.x, entity.point.y, entity.point.z);
      ctx.highlightRing.scale.setScalar(1.1);
    } else if (entity.kind === 'node') {
      ctx.highlightRing.position.set(entity.node.x, entity.node.y, entity.node.z);
      ctx.highlightRing.scale.setScalar(1.55);
    } else {
      ctx.highlightRing.position.set(entity.stage.x, entity.stage.y, entity.stage.z);
      ctx.highlightRing.scale.setScalar(0.95);
    }
    ctx.highlightRing.visible = true;
    ctx.requestRender();
  }, []);

  useEffect(() => {
    updateHighlightRing(selected ?? hovered);
  }, [selected, hovered, updateHighlightRing]);

  // Unified raycast against InstancedMeshes (shared between Desktop mouse & WebXR rays)
  const raycastEntities = useCallback(
    (rayOrigin: THREE.Vector3, rayDirection: THREE.Vector3): SelectedEntity | null => {
      const ctx = sceneCtxRef.current;
      if (!ctx) return null;
      ctx.raycaster.set(rayOrigin, rayDirection);

      const candidates: THREE.Object3D[] = [];
      if (ctx.nodeMesh && ctx.mindMapGroup.visible) candidates.push(ctx.nodeMesh);
      if (ctx.cotMesh && ctx.mindMapGroup.visible && ctx.cotMesh.visible) {
        candidates.push(ctx.cotMesh);
      }
      if (ctx.csvMesh && ctx.csvGroup.visible) candidates.push(ctx.csvMesh);
      if (candidates.length === 0) return null;

      const hits = ctx.raycaster.intersectObjects(candidates, false);
      if (hits.length === 0) return null;
      const hit = hits[0];
      const idx = hit.instanceId;
      if (idx === undefined) return null;

      if (hit.object === ctx.csvMesh) {
        const pt = normalizedRef.current.points[idx];
        return pt ? { kind: 'csv', point: pt } : null;
      }
      if (hit.object === ctx.nodeMesh) {
        const node = graph3DRef.current.nodes[idx];
        return node ? { kind: 'node', node } : null;
      }
      if (hit.object === ctx.cotMesh) {
        const stage = graph3DRef.current.cotStages[idx];
        if (!stage) return null;
        return {
          kind: 'cot',
          stage,
          parent: nodeByIdRef.current.get(stage.parentNodeId),
        };
      }
      return null;
    },
    []
  );

  // Build Three.js scene once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Detect software WebGL strictly to tune rendering cost (never alters features/content)
    const probeCanvas = document.createElement('canvas');
    const gl = (probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl')) as
      | WebGL2RenderingContext
      | WebGLRenderingContext
      | null;
    let isSoftwareGl = false;
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
      }
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(mount.clientWidth || 960, mount.clientHeight || 600);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.xr.enabled = true;
    mount.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1120');
    scene.fog = new THREE.FogExp2('#0b1120', 0.048);

    // Mandatory PMREM studio environment lighting
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Balanced lighting rig (warm key, cool fill, crisp rim)
    const hemi = new THREE.HemisphereLight('#c7d2fe', '#0f172a', 0.65);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#fff4e6', 1.35);
    keyLight.position.set(2.8, 3.6, 2.4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.7);
    rimLight.position.set(-2.5, 1.8, -2.6);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(
      46,
      (mount.clientWidth || 960) / (mount.clientHeight || 600),
      0.04,
      60
    );
    camera.position.set(1.58, 1.24, 1.68);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.56, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.12;
    controls.maxDistance = 7.5;
    controls.update();

    // Subtle extended horizon floor plane below the floating 1.0m cube
    const ambientGrid = new THREE.GridHelper(12, 24, '#1e293b', '#131d31');
    ambientGrid.position.y = -0.05;
    scene.add(ambientGrid);

    // Floating 1.0m x 1.0m x 1.0m plot volume root (grabbable/rotatable/scalable in XR)
    const plotRoot = new THREE.Group();
    plotRoot.name = 'plot-root';
    plotRoot.position.set(0, 0.56, 0);
    scene.add(plotRoot);

    const gridGroup = new THREE.Group();
    gridGroup.name = 'plot-grid';
    const boxGroup = new THREE.Group();
    boxGroup.name = 'plot-box';
    const axesGroup = new THREE.Group();
    axesGroup.name = 'plot-axes';
    const csvGroup = new THREE.Group();
    csvGroup.name = 'plot-csv';
    const mindMapGroup = new THREE.Group();
    mindMapGroup.name = 'plot-mindmap';
    const dropLinesGroup = new THREE.Group();
    dropLinesGroup.name = 'plot-droplines';

    // Subtle base floor grid inside the 1.0m cube (y = -0.5)
    const cubeFloorGrid = new THREE.GridHelper(1.0, 10, '#334155', '#1e293b');
    cubeFloorGrid.position.y = -0.5;
    gridGroup.add(cubeFloorGrid);

    // Subtle dark translucent floor plate for spatial grounding
    const floorPlateGeo = new THREE.PlaneGeometry(1.0, 1.0);
    const floorPlateMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.9,
      metalness: 0.08,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const floorPlate = new THREE.Mesh(floorPlateGeo, floorPlateMat);
    floorPlate.rotation.x = -Math.PI / 2;
    floorPlate.position.y = -0.501;
    gridGroup.add(floorPlate);

    // Crisp 1.0m x 1.0m x 1.0m bounding box wireframe
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.0, 1.0, 1.0));
    const boxMat = new THREE.LineBasicMaterial({
      color: '#475569',
      transparent: true,
      opacity: 0.65,
    });
    const boxWire = new THREE.LineSegments(boxEdges, boxMat);
    boxGroup.add(boxWire);

    // Highlight halo mesh for hover/selection feedback
    const haloGeo = new THREE.SphereGeometry(0.028, 16, 12);
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      wireframe: true,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
    });
    const highlightRing = new THREE.Mesh(haloGeo, haloMat);
    highlightRing.visible = false;
    highlightRing.renderOrder = 15;

    plotRoot.add(
      gridGroup,
      boxGroup,
      axesGroup,
      dropLinesGroup,
      csvGroup,
      mindMapGroup,
      highlightRing
    );

    const raycaster = new THREE.Raycaster();
    raycaster.params.Points = { threshold: 0.03 };

    let rafId = 0;
    let renderQueued = false;
    let disposed = false;

    const doRender = () => {
      renderQueued = false;
      if (disposed) return;
      renderer.render(scene, camera);
    };

    const requestRender = () => {
      if (disposed || renderer.xr.isPresenting) return;
      if (!renderQueued) {
        renderQueued = true;
        rafId = requestAnimationFrame(doRender);
      }
    };

    // Unified XR Blocks-compatible interaction pipeline
    const xrPipeline = new UnifiedXRPipeline(renderer, scene, camera, plotRoot, {
      onSelectRay: (ray: XRRayState) => {
        const hit = raycastEntities(ray.origin, ray.direction);
        setSelected(hit);
      },
      onHoverRay: (ray: XRRayState | null) => {
        if (!ray) {
          setHovered(null);
          return;
        }
        const hit = raycastEntities(ray.origin, ray.direction);
        setHovered(hit);
      },
      onSessionStateChange: (active) => {
        setXrActive(active);
        if (active) {
          controls.enabled = false;
        } else {
          controls.enabled = !flyModeRef.current;
          requestRender();
        }
      },
    });

    const ctxObj = {
      renderer,
      scene,
      camera,
      controls,
      plotRoot,
      gridGroup,
      boxGroup,
      axesGroup,
      csvGroup,
      mindMapGroup,
      dropLinesGroup,
      highlightRing,
      raycaster,
      xrPipeline,
      maxAnisotropy,
      isSoftwareGl,
      requestRender,
      csvMesh: null as THREE.InstancedMesh | null,
      nodeMesh: null as THREE.InstancedMesh | null,
      cotMesh: null as THREE.InstancedMesh | null,
      flyActive: false,
      moveKeys: new Set<string>(),
      lookDragging: false,
      lastMouse: { x: 0, y: 0 },
      yaw: 0,
      pitch: 0,
      activeAnim: false,
    };
    sceneCtxRef.current = ctxObj;

    controls.addEventListener('change', requestRender);

    // WebXR render loop (only drives continuously while XR session is presenting)
    renderer.setAnimationLoop(() => {
      if (disposed) return;
      if (renderer.xr.isPresenting) {
        xrPipeline.update();
        renderer.render(scene, camera);
      }
    });

    // Fly-through loop (runs only while Fly-Through mode is active)
    let flyRaf = 0;
    let lastTime = performance.now();
    const tickFly = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (ctxObj.flyActive && !renderer.xr.isPresenting) {
        const speed = ctxObj.moveKeys.has('ShiftLeft') || ctxObj.moveKeys.has('ShiftRight') ? 1.55 : 0.72;
        _vec3.set(0, 0, 0);
        if (ctxObj.moveKeys.has('KeyW') || ctxObj.moveKeys.has('ArrowUp')) _vec3.z -= 1;
        if (ctxObj.moveKeys.has('KeyS') || ctxObj.moveKeys.has('ArrowDown')) _vec3.z += 1;
        if (ctxObj.moveKeys.has('KeyA') || ctxObj.moveKeys.has('ArrowLeft')) _vec3.x -= 1;
        if (ctxObj.moveKeys.has('KeyD') || ctxObj.moveKeys.has('ArrowRight')) _vec3.x += 1;
        if (ctxObj.moveKeys.has('KeyE') || ctxObj.moveKeys.has('Space')) _vec3.y += 1;
        if (ctxObj.moveKeys.has('KeyQ') || ctxObj.moveKeys.has('KeyC')) _vec3.y -= 1;

        if (_vec3.lengthSq() > 0) {
          _vec3.normalize().multiplyScalar(speed * dt);
          camera.getWorldDirection(_vec3B).normalize();
          _vec3C.crossVectors(_vec3B, camera.up).normalize();
          camera.position.addScaledVector(_vec3B, -_vec3.z);
          camera.position.addScaledVector(_vec3C, _vec3.x);
          camera.position.y += _vec3.y;
          renderer.render(scene, camera);
        }
        flyRaf = requestAnimationFrame(tickFly);
      } else {
        ctxObj.activeAnim = false;
      }
    };

    const startFlyLoop = () => {
      if (!ctxObj.activeAnim) {
        ctxObj.activeAnim = true;
        lastTime = performance.now();
        flyRaf = requestAnimationFrame(tickFly);
      }
    };

    // Desktop pointer hover / click / right-click look for WebXR simulator fly-through
    const dom = renderer.domElement;
    const pointerToNdc = (e: PointerEvent | MouseEvent) => {
      const rect = dom.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((e.clientY - rect.top) / rect.height) * 2 + 1,
      };
    };

    let downPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
      if (ctxObj.flyActive && (e.button === 2 || e.button === 0)) {
        ctxObj.lookDragging = true;
        ctxObj.lastMouse = { x: e.clientX, y: e.clientY };
        _euler.setFromQuaternion(camera.quaternion, 'YXZ');
        ctxObj.yaw = _euler.y;
        ctxObj.pitch = _euler.x;
        startFlyLoop();
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (ctxObj.flyActive && ctxObj.lookDragging) {
        const dx = e.clientX - ctxObj.lastMouse.x;
        const dy = e.clientY - ctxObj.lastMouse.y;
        ctxObj.lastMouse = { x: e.clientX, y: e.clientY };
        ctxObj.yaw -= dx * 0.0042;
        ctxObj.pitch = THREE.MathUtils.clamp(ctxObj.pitch - dy * 0.0042, -1.45, 1.45);
        _euler.set(ctxObj.pitch, ctxObj.yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(_euler);
        requestRender();
        return;
      }
      const ndc = pointerToNdc(e);
      ctxObj.raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      const hit = raycastEntities(ctxObj.raycaster.ray.origin, ctxObj.raycaster.ray.direction);
      setHovered(hit);
      dom.style.cursor = hit ? 'pointer' : ctxObj.flyActive ? 'grab' : 'default';
    };
    const onPointerUp = (e: PointerEvent) => {
      ctxObj.lookDragging = false;
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (moved < 5 && e.button === 0) {
        const ndc = pointerToNdc(e);
        ctxObj.raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
        const hit = raycastEntities(ctxObj.raycaster.ray.origin, ctxObj.raycaster.ray.direction);
        setSelected(hit);
      }
    };
    const onContextMenu = (e: MouseEvent) => {
      if (ctxObj.flyActive) e.preventDefault();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (ctxObj.flyActive) {
        ctxObj.moveKeys.add(e.code);
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
        startFlyLoop();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      ctxObj.moveKeys.delete(e.code);
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 640;
      const h = mount.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(mount);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(flyRaf);
      renderer.setAnimationLoop(null);
      resizeObs.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('webglcontextlost', onContextLost);

      xrPipeline.dispose();
      controls.dispose();
      disposeGroupContents(gridGroup);
      disposeGroupContents(boxGroup);
      disposeGroupContents(axesGroup);
      disposeGroupContents(dropLinesGroup);
      disposeGroupContents(csvGroup);
      disposeGroupContents(mindMapGroup);
      highlightRing.geometry.dispose();
      (highlightRing.material as THREE.Material).dispose();
      ambientGrid.geometry.dispose();
      (ambientGrid.material as THREE.Material).dispose();
      envTarget.dispose();
      renderer.dispose();
      if (dom.parentNode === mount) {
        mount.removeChild(dom);
      }
      sceneCtxRef.current = null;
    };
  }, [raycastEntities]);

  // Sync Fly-Through mode toggle with OrbitControls
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    ctx.flyActive = flyMode;
    ctx.moveKeys.clear();
    if (!ctx.xrPipeline.isActive()) {
      ctx.controls.enabled = !flyMode;
    }
    if (flyMode) {
      // Gently position viewer near the cube entrance if far away
      if (ctx.camera.position.length() > 1.45) {
        ctx.camera.position.set(0.32, 0.56, 0.88);
        ctx.camera.lookAt(0, 0.56, 0);
      }
    } else {
      const dir = new THREE.Vector3();
      ctx.camera.getWorldDirection(dir);
      ctx.controls.target.copy(ctx.camera.position).addScaledVector(dir, 0.9);
      ctx.controls.update();
    }
    ctx.requestRender();
  }, [flyMode]);

  // Sync Gridlines, Bounding Box, and Overall Plot Scale
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    ctx.gridGroup.visible = showGrid;
    ctx.boxGroup.visible = showBoundingBox;
    ctx.plotRoot.scale.setScalar(plotScale);
    ctx.requestRender();
  }, [showGrid, showBoundingBox, plotScale]);

  // Rebuild dynamic axis ticks & crisp CanvasTexture labels whenever mode or axes change
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    disposeGroupContents(ctx.axesGroup);

    const buildAxisTicks = (
      axis: 'x' | 'y' | 'z',
      info: NormalizedAxisInfo | null,
      title: string,
      colorHex: string
    ) => {
      const pts: number[] = [];
      if (axis === 'x') pts.push(-0.5, -0.5, 0.5, 0.5, -0.5, 0.5);
      if (axis === 'y') pts.push(-0.5, -0.5, 0.5, -0.5, 0.5, 0.5);
      if (axis === 'z') pts.push(0.5, -0.5, -0.5, 0.5, -0.5, 0.5);

      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const lineMat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
      ctx.axesGroup.add(new THREE.LineSegments(lineGeo, lineMat));

      const labelSprite = createLabelSprite(title, ctx.maxAnisotropy, {
        color: colorHex,
        fontSize: 38,
        scale: 0.056,
        bg: 'rgba(15, 23, 42, 0.88)',
      });
      if (axis === 'x') labelSprite.position.set(0, -0.59, 0.56);
      if (axis === 'y') labelSprite.position.set(-0.61, 0, 0.56);
      if (axis === 'z') labelSprite.position.set(0.59, -0.59, 0);
      ctx.axesGroup.add(labelSprite);

      if (info) {
        const ticks: Array<{ t: number; txt: string }> = [
          { t: -0.45, txt: formatRawNum(info.min) },
          { t: 0, txt: formatRawNum(info.mid) },
          { t: 0.45, txt: formatRawNum(info.max) },
        ];
        for (const tk of ticks) {
          const sp = createLabelSprite(tk.txt, ctx.maxAnisotropy, {
            color: '#94a3b8',
            fontSize: 28,
            scale: 0.036,
          });
          if (axis === 'x') sp.position.set(tk.t, -0.54, 0.52);
          if (axis === 'y') sp.position.set(-0.55, tk.t, 0.52);
          if (axis === 'z') sp.position.set(0.55, -0.54, tk.t);
          ctx.axesGroup.add(sp);
        }
      }
    };

    if (viewMode === 'mindmap') {
      buildAxisTicks('x', null, 'PROOF GRAPH X', '#38bdf8');
      buildAxisTicks('y', null, 'COT STAGES (S1–S7)', '#34d399');
      buildAxisTicks('z', null, 'BRANCH DEPTH Z', '#a78bfa');
    } else {
      buildAxisTicks('x', normalized.xAxis, xCol ? xCol.toUpperCase() : 'X', '#38bdf8');
      buildAxisTicks('y', normalized.yAxis, yCol ? yCol.toUpperCase() : 'Y', '#34d399');
      buildAxisTicks('z', normalized.zAxis, zCol ? zCol.toUpperCase() : 'Z', '#a78bfa');
    }

    ctx.requestRender();
  }, [viewMode, normalized, xCol, yCol, zCol]);

  // Rebuild InstancedMeshes for CSV scatter points + drop-lines
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    disposeGroupContents(ctx.csvGroup);
    disposeGroupContents(ctx.dropLinesGroup);
    ctx.csvMesh = null;

    const showCsv = viewMode === 'csv' || viewMode === 'combined';
    ctx.csvGroup.visible = showCsv;

    // Color lookup
    const catMap = new Map<string, number>();
    let cMin = Infinity, cMax = -Infinity;
    if (effectiveColorMode === 'continuous' && colorCol) {
      for (const p of normalized.points) {
        const v = Number(p.parsed[colorCol]);
        if (Number.isFinite(v)) {
          if (v < cMin) cMin = v;
          if (v > cMax) cMax = v;
        }
      }
    }
    const cSpan = cMax - cMin || 1;

    // Size lookup
    let sMin = Infinity, sMax = -Infinity;
    if (sizeCol !== 'uniform' && dataset.numericColumns.includes(sizeCol)) {
      for (const p of normalized.points) {
        const v = Number(p.parsed[sizeCol]);
        if (Number.isFinite(v)) {
          if (v < sMin) sMin = v;
          if (v > sMax) sMax = v;
        }
      }
    }
    const sSpan = sMax - sMin || 1;

    if (showCsv && normalized.points.length > 0) {
      const segs = ctx.isSoftwareGl ? 8 : 14;
      const geo = new THREE.SphereGeometry(0.0155, segs, Math.max(6, segs - 4));
      const mat = new THREE.MeshStandardMaterial({
        roughness: 0.32,
        metalness: 0.14,
      });
      const mesh = new THREE.InstancedMesh(geo, mat, normalized.points.length);
      mesh.frustumCulled = false;

      const dropPositions: number[] = [];
      const dropColors: number[] = [];

      normalized.points.forEach((pt, i) => {
        let sizeFactor = 1.0;
        if (sizeCol !== 'uniform' && dataset.numericColumns.includes(sizeCol)) {
          const sv = Number(pt.parsed[sizeCol]);
          const t = Number.isFinite(sv) ? (sv - sMin) / sSpan : 0.5;
          sizeFactor = 0.55 + t * 1.15;
        }
        const finalScale = sizeFactor * pointSize;
        _vec3.set(pt.x, pt.y, pt.z);
        _scaleVec.setScalar(finalScale);
        _quat.identity();
        _mat4.compose(_vec3, _quat, _scaleVec);
        mesh.setMatrixAt(i, _mat4);

        let hex = '#38bdf8';
        if (colorCol) {
          if (effectiveColorMode === 'continuous') {
            const cv = Number(pt.parsed[colorCol]);
            hex = continuousColorHex(Number.isFinite(cv) ? (cv - cMin) / cSpan : 0.5);
          } else {
            const key = pt.raw[colorCol] || '—';
            if (!catMap.has(key)) catMap.set(key, catMap.size);
            hex = CATEGORY_PALETTE[(catMap.get(key) ?? 0) % CATEGORY_PALETTE.length];
          }
        }
        _color.set(hex);
        mesh.setColorAt(i, _color);

        if (showDropLines) {
          dropPositions.push(pt.x, pt.y, pt.z, pt.x, -0.5, pt.z);
          dropColors.push(_color.r * 0.45, _color.g * 0.45, _color.b * 0.45);
          dropColors.push(_color.r * 0.12, _color.g * 0.12, _color.b * 0.12);
        }
      });

      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      ctx.csvGroup.add(mesh);
      ctx.csvMesh = mesh;

      if (showDropLines && dropPositions.length > 0) {
        const dlGeo = new THREE.BufferGeometry();
        dlGeo.setAttribute('position', new THREE.Float32BufferAttribute(dropPositions, 3));
        dlGeo.setAttribute('color', new THREE.Float32BufferAttribute(dropColors, 3));
        const dlMat = new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: viewMode === 'combined' ? 0.28 : 0.42,
        });
        ctx.dropLinesGroup.add(new THREE.LineSegments(dlGeo, dlMat));
      }
    }

    // In Mind Map-only mode, draw drop-lines from proof nodes down to base floor
    if (showDropLines && viewMode === 'mindmap' && graph3D.nodes.length > 0) {
      const pts: number[] = [];
      const cols: number[] = [];
      for (const n of graph3D.nodes) {
        _color.set(NODE_STATUS_COLOR[n.status]);
        pts.push(n.x, n.y, n.z, n.x, -0.5, n.z);
        cols.push(_color.r * 0.55, _color.g * 0.55, _color.b * 0.55);
        cols.push(_color.r * 0.14, _color.g * 0.14, _color.b * 0.14);
      }
      const dlGeo = new THREE.BufferGeometry();
      dlGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      dlGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      const dlMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.45,
      });
      ctx.dropLinesGroup.add(new THREE.LineSegments(dlGeo, dlMat));
    }

    ctx.requestRender();
  }, [
    viewMode,
    normalized,
    dataset.numericColumns,
    colorCol,
    effectiveColorMode,
    sizeCol,
    pointSize,
    showDropLines,
    graph3D.nodes,
  ]);

  // Rebuild Mind Map + 7-Stage Chain-of-Thought InstancedMeshes & edges
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    disposeGroupContents(ctx.mindMapGroup);
    ctx.nodeMesh = null;
    ctx.cotMesh = null;

    const showMM = viewMode === 'mindmap' || viewMode === 'combined';
    ctx.mindMapGroup.visible = showMM;
    if (!showMM) {
      ctx.requestRender();
      return;
    }

    // 1. Mind Map Nodes (crisp octahedrons)
    if (graph3D.nodes.length > 0) {
      const nGeo = new THREE.OctahedronGeometry(0.032, 0);
      const nMat = new THREE.MeshStandardMaterial({
        roughness: 0.28,
        metalness: 0.22,
      });
      const nMesh = new THREE.InstancedMesh(nGeo, nMat, graph3D.nodes.length);
      nMesh.frustumCulled = false;

      graph3D.nodes.forEach((n, i) => {
        const s = (n.type === 'goal' ? 1.38 : 1.0) * (0.8 + pointSize * 0.2);
        _vec3.set(n.x, n.y, n.z);
        _scaleVec.setScalar(s);
        _quat.identity();
        _mat4.compose(_vec3, _quat, _scaleVec);
        nMesh.setMatrixAt(i, _mat4);
        _color.set(NODE_STATUS_COLOR[n.status]);
        nMesh.setColorAt(i, _color);

        // Crisp floating node code label right beside node
        const label = createLabelSprite(n.code, ctx.maxAnisotropy, {
          color: '#f8fafc',
          fontSize: 30,
          scale: 0.036,
          bg: 'rgba(15, 23, 42, 0.85)',
        });
        label.position.set(n.x, n.y - 0.056, n.z);
        ctx.mindMapGroup.add(label);
      });

      nMesh.instanceMatrix.needsUpdate = true;
      if (nMesh.instanceColor) nMesh.instanceColor.needsUpdate = true;
      nMesh.computeBoundingSphere();
      ctx.mindMapGroup.add(nMesh);
      ctx.nodeMesh = nMesh;
    }

    // 2. Mind Map Edges (relation colored)
    if (graph3D.edges.length > 0) {
      const ePts: number[] = [];
      const eCols: number[] = [];
      for (const e of graph3D.edges) {
        _color.set(EDGE_RELATION_COLOR[e.relation] ?? '#64748b');
        ePts.push(...e.sourcePos, ...e.targetPos);
        eCols.push(_color.r, _color.g, _color.b, _color.r, _color.g, _color.b);
      }
      const eGeo = new THREE.BufferGeometry();
      eGeo.setAttribute('position', new THREE.Float32BufferAttribute(ePts, 3));
      eGeo.setAttribute('color', new THREE.Float32BufferAttribute(eCols, 3));
      const eMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
      });
      ctx.mindMapGroup.add(new THREE.LineSegments(eGeo, eMat));
    }

    // 3. Vertical 7-Stage Chain-of-Thought lattice above every node
    if (showCotChains && graph3D.cotStages.length > 0) {
      const segs = ctx.isSoftwareGl ? 8 : 12;
      const cGeo = new THREE.SphereGeometry(0.014, segs, Math.max(6, segs - 4));
      const cMat = new THREE.MeshStandardMaterial({
        roughness: 0.35,
        metalness: 0.12,
      });
      const cMesh = new THREE.InstancedMesh(cGeo, cMat, graph3D.cotStages.length);
      cMesh.frustumCulled = false;

      graph3D.cotStages.forEach((st, i) => {
        const activeBoost = st.status === 'empty' ? 0.65 : st.status === 'reviewed' ? 1.18 : 1.0;
        _vec3.set(st.x, st.y, st.z);
        _scaleVec.setScalar(activeBoost * (0.75 + pointSize * 0.25));
        _quat.identity();
        _mat4.compose(_vec3, _quat, _scaleVec);
        cMesh.setMatrixAt(i, _mat4);
        _color.set(COT_STATUS_COLOR[st.status]);
        cMesh.setColorAt(i, _color);
      });

      cMesh.instanceMatrix.needsUpdate = true;
      if (cMesh.instanceColor) cMesh.instanceColor.needsUpdate = true;
      cMesh.computeBoundingSphere();
      ctx.mindMapGroup.add(cMesh);
      ctx.cotMesh = cMesh;

      const sPts: number[] = [];
      const sCols: number[] = [];
      for (const stem of graph3D.cotStems) {
        _color.set(COT_STATUS_COLOR[stem.status]);
        sPts.push(...stem.from, ...stem.to);
        sCols.push(_color.r * 0.7, _color.g * 0.7, _color.b * 0.7);
        sCols.push(_color.r * 0.7, _color.g * 0.7, _color.b * 0.7);
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPts, 3));
      sGeo.setAttribute('color', new THREE.Float32BufferAttribute(sCols, 3));
      const sMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.52,
      });
      ctx.mindMapGroup.add(new THREE.LineSegments(sGeo, sMat));
    }

    ctx.requestRender();
  }, [viewMode, graph3D, showCotChains, pointSize]);

  // Camera presets
  const jumpPreset = (preset: 'overview' | 'top' | 'side' | 'inside') => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    if (preset === 'inside') {
      setFlyMode(true);
      ctx.camera.position.set(0.05, 0.56, 0.42);
      ctx.camera.lookAt(0, 0.58, -0.2);
      ctx.requestRender();
      return;
    }
    setFlyMode(false);
    ctx.controls.enabled = true;
    ctx.controls.target.set(0, 0.56, 0);
    if (preset === 'overview') {
      ctx.camera.position.set(1.58, 1.24, 1.68);
    } else if (preset === 'top') {
      ctx.camera.position.set(0.01, 2.38, 0.08);
    } else if (preset === 'side') {
      ctx.camera.position.set(2.15, 0.62, 0.01);
    }
    ctx.controls.update();
    ctx.requestRender();
  };

  const handleToggleXR = async () => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    setXrNotice(null);
    try {
      if (xrActive) {
        await ctx.xrPipeline.exitXR();
      } else {
        await ctx.xrPipeline.enterXR(xrSupported.vr ? 'immersive-vr' : 'immersive-ar');
      }
    } catch (err) {
      setXrNotice(
        err instanceof Error
          ? err.message
          : 'WebXR headset not detected. Use Fly-Through mode on desktop.'
      );
    }
  };

  // Drag-and-drop CSV handlers
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadCsvFile(file);
  };

  const activeEntity = selected ?? hovered;

  const statusBadgeClass = (status: ReasoningStageStatus) => {
    switch (status) {
      case 'reviewed':
        return 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40';
      case 'active':
        return 'bg-sky-500/20 text-sky-200 border-sky-400/40';
      case 'draft':
        return 'bg-amber-500/20 text-amber-200 border-amber-400/40';
      case 'stalled':
        return 'bg-rose-500/20 text-rose-200 border-rose-400/40';
      default:
        return 'bg-slate-700/60 text-slate-300 border-slate-500/40';
    }
  };

  return (
    <div
      className="relative w-full h-[calc(100vh-7.5rem)] min-h-[600px] rounded-2xl overflow-hidden border border-slate-800 bg-[#0b1120] select-none"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={onDrop}
    >
      {/* Isolated empty WebGL mount div */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Drag-and-drop overlay (solid opaque dark panel, no backdrop-filter) */}
      {isDraggingFile && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#0b1120]/90 border-2 border-dashed border-sky-400 m-3 rounded-xl">
          <div className="text-center space-y-2">
            <Upload className="w-10 h-10 text-sky-300 mx-auto" />
            <div className="text-xl font-semibold text-white">Drop CSV file to visualize in 3D</div>
            <div className="text-sm text-slate-300">
              Headers and numeric/categorical columns are detected automatically
            </div>
          </div>
        </div>
      )}

      {/* Hidden file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadCsvFile(f);
          e.target.value = '';
        }}
      />

      {/* Minimal Top-Left Header & View Mode Switcher */}
      <div className="pointer-events-auto absolute top-4 left-4 z-20 flex flex-col gap-2.5 max-w-[calc(100%-2rem)]">
        <div className="flex flex-wrap items-center gap-2 bg-[#0f172a] border border-slate-700/80 rounded-xl px-3.5 py-2">
          <Box className="w-5 h-5 text-sky-400 shrink-0" />
          <span className="text-sm font-semibold text-white tracking-tight">
            3D XR Visualizer
          </span>
          <span className="text-xs text-slate-400 border-l border-slate-700 pl-2">
            1.0m³ · Three.js + WebXR
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#0f172a] border border-slate-700/80 rounded-xl p-1 w-fit">
          {(
            [
              { id: 'combined', label: 'Mind Map + CSV' },
              { id: 'mindmap', label: 'Mind Map & CoT' },
              { id: 'csv', label: 'CSV Dataset' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === m.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top-Right Quick Actions: Presets, Fly-Through & Enter XR */}
      <div className="pointer-events-auto absolute top-4 right-4 z-20 flex flex-wrap items-center justify-end gap-2">
        <div className="hidden sm:flex items-center gap-1 bg-[#0f172a] border border-slate-700/80 rounded-xl p-1">
          <button
            type="button"
            onClick={() => jumpPreset('overview')}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => jumpPreset('top')}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Top
          </button>
          <button
            type="button"
            onClick={() => jumpPreset('side')}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Side
          </button>
          <button
            type="button"
            onClick={() => jumpPreset('inside')}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-300 hover:bg-emerald-950/60 cursor-pointer flex items-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" />
            Fly Inside
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFlyMode((v) => !v)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
            flyMode
              ? 'bg-emerald-500 border-emerald-400 text-slate-950'
              : 'bg-[#0f172a] border-slate-700/80 text-slate-100 hover:bg-slate-800'
          }`}
        >
          <Move3d className="w-4 h-4" />
          <span>{flyMode ? 'Exit Fly-Through' : 'Fly-Through'}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleToggleXR()}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
            xrActive
              ? 'bg-amber-400 border-amber-300 text-slate-950'
              : 'bg-sky-600 border-sky-400/60 text-white hover:bg-sky-500'
          }`}
          title={
            xrSupported.vr || xrSupported.ar
              ? 'Launch immersive WebXR session'
              : 'No WebXR headset detected in this browser — click for status'
          }
        >
          <Glasses className="w-4 h-4" />
          <span>{xrActive ? 'Exit XR' : 'Enter XR'}</span>
        </button>
      </div>

      {/* Contextual Notice (XR unsupported / CSV parse error / Fly-Through keys) */}
      {(flyMode || xrNotice || csvError) && (
        <div className="pointer-events-auto absolute top-28 left-4 z-20 flex flex-col gap-2 max-w-sm">
          {flyMode && (
            <div className="bg-[#0f172a] border border-emerald-500/50 rounded-xl px-3.5 py-2 text-xs text-emerald-100">
              <span className="font-semibold text-emerald-300">Fly-Through Active:</span> Drag to
              look · <span className="font-mono">WASD</span> move ·{' '}
              <span className="font-mono">Q / E</span> down/up ·{' '}
              <span className="font-mono">Shift</span> faster
            </div>
          )}
          {xrNotice && (
            <div className="bg-[#0f172a] border border-amber-500/50 rounded-xl px-3.5 py-2 text-xs text-amber-100 flex items-start justify-between gap-2">
              <span>{xrNotice}</span>
              <button
                type="button"
                onClick={() => setXrNotice(null)}
                className="text-amber-300 hover:text-white cursor-pointer"
                aria-label="Dismiss XR notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {csvError && (
            <div className="bg-[#0f172a] border border-rose-500/60 rounded-xl px-3.5 py-2 text-xs text-rose-100 flex items-start justify-between gap-2">
              <span>{csvError}</span>
              <button
                type="button"
                onClick={() => setCsvError(null)}
                className="text-rose-300 hover:text-white cursor-pointer"
                aria-label="Dismiss CSV error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating Legend (bottom-left above dock, crisp high-contrast) */}
      {categoryLegend.length > 0 && !controlsOpen && (
        <div className="pointer-events-none hidden md:flex flex-wrap items-center gap-x-3 gap-y-1 absolute bottom-16 left-4 z-10 max-w-md bg-[#0f172a] border border-slate-700/70 rounded-xl px-3 py-1.5">
          {categoryLegend.map((item) => (
            <div key={item.label} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-200">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Crisp Floating Tooltip / Inspector Card on Hover or Selection */}
      {activeEntity && (
        <div className="pointer-events-auto absolute bottom-16 right-4 z-30 w-[330px] max-w-[calc(100%-2rem)] max-h-[55vh] overflow-y-auto bg-[#0f172a] border border-sky-400/50 rounded-xl p-4 shadow-2xl space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-sky-300">
                {activeEntity.kind === 'csv'
                  ? `CSV Point #${activeEntity.point.index + 1}`
                  : activeEntity.kind === 'node'
                    ? `Proof Node · ${activeEntity.node.code}`
                    : `${activeEntity.stage.parentCode} · Stage ${activeEntity.stage.stageShort}`}
              </div>
              <div className="text-base font-semibold text-white leading-snug mt-0.5">
                {activeEntity.kind === 'csv'
                  ? activeEntity.point.label
                  : activeEntity.kind === 'node'
                    ? activeEntity.node.label
                    : activeEntity.stage.stageLabel}
              </div>
            </div>
            {selected && (
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                aria-label="Clear selection"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {activeEntity.kind === 'csv' && (
            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-700/80">
              {dataset.headers.map((h) => (
                <div key={h} className="bg-slate-800/80 rounded-lg px-2.5 py-1.5">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 truncate">
                    {h}
                  </div>
                  <div className="text-xs font-mono font-semibold text-white truncate">
                    {activeEntity.point.raw[h] || '—'}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeEntity.kind === 'node' && (
            <div className="space-y-2 pt-1 border-t border-slate-700/80 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-600 uppercase text-[10px] font-mono">
                  {activeEntity.node.status}
                </span>
                <span className="text-slate-300">Owner: {activeEntity.node.ownerName}</span>
              </div>
              {activeEntity.node.leanSignature && (
                <div className="font-mono text-[11px] bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-emerald-300 break-words">
                  {activeEntity.node.leanSignature}
                </div>
              )}
              {activeEntity.node.notes && (
                <p className="text-slate-200 leading-relaxed">{activeEntity.node.notes}</p>
              )}
              <div className="pt-1">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">
                  7-Stage Chain of Thought
                </div>
                <div className="flex flex-wrap gap-1">
                  {COT_STAGES.map((st) => {
                    const status: ReasoningStageStatus =
                      activeEntity.node.notebook?.stages?.[st.id]?.status ?? 'empty';
                    return (
                      <span
                        key={st.id}
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-mono ${statusBadgeClass(status)}`}
                        title={`${st.label}: ${status}`}
                      >
                        {st.short}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeEntity.kind === 'cot' && (
            <div className="space-y-2 pt-1 border-t border-slate-700/80 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono uppercase ${statusBadgeClass(
                    activeEntity.stage.status
                  )}`}
                >
                  {activeEntity.stage.status}
                </span>
                <span className="text-slate-300">
                  Updated by {activeEntity.stage.updatedByName}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Node: <span className="text-slate-200 font-medium">{activeEntity.stage.parentLabel}</span>
              </div>
              <p className="text-slate-100 leading-relaxed bg-slate-950/70 border border-slate-800 rounded-lg p-2.5">
                {activeEntity.stage.content}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Spatial Control Dock (keeps center 3D viewport unobstructed) */}
      <div className="pointer-events-auto absolute bottom-3 left-4 right-4 z-20 flex flex-col items-center">
        {controlsOpen && (
          <div className="w-full max-w-5xl mb-2 bg-[#0f172a] border border-slate-700 rounded-2xl p-4 shadow-2xl space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {/* X, Y, Z Axis Dropdowns */}
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-sky-300 uppercase tracking-wide">
                  X Axis
                </span>
                <select
                  value={xCol}
                  onChange={(e) => setXCol(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  {dataset.numericColumns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-emerald-300 uppercase tracking-wide">
                  Y Axis
                </span>
                <select
                  value={yCol}
                  onChange={(e) => setYCol(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  {dataset.numericColumns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-violet-300 uppercase tracking-wide">
                  Z Axis
                </span>
                <select
                  value={zCol}
                  onChange={(e) => setZCol(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  {dataset.numericColumns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wide">
                  Color By
                </span>
                <select
                  value={colorCol}
                  onChange={(e) => setColorCol(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  {dataset.headers.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wide">
                  Size By
                </span>
                <select
                  value={sizeCol}
                  onChange={(e) => setSizeCol(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="uniform">Uniform</option>
                  {dataset.numericColumns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-slate-200">
                  <span className="font-medium text-slate-300">Color Scale</span>
                  <select
                    value={colorScaleMode}
                    onChange={(e) => setColorScaleMode(e.target.value as ColorScaleMode)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                  >
                    <option value="auto">Auto</option>
                    <option value="category">Category</option>
                    <option value="continuous">Gradient</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-200">
                  <span className="font-medium text-slate-300 whitespace-nowrap">
                    Point Size {pointSize.toFixed(1)}×
                  </span>
                  <input
                    type="range"
                    min="0.4"
                    max="2.2"
                    step="0.1"
                    value={pointSize}
                    onChange={(e) => setPointSize(Number(e.target.value))}
                    className="w-24 accent-sky-400"
                  />
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-200">
                  <span className="font-medium text-slate-300 whitespace-nowrap">
                    Plot Scale {plotScale.toFixed(1)}×
                  </span>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={plotScale}
                    onChange={(e) => setPlotScale(Number(e.target.value))}
                    className="w-24 accent-emerald-400"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: 'Gridlines', active: showGrid, toggle: () => setShowGrid((v) => !v) },
                  {
                    label: 'Drop-Lines',
                    active: showDropLines,
                    toggle: () => setShowDropLines((v) => !v),
                  },
                  {
                    label: 'Bounding Box',
                    active: showBoundingBox,
                    toggle: () => setShowBoundingBox((v) => !v),
                  },
                  {
                    label: 'CoT Chains',
                    active: showCotChains,
                    toggle: () => setShowCotChains((v) => !v),
                  },
                ].map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={t.toggle}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      t.active
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Compact Bottom Pill Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 bg-[#0f172a] border border-slate-700 rounded-xl px-3 py-1.5 shadow-xl">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-sky-300" />
            <span>Upload CSV</span>
          </button>

          <button
            type="button"
            onClick={handleResetSample}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample</span>
          </button>

          <span className="hidden sm:inline text-xs text-slate-400 px-2 border-x border-slate-700 max-w-[200px] truncate">
            {dataset.name} · {dataset.rows.length} pts
          </span>

          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              controlsOpen
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-sky-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Spatial Controls</span>
            {controlsOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
