import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCw, Pause, MoveHorizontal, ZoomIn, ZoomOut } from 'lucide-react';
import { GarmentModelType } from '../types/store';
import {
  BlenderGarmentBundle,
  loadBlenderGarmentBundle,
} from '../three/blenderHangerLoader';

interface Realistic360ViewerProps {
  modelType?: GarmentModelType;
  frontImage?: string;
  backImage?: string;
  colorHex?: string;
  colorName?: string;
  alt: string;
  cssFilter?: string;
  compact?: boolean;
  preloadModels?: GarmentModelType[];
}

type CameraPreset = 'front' | 'back';

const CAMERA_RADIUS = 4.55;

const CAMERA_PRESETS: Record<CameraPreset, number> = {
  front: 0,
  back: Math.PI,
};

const HOOK_TOP_Y: Record<GarmentModelType, number> = {
  comprex: 1.148,
  sport: 1.148,
  'top-fenix': 1.215,
  'short-aero': 1.14,
  'calza-fenix': 1.22,
  'buzo-apex': 1.18,
  'musculosa-titan': 1.14,
};

interface ActiveTransition {
  outgoing: THREE.Group | null;
  outgoingBaseY: number;
  outgoingBaseScale: number;
  incoming: THREE.Group;
  incomingBaseY: number;
  incomingBaseScale: number;
  startTime: number;
  duration: number;
}

export const Realistic360Viewer: React.FC<Realistic360ViewerProps> = ({
  modelType = 'comprex',
  colorHex = '#681523',
  compact = false,
  preloadModels,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cableRef = useRef<THREE.Mesh | null>(null);

  // Cache loaded bundles inside this persistent WebGL scene so switching garments is instant & smooth!
  const cacheRef = useRef<Partial<Record<GarmentModelType, BlenderGarmentBundle>>>({});
  const activeBundleRef = useRef<BlenderGarmentBundle | null>(null);
  const activeModelRef = useRef<GarmentModelType | null>(null);
  const baseTransformRef = useRef<Map<THREE.Group, { y: number; scale: number }>>(new Map());
  const transitionRef = useRef<ActiveTransition | null>(null);

  const targetAzimuthRef = useRef<number | null>(null);
  const targetRadiusRef = useRef<number>(CAMERA_RADIUS);
  const swayVelocityRef = useRef<number>(0);

  const [autoRotate, setAutoRotate] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('front');
  const [loading, setLoading] = useState(true);
  const [transitioning, setTransitioning] = useState(false);
  const [zoomedIn, setZoomedIn] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const colorHexRef = useRef(colorHex);
  colorHexRef.current = colorHex;

  // 1. Mount ONE persistent WebGL scene (never tears down when switching 01 -> 02 -> 03!)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 540;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(33, width / height, 0.1, 100);
    camera.position.set(0, 0.0, CAMERA_RADIUS);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCoarsePointer ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    // Floor shadow is already handled by lightweight pre-baked shadowPlane — avoids expensive per-frame shadowMap pass!
    renderer.shadowMap.enabled = false;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.78;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Horizontal-only 360° side-to-side rotation; wheel NEVER hijacks page scroll!
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.enableZoom = false;
    // Allow vertical finger-scroll on mobile while horizontal drag still spins the 3D garment 360°!
    renderer.domElement.style.touchAction = 'pan-y';
    controls.minDistance = 2.6;
    controls.maxDistance = 6.3;
    controls.minPolarAngle = Math.PI / 2;
    controls.maxPolarAngle = Math.PI / 2;
    controls.target.set(0, -0.02, 0);
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.65;

    const onControlStart = () => {
      targetAzimuthRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // Calibrated Luxury Studio Lighting
    scene.add(new THREE.AmbientLight('#f4f7fb', 0.48));

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.75);
    keyLight.position.set(2.8, 3.6, 4.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#dce8f8', 0.85);
    fillLight.position.set(-3.4, 1.8, 3.2);
    scene.add(fillLight);

    const backKey = new THREE.DirectionalLight('#ffffff', 1.45);
    backKey.position.set(-2.2, 3.0, -4.2);
    scene.add(backKey);

    const subtleRimL = new THREE.DirectionalLight('#bfeaff', 0.85);
    subtleRimL.position.set(-3.4, 1.9, -2.8);
    scene.add(subtleRimL);

    const subtleRimR = new THREE.DirectionalLight('#bde8ff', 0.85);
    subtleRimR.position.set(3.4, 1.9, -2.8);
    scene.add(subtleRimR);

    // Chrome suspension wire
    const cableGeom = new THREE.CylinderGeometry(0.0052, 0.0052, 1.8, 16);
    const cableMat = new THREE.MeshStandardMaterial({
      color: '#e2e9f2',
      roughness: 0.16,
      metalness: 0.96,
    });
    const cableMesh = new THREE.Mesh(cableGeom, cableMat);
    cableMesh.position.set(0, 1.148 + 0.9, 0);
    scene.add(cableMesh);
    cableRef.current = cableMesh;

    // Soft boutique floor shadow
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
    sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
    sGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.14)');
    sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeom = new THREE.PlaneGeometry(1.75, 0.85);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeom, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.18;
    scene.add(shadowPlane);

    let animId = 0;
    let isVisible = true;
    let prevAzimuth = controls.getAzimuthalAngle();
    let swayAngle = 0;

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const animate = () => {
      if (!isVisible) {
        animId = 0;
        return;
      }
      animId = requestAnimationFrame(animate);

      if (targetAzimuthRef.current !== null) {
        const currentAz = controls.getAzimuthalAngle();
        const radius = camera.position.distanceTo(controls.target);
        let diff = targetAzimuthRef.current - currentAz;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        if (Math.abs(diff) < 0.008) {
          const finalAz = targetAzimuthRef.current;
          camera.position.x = Math.sin(finalAz) * radius;
          camera.position.z = Math.cos(finalAz) * radius;
          targetAzimuthRef.current = null;
        } else {
          const nextAz = currentAz + diff * 0.1;
          camera.position.x = Math.sin(nextAz) * radius;
          camera.position.z = Math.cos(nextAz) * radius;
        }
      }

      const currentDist = camera.position.distanceTo(controls.target);
      const distDiff = targetRadiusRef.current - currentDist;
      if (Math.abs(distDiff) > 0.01) {
        const nextDist = currentDist + distDiff * 0.12;
        const az = controls.getAzimuthalAngle();
        camera.position.x = Math.sin(az) * nextDist;
        camera.position.z = Math.cos(az) * nextDist;
      }

      controls.autoRotate = autoRotateRef.current;
      controls.update();

      // Gentle physical pendulum sway
      const curAz = controls.getAzimuthalAngle();
      let dAz = curAz - prevAzimuth;
      while (dAz > Math.PI) dAz -= Math.PI * 2;
      while (dAz < -Math.PI) dAz += Math.PI * 2;
      prevAzimuth = curAz;

      swayVelocityRef.current += dAz * 0.22 - swayAngle * 0.12;
      swayVelocityRef.current *= 0.84;
      swayAngle = THREE.MathUtils.clamp(swayAngle + swayVelocityRef.current, -0.055, 0.055);

      // Run smooth 3D garment swap choreography (glide out + kinetic spin-drop in!)
      const tr = transitionRef.current;
      if (tr) {
        const elapsed = performance.now() - tr.startTime;
        const raw = Math.min(1, elapsed / tr.duration);

        // First 44%: outgoing garment lifts smoothly, spins & exits cleanly (zero overlap!)
        if (tr.outgoing) {
          const outT = Math.min(1, raw / 0.44);
          const eo = easeInOutCubic(outT);
          tr.outgoing.position.y = tr.outgoingBaseY + eo * 0.55;
          tr.outgoing.rotation.y = eo * 1.1;
          tr.outgoing.scale.setScalar(tr.outgoingBaseScale * (1 - eo * 0.45));
          if (outT >= 1) {
            tr.outgoing.visible = false;
          }
        }

        // 44% -> 100%: incoming garment drops smoothly into frame with graceful spin settle
        const inRaw = Math.max(0, Math.min(1, (raw - 0.44) / 0.56));
        if (inRaw > 0) {
          tr.incoming.visible = true;
          const ei = easeOutCubic(inRaw);
          tr.incoming.position.y = tr.incomingBaseY + (1 - ei) * 0.48;
          tr.incoming.rotation.y = -(1 - ei) * 0.95;
          tr.incoming.scale.setScalar(tr.incomingBaseScale * (0.76 + 0.24 * ei));
          tr.incoming.rotation.z = swayAngle;
        }

        if (raw >= 1) {
          if (tr.outgoing) {
            tr.outgoing.visible = false;
            tr.outgoing.position.y = tr.outgoingBaseY;
            tr.outgoing.rotation.y = 0;
            tr.outgoing.scale.setScalar(tr.outgoingBaseScale);
          }
          tr.incoming.visible = true;
          tr.incoming.position.y = tr.incomingBaseY;
          tr.incoming.rotation.y = 0;
          tr.incoming.scale.setScalar(tr.incomingBaseScale);
          transitionRef.current = null;
        }
      } else if (activeBundleRef.current) {
        activeBundleRef.current.pivotGroup.rotation.z = swayAngle;
      }

      renderer.render(scene, camera);
    };
    animate();

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        isVisible = visible;
        if (visible && !animId) {
          animate();
        }
      },
      { rootMargin: '120px' }
    );
    intersectionObserver.observe(container);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    return () => {
      isVisible = false;
      if (animId) cancelAnimationFrame(animId);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      Object.values(cacheRef.current).forEach((b) => b?.dispose());
      cacheRef.current = {};
      activeBundleRef.current = null;
      activeModelRef.current = null;
      transitionRef.current = null;
      sceneRef.current = null;
      envRT.dispose();
      cableGeom.dispose();
      cableMat.dispose();
      shadowGeom.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      renderer.dispose();
    };
  }, []);

  // 2. Background-preload sibling showcase models so scroll transitions have ZERO loading lag!
  useEffect(() => {
    if (!preloadModels || preloadModels.length === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      preloadModels.forEach((m) => {
        if (cacheRef.current[m] || m === activeModelRef.current) return;
        loadBlenderGarmentBundle(m, colorHexRef.current)
          .then((bundle) => {
            if (cancelled || !sceneRef.current) {
              bundle.dispose();
              return;
            }
            if (cacheRef.current[m]) {
              bundle.dispose();
              return;
            }
            baseTransformRef.current.set(bundle.pivotGroup, {
              y: bundle.pivotGroup.position.y,
              scale: bundle.pivotGroup.scale.x,
            });
            bundle.pivotGroup.visible = false;
            sceneRef.current.add(bundle.pivotGroup);
            cacheRef.current[m] = bundle;
          })
          .catch(() => {
            // ignore background preload errors
          });
      });
    }, 650);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [preloadModels]);

  // 3. Smoothly swap garments inside the persistent scene whenever modelType changes!
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    let cancelled = false;

    const activateBundle = (bundle: BlenderGarmentBundle, isFirstLoad: boolean) => {
      bundle.updateColor(colorHexRef.current);

      const baseIn = baseTransformRef.current.get(bundle.pivotGroup) || {
        y: bundle.pivotGroup.position.y,
        scale: bundle.pivotGroup.scale.x,
      };
      baseTransformRef.current.set(bundle.pivotGroup, baseIn);

      if (cableRef.current) {
        const hookTopY = HOOK_TOP_Y[modelType] ?? 1.148;
        cableRef.current.position.y = hookTopY + 0.9;
      }

      const prevBundle = activeBundleRef.current;
      activeBundleRef.current = bundle;
      activeModelRef.current = modelType;

      if (isFirstLoad || !prevBundle || prevBundle === bundle) {
        bundle.pivotGroup.visible = true;
        bundle.pivotGroup.position.y = baseIn.y;
        bundle.pivotGroup.rotation.y = 0;
        bundle.pivotGroup.scale.setScalar(baseIn.scale);
        setLoading(false);
        return;
      }

      // Hide any other previously cached models cleanly
      Object.values(cacheRef.current).forEach((b) => {
        if (b && b !== prevBundle && b !== bundle) {
          b.pivotGroup.visible = false;
        }
      });

      const baseOut = baseTransformRef.current.get(prevBundle.pivotGroup) || {
        y: prevBundle.pivotGroup.position.y,
        scale: prevBundle.pivotGroup.scale.x,
      };

      // Trigger subtle studio transition veil + kinetic pendulum nudge
      setTransitioning(true);
      window.setTimeout(() => setTransitioning(false), 420);
      swayVelocityRef.current = 0.022;

      bundle.pivotGroup.visible = false;
      transitionRef.current = {
        outgoing: prevBundle.pivotGroup,
        outgoingBaseY: baseOut.y,
        outgoingBaseScale: baseOut.scale,
        incoming: bundle.pivotGroup,
        incomingBaseY: baseIn.y,
        incomingBaseScale: baseIn.scale,
        startTime: performance.now(),
        duration: 560,
      };
      setLoading(false);
    };

    const cached = cacheRef.current[modelType];
    if (cached) {
      activateBundle(cached, !activeBundleRef.current);
      return;
    }

    const isFirst = !activeBundleRef.current;
    if (isFirst) setLoading(true);

    loadBlenderGarmentBundle(modelType, colorHexRef.current)
      .then((bundle) => {
        if (cancelled || !sceneRef.current) {
          bundle.dispose();
          return;
        }
        baseTransformRef.current.set(bundle.pivotGroup, {
          y: bundle.pivotGroup.position.y,
          scale: bundle.pivotGroup.scale.x,
        });
        bundle.pivotGroup.visible = false;
        sceneRef.current.add(bundle.pivotGroup);
        cacheRef.current[modelType] = bundle;
        activateBundle(bundle, isFirst);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [modelType]);

  // 4. Live color swatch update
  useEffect(() => {
    if (activeBundleRef.current) {
      activeBundleRef.current.updateColor(colorHex);
    }
  }, [colorHex]);

  const applyPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    setAutoRotate(false);
    targetAzimuthRef.current = CAMERA_PRESETS[preset];
  };

  const toggleZoom = () => {
    setZoomedIn((prev) => {
      const next = !prev;
      targetRadiusRef.current = next ? 3.1 : CAMERA_RADIUS;
      return next;
    });
  };

  return (
    <div
      style={{ background: 'var(--garment-stage-bg)' }}
      className={`relative w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] transition-colors duration-300 ${
        compact
          ? 'h-[340px] sm:h-[450px]'
          : 'h-[38dvh] min-h-[250px] max-h-[340px] sm:h-[44dvh] sm:max-h-[420px] lg:h-[560px] lg:max-h-none'
      }`}
    >
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center text-[11px] text-[var(--text-secondary)] sm:text-xs">
        <span className="flex items-center gap-1.5 font-medium">
          <MoveHorizontal className="h-3.5 w-3.5 text-[#1BB3F5]" />
          <span className="sm:hidden">Girar 360°</span>
          <span className="hidden sm:inline">Arrastrá para girar 360°</span>
        </span>
      </div>

      {/* Subtle atmospheric glow pulse during 3D model swap */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 ${
          transitioning ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(27, 179, 245, 0.14) 0%, transparent 64%)',
        }}
      />

      {loading && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#1BB3F5] border-t-transparent" />
        </div>
      )}

      <div
        ref={containerRef}
        className="h-full w-full cursor-ew-resize"
        aria-label="Prenda 3D simulada en percha"
      />

      <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)]/90 p-1 shadow-xl backdrop-blur-md">
        {(
          [
            ['front', 'Frente'],
            ['back', 'Espalda'],
          ] as [CameraPreset, string][]
        ).map(([preset, text]) => (
          <button
            key={preset}
            type="button"
            onClick={() => applyPreset(preset)}
            className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition ${
              activePreset === preset && !autoRotate
                ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {text}
          </button>
        ))}

        <div className="mx-0.5 h-3.5 w-px bg-[var(--border-subtle)]" />

        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
            autoRotate
              ? 'bg-[#1BB3F5] text-[#050608]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {autoRotate ? <Pause className="h-3 w-3" /> : <RotateCw className="h-3 w-3" />}
          <span>Giro</span>
        </button>

        <button
          type="button"
          onClick={toggleZoom}
          title={zoomedIn ? 'Alejar vista' : 'Acercar detalle'}
          className={`flex items-center justify-center rounded-full p-1.5 text-xs font-medium transition ${
            zoomedIn
              ? 'bg-[#1BB3F5] text-[#050608]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          aria-label={zoomedIn ? 'Alejar' : 'Acercar'}
        >
          {zoomedIn ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
};
