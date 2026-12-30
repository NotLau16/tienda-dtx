import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { GarmentModelType } from '../types/store';

export interface BlenderGarmentBundle {
  pivotGroup: THREE.Group;
  updateColor: (hex: string) => void;
  dispose: () => void;
}

const HANGER_MODEL_PATHS: Record<GarmentModelType, string> = {
  comprex: '/models/remera-comprex.glb',
  sport: '/models/remera-sport.glb',
  'top-fenix': '/models/top-fenix.glb',
  'short-aero': '/models/short-aero.glb',
  'calza-fenix': '/models/calza-fenix.glb',
  'buzo-apex': '/models/buzo-apex.glb',
  'musculosa-titan': '/models/musculosa-titan.glb',
};

function createDtxDecalTexture(includeWordmark = true): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size / 2, includeWordmark ? size * 0.44 : size * 0.52);
  const scale = includeWordmark ? 4.4 : 4.8;
  ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(-32, -32, 32, 36);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, '#e6eef8');
  grad.addColorStop(0.55, '#a8b7cc');
  grad.addColorStop(0.8, '#ffffff');
  grad.addColorStop(1, '#c3d1e2');

  ctx.fillStyle = grad;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 2.5;

  const drawWingSide = (dir: number) => {
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.quadraticCurveTo(dir * 12, -16, dir * 35, -29);
    ctx.quadraticCurveTo(dir * 18, -7, dir * 4.5, 9.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(dir * 2, 12);
    ctx.quadraticCurveTo(dir * 14, -4, dir * 27, -14);
    ctx.quadraticCurveTo(dir * 14, 4, dir * 3.8, 16.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(dir * 0.8, 18.5);
    ctx.quadraticCurveTo(dir * 10, 7, dir * 19.5, 0);
    ctx.quadraticCurveTo(dir * 8.5, 14, 0, 23.5);
    ctx.closePath();
    ctx.fill();
  };

  drawWingSide(-1);
  drawWingSide(1);

  if (includeWordmark) {
    ctx.font = 'italic 700 26px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = grad;
    ctx.fillText('DTX', 0, 24);
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Calibrates fabric dye for PBR lighting so dark colors (Negro Obsidian, dark slate)
 * stay richly readable with visible folds & rim contrast instead of turning into a black void.
 */
function toRichDyeColor(hex: string, isSeam = false): THREE.Color {
  const c = new THREE.Color(hex);
  const srgb = { r: 0, g: 0, b: 0 };
  c.getRGB(srgb, THREE.SRGBColorSpace);
  const maxC = Math.max(srgb.r, srgb.g, srgb.b);
  const minC = Math.min(srgb.r, srgb.g, srgb.b);
  const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
  const luma = 0.2126 * srgb.r + 0.7152 * srgb.g + 0.0722 * srgb.b;

  // Only neutral dark colors (Negro Obsidian) get calibrated charcoal lift; keep rich Bordó/Navy hues intact!
  if (luma < 0.20 && sat < 0.35) {
    c.set('#1f2532');
  } else {
    c.multiplyScalar(0.82);
  }

  if (isSeam) {
    c.multiplyScalar(0.74);
  }
  return c;
}

function applyFabricFinish(mat: THREE.MeshStandardMaterial, color: THREE.Color) {
  mat.color.copy(color);
  mat.roughness = 0.88;
  mat.metalness = 0.0;
  mat.envMapIntensity = 0.22;
  if (mat instanceof THREE.MeshPhysicalMaterial) {
    // Replace Blender's exported white sheen with subtle fabric-tinted micro-sheen!
    mat.sheen = 0.16;
    mat.sheenRoughness = 0.78;
    mat.sheenColor.copy(color).multiplyScalar(1.35);
    mat.specularIntensity = 0.18;
  }
}

export function loadBlenderGarmentBundle(
  modelType: GarmentModelType,
  initialColorHex: string
): Promise<BlenderGarmentBundle> {
  const loader = new GLTFLoader();
  const glbUrl = `${HANGER_MODEL_PATHS[modelType]}?v=orig53`;

  return new Promise((resolve, reject) => {
    loader.load(
      glbUrl,
      (gltf) => {
        const pivotGroup = new THREE.Group();
        const root = gltf.scene;

        const mainFabricMaterials: THREE.MeshStandardMaterial[] = [];
        const seamFabricMaterials: THREE.MeshStandardMaterial[] = [];
        let mainGarmentMesh: THREE.Mesh | null = null;
        const disposables: Array<{ dispose: () => void }> = [];

        root.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            disposables.push(child.geometry);

            const mats = Array.isArray(child.material) ? child.material : [child.material];

            mats.forEach((m) => {
              if (m instanceof THREE.MeshStandardMaterial) {
                disposables.push(m);
                if (m.name.includes('DTX_Fabric_Seam')) {
                  applyFabricFinish(m, toRichDyeColor(initialColorHex, true));
                  if (!seamFabricMaterials.includes(m)) {
                    seamFabricMaterials.push(m);
                  }
                } else if (m.name.includes('DTX_Fabric')) {
                  applyFabricFinish(m, toRichDyeColor(initialColorHex, false));
                  if (!mainFabricMaterials.includes(m)) {
                    mainFabricMaterials.push(m);
                  }
                } else if (m.name.includes('DTX_Mannequin')) {
                  m.color.set('#1f2430');
                  m.roughness = 0.74;
                  m.metalness = 0.08;
                  m.envMapIntensity = 0.42;
                  if (m instanceof THREE.MeshPhysicalMaterial) {
                    m.sheen = 0.0;
                  }
                } else if (m.name.includes('Chrome')) {
                  m.metalness = 0.96;
                  m.roughness = 0.15;
                  m.envMapIntensity = 1.65;
                } else if (m.name.includes('Wood')) {
                  m.roughness = 0.34;
                  m.envMapIntensity = 0.85;
                }
              }
            });

            const meshName = (child.name || '').toLowerCase();
            if (
              meshName.includes('shirt') ||
              meshName.includes('topfenix') ||
              meshName.includes('shortaero_body') ||
              meshName.includes('calzafenix_body') ||
              meshName.includes('buzoapex_body') ||
              meshName.includes('musculosatitan_body')
            ) {
              mainGarmentMesh = child;
            }
          }
        });

        pivotGroup.add(root);

        // Project crisp metallic silver DTX decals directly onto the garment mesh
        if (mainGarmentMesh) {
          const targetMesh = mainGarmentMesh as THREE.Mesh;
          const bbox = new THREE.Box3().setFromObject(targetMesh);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          bbox.getSize(size);
          bbox.getCenter(center);

          const frontDecalTex = createDtxDecalTexture(true);
          const frontDecalMat = new THREE.MeshStandardMaterial({
            map: frontDecalTex,
            transparent: true,
            depthTest: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            roughness: 0.22,
            metalness: 0.65,
          });
          disposables.push(frontDecalTex, frontDecalMat);

          let chestPos: THREE.Vector3;
          let decalScale = 0.064;
          let decalDepth = 0.14;

          if (modelType === 'top-fenix') {
            chestPos = new THREE.Vector3(
              0.066,
              center.y + size.y * 0.04,
              bbox.max.z - 0.004
            );
            decalScale = 0.050;
            decalDepth = 0.032;
          } else if (modelType === 'short-aero') {
            chestPos = new THREE.Vector3(
              0.108,
              bbox.min.y + size.y * 0.24,
              bbox.max.z - 0.004
            );
            decalScale = 0.054;
            decalDepth = 0.09;
          } else if (modelType === 'calza-fenix') {
            chestPos = new THREE.Vector3(
              0.088,
              bbox.max.y - size.y * 0.16,
              bbox.max.z - 0.004
            );
            decalScale = 0.050;
            decalDepth = 0.08;
          } else if (modelType === 'buzo-apex') {
            chestPos = new THREE.Vector3(
              0.084,
              bbox.max.y - size.y * 0.28,
              bbox.max.z - 0.004
            );
            decalScale = 0.068;
            decalDepth = 0.14;
          } else if (modelType === 'musculosa-titan') {
            chestPos = new THREE.Vector3(
              0.072,
              bbox.max.y - size.y * 0.30,
              bbox.max.z - 0.004
            );
            decalScale = 0.060;
            decalDepth = 0.10;
          } else {
            // Sport & Comprex
            chestPos = new THREE.Vector3(
              0.078,
              bbox.max.y - size.y * 0.26,
              bbox.max.z
            );
            decalScale = 0.065;
            decalDepth = 0.14;
          }

          const frontDecalGeom = new DecalGeometry(
            targetMesh,
            chestPos,
            new THREE.Euler(0, 0, 0),
            new THREE.Vector3(decalScale, decalScale, decalDepth)
          );
          pivotGroup.add(new THREE.Mesh(frontDecalGeom, frontDecalMat));
          disposables.push(frontDecalGeom);

          // Upper-back wing emblem on tops & hoodies
          if (
            modelType === 'sport' ||
            modelType === 'comprex' ||
            modelType === 'buzo-apex' ||
            modelType === 'musculosa-titan'
          ) {
            const backDecalTex = createDtxDecalTexture(false);
            const backDecalMat = frontDecalMat.clone();
            backDecalMat.map = backDecalTex;
            disposables.push(backDecalTex, backDecalMat);

            const backPos = new THREE.Vector3(
              0,
              bbox.max.y - size.y * (modelType === 'buzo-apex' ? 0.24 : 0.16),
              bbox.min.z
            );
            const backDecalGeom = new DecalGeometry(
              targetMesh,
              backPos,
              new THREE.Euler(0, Math.PI, 0),
              new THREE.Vector3(0.048, 0.048, 0.14)
            );
            pivotGroup.add(new THREE.Mesh(backDecalGeom, backDecalMat));
            disposables.push(backDecalGeom);
          }
        }

        // Scale & frame each garment cleanly inside the 3D stage
        let uniformScale = 2.95;
        let yOffset = 0.02;

        switch (modelType) {
          case 'top-fenix':
            uniformScale = 3.55;
            yOffset = -0.14;
            break;
          case 'short-aero':
            uniformScale = 3.25;
            yOffset = -0.06;
            break;
          case 'calza-fenix':
            uniformScale = 2.25;
            yOffset = -0.02;
            break;
          case 'buzo-apex':
            uniformScale = 2.48;
            yOffset = 0.0;
            break;
          case 'musculosa-titan':
            uniformScale = 2.95;
            yOffset = 0.04;
            break;
          default:
            uniformScale = 2.95;
            yOffset = 0.02;
        }

        pivotGroup.scale.setScalar(uniformScale);
        pivotGroup.position.set(0, yOffset, 0);

        resolve({
          pivotGroup,
          updateColor: (hex: string) => {
            const mainCol = toRichDyeColor(hex, false);
            const seamCol = toRichDyeColor(hex, true);
            mainFabricMaterials.forEach((mat) => applyFabricFinish(mat, mainCol));
            seamFabricMaterials.forEach((mat) => applyFabricFinish(mat, seamCol));
          },
          dispose: () => {
            disposables.forEach((d) => d.dispose());
          },
        });
      },
      undefined,
      (err) => reject(err)
    );
  });
}
