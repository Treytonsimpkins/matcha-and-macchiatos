import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Check, ChevronLeft, ChevronRight, Lock, Pause, Play, RotateCcw } from 'lucide-react';
import {
  KAWAII_CHARACTERS,
  getCharacterByKey,
  getCharacterProgressText,
  isCharacterUnlocked,
} from '../catalog/characters';
import { buildKawaiiAvatar3D, getCharacter3DPalette } from '../three/buildKawaiiAvatar3D';
import type { BuiltAvatar3D } from '../three/buildKawaiiAvatar3D';
import type { AvatarKey, CharacterKey, CharacterUnlockStats } from '../types';

export interface Avatar3DViewerProps {
  characterKey: CharacterKey;
  onSelectCharacter?: (key: CharacterKey) => void;
  unlockStats?: CharacterUnlockStats;
  activeAvatar?: AvatarKey | null;
  onEquipAvatar?: (key: CharacterKey) => Promise<void>;
  compact?: boolean;
  showSwitcher?: boolean;
}

const CAMERA_PRESETS: { id: 'front' | 'side' | 'back' | 'top'; label: string; pos: [number, number, number] }[] = [
  { id: 'front', label: 'Front', pos: [0, 1.45, 4.15] },
  { id: 'side', label: 'Side', pos: [4.05, 1.45, 1.05] },
  { id: 'back', label: 'Back', pos: [0, 1.5, -4.15] },
  { id: 'top', label: 'Top', pos: [0.25, 4.35, 1.9] },
];

const _targetPos = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function Avatar3DViewer({
  characterKey,
  onSelectCharacter,
  unlockStats,
  activeAvatar,
  onEquipAvatar,
  compact = false,
  showSwitcher = true,
}: Avatar3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [autoSpin, setAutoSpin] = useState(true);
  const [equipping, setEquipping] = useState(false);

  const autoSpinRef = useRef(autoSpin);
  autoSpinRef.current = autoSpin;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const builtRef = useRef<BuiltAvatar3D | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraGoalRef = useRef<THREE.Vector3 | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const meta = getCharacterByKey(characterKey) ?? KAWAII_CHARACTERS[0];
  const palette = getCharacter3DPalette(characterKey);
  const unlocked = unlockStats ? isCharacterUnlocked(characterKey, unlockStats) : true;
  const isEquipped = activeAvatar === characterKey;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 320;
    const height = container.clientHeight || 300;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.bg);
    scene.fog = new THREE.Fog(palette.bg, 10, 22);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
    camera.position.set(0.55, 1.48, 4.15);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    // Studio environment reflection
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Soft photography studio 4-point rig for sculpted vinyl sheen & catchlights
    const hemi = new THREE.HemisphereLight(0xf6f9ff, 0xede0cf, 1.05);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e6, 2.15);
    key.position.set(4.2, 5.8, 4.6);
    key.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 16;
      const d = 2.6;
      key.shadow.camera.left = -d;
      key.shadow.camera.right = d;
      key.shadow.camera.top = d;
      key.shadow.camera.bottom = -d;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xfff0e8, 0.72);
    fill.position.set(-4.0, 2.0, 3.8);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xd9ece5, 1.05);
    rim.position.set(-3.8, 3.8, -4.6);
    scene.add(rim);

    // Subtle ground glow floor so fog & backdrop feel cohesive
    const floorMat = new THREE.MeshStandardMaterial({
      color: palette.bg,
      roughness: 0.95,
      metalness: 0,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.245;
    floor.receiveShadow = true;
    scene.add(floor);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.96, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.55;
    controls.maxDistance = 7.6;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.autoRotate = !isSoftwareGl && autoSpinRef.current;
    controls.autoRotateSpeed = 1.65;
    controls.update();
    controlsRef.current = controls;

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let renderBusy = false;
    let renderDirty = false;

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        const now = performance.now();
        const delta = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        renderDirty = false;

        // Smooth camera preset transition
        const goal = cameraGoalRef.current;
        if (goal) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.z, 7, delta);
          if (camera.position.distanceTo(goal) < 0.03) {
            camera.position.copy(goal);
            cameraGoalRef.current = null;
          } else {
            renderDirty = true;
          }
        }

        // Subtle idle bob on the character group (GPU devices)
        if (!isSoftwareGl && builtRef.current && autoSpinRef.current) {
          builtRef.current.characterGroup.position.y = Math.sin(now * 0.0024) * 0.028;
        } else if (builtRef.current) {
          builtRef.current.characterGroup.position.y = 0;
        }

        controls.autoRotate = !isSoftwareGl && autoSpinRef.current && !goal;
        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || (!isSoftwareGl && autoSpinRef.current))) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      cameraGoalRef.current = null;
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', requestRender);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Pre-warm build & initial character
    const built = buildKawaiiAvatar3D(characterKey);
    builtRef.current = built;
    scene.add(built.root);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      if (builtRef.current) {
        scene.remove(builtRef.current.root);
        builtRef.current.dispose();
        builtRef.current = null;
      }
      floor.geometry.dispose();
      floorMat.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  // Swap 3D character mesh & palette smoothly when characterKey changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (builtRef.current) {
      scene.remove(builtRef.current.root);
      builtRef.current.dispose();
      builtRef.current = null;
    }
    const nextPalette = getCharacter3DPalette(characterKey);
    scene.background = new THREE.Color(nextPalette.bg);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.set(nextPalette.bg);
    }
    const nextBuilt = buildKawaiiAvatar3D(characterKey);
    builtRef.current = nextBuilt;
    scene.add(nextBuilt.root);
    requestRenderRef.current?.();
  }, [characterKey]);

  // Kick render loop when autoSpin toggles
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoSpin;
    }
    requestRenderRef.current?.();
  }, [autoSpin]);

  function handlePreset(pos: [number, number, number]) {
    _targetPos.set(pos[0], pos[1], pos[2]);
    cameraGoalRef.current = _targetPos.clone();
    requestRenderRef.current?.();
  }

  function handleCycle(dir: -1 | 1) {
    if (!onSelectCharacter) return;
    const idx = KAWAII_CHARACTERS.findIndex((c) => c.key === characterKey);
    const nextIdx = (idx + dir + KAWAII_CHARACTERS.length) % KAWAII_CHARACTERS.length;
    onSelectCharacter(KAWAII_CHARACTERS[nextIdx].key);
  }

  async function handleEquip() {
    if (!onEquipAvatar || !unlocked || isEquipped) return;
    setEquipping(true);
    try {
      await onEquipAvatar(characterKey);
    } finally {
      setEquipping(false);
    }
  }

  return (
    <div className="rounded-3xl border border-[#E5DEC9] bg-white overflow-hidden shadow-xs flex flex-col">
      {/* Unobstructed 3D 360° Viewport */}
      <div
        className={`relative w-full ${compact ? 'h-[290px] sm:h-[340px]' : 'h-[350px] sm:h-[420px]'}`}
        style={{ backgroundColor: palette.bg }}
      >
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          aria-label={`Interactive 360 degree 3D figurine of ${meta.name}. Drag to rotate and scroll to zoom.`}
        />

        {/* Minimal top-left title badge */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 bg-white/90 border border-[#E5DEC9] rounded-xl px-3 py-1.5 shadow-2xs">
          <p className="font-serif text-sm font-semibold text-[#1F1A17] leading-tight">
            {meta.name}
          </p>
          <p className="text-[10px] text-[#6B625B] mt-0.5">
            360° 3D · Drag to spin, scroll to zoom
          </p>
        </div>

        {/* Left / Right figurine arrows */}
        {showSwitcher && onSelectCharacter && (
          <>
            <button
              type="button"
              onClick={() => handleCycle(-1)}
              aria-label="Previous 3D character"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#E5DEC9] flex items-center justify-center text-[#352E2A] hover:bg-white transition-colors shadow-2xs"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => handleCycle(1)}
              aria-label="Next 3D character"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#E5DEC9] flex items-center justify-center text-[#352E2A] hover:bg-white transition-colors shadow-2xs"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>

      {/* Compact Control Dock below the viewport (zero center occlusion) */}
      <div className="border-t border-[#EAE4D9] bg-[#FCF9F2] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePreset(preset.pos)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white border border-[#E5DEC9] text-[#352E2A] hover:border-[#3F5E3A] hover:text-[#2F482B] transition-colors"
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAutoSpin((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border inline-flex items-center gap-1 transition-colors ${
              autoSpin
                ? 'bg-[#E5ECE1] border-[#BFCBB5] text-[#233720]'
                : 'bg-white border-[#E5DEC9] text-[#352E2A]'
            }`}
          >
            {autoSpin ? <Pause size={11} /> : <Play size={11} />}
            <span>{autoSpin ? 'Spinning' : 'Spin'}</span>
          </button>
          <button
            type="button"
            onClick={() => handlePreset([0.55, 1.48, 4.15])}
            aria-label="Reset camera view"
            className="p-1.5 rounded-lg bg-white border border-[#E5DEC9] text-[#6B625B] hover:text-[#1F1A17] transition-colors"
          >
            <RotateCcw size={13} />
          </button>
        </div>

        {onEquipAvatar && (
          <div>
            {unlocked ? (
              <button
                type="button"
                disabled={isEquipped || equipping}
                onClick={handleEquip}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  isEquipped
                    ? 'bg-[#E5ECE1] text-[#233720] cursor-default'
                    : 'bg-[#3F5E3A] hover:bg-[#2F482B] text-white'
                }`}
              >
                {isEquipped ? (
                  <>
                    <Check size={12} />
                    <span>Equipped</span>
                  </>
                ) : equipping ? (
                  <span>Equipping...</span>
                ) : (
                  <span>Equip {meta.name.split(' ')[0]}</span>
                )}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7C736A] bg-white border border-dashed border-[#D6CEC0] px-2.5 py-1.5 rounded-lg">
                <Lock size={11} />
                <span>
                  {unlockStats ? getCharacterProgressText(meta, unlockStats) : meta.unlockLabel}
                </span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
