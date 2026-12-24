'use client';

import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  OrbitControls,
  useAnimations,
} from '@react-three/drei';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader';

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function CameraRig({ preset, presetTrigger, controlsRef }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(0.25, 1.05, 2.85));
  const animating = useRef(false);

  useEffect(() => {
    const map = {
      front: new THREE.Vector3(0, 1.05, 2.85),
      side: new THREE.Vector3(2.85, 1.05, 0.12),
      back: new THREE.Vector3(0, 1.05, -2.85),
      reset: new THREE.Vector3(0.32, 1.08, 2.85),
    };
    targetPos.current.copy(map[preset] || map.front);
    animating.current = true;
  }, [preset, presetTrigger]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    camera.position.lerp(targetPos.current, Math.min(1, delta * 5.5));
    if (controlsRef.current) {
      controlsRef.current.target.lerp(
        new THREE.Vector3(0, 0.94, 0),
        Math.min(1, delta * 5.5)
      );
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(targetPos.current) < 0.02) {
      animating.current = false;
    }
  });

  return null;
}

function computeBodyScales(heightCm, weightKg) {
  const h = Math.max(140, Math.min(220, Number(heightCm) || 175));
  const w = Math.max(35, Math.min(180, Number(weightKg) || 72));

  const hScale = THREE.MathUtils.clamp(h / 175, 0.82, 1.24);
  const bmi = w / Math.pow(h / 100, 2);
  const wScale = THREE.MathUtils.clamp(0.78 + (bmi - 16) * 0.032, 0.76, 1.36);

  return { hScale, wScale };
}

const BACKDROP_NAME_RE =
  /room|wall|floor|backdrop|studio|plane|ground|stage|environ|sky|bg|camera|light|lamp|cube|box/i;

function MaleFBXMannequin({ heightCm, weightKg, isWalking }) {
  const fbxRaw = useLoader(FBXLoader, '/models/Mannequin_male.fbx');
  const rootRef = useRef();
  const modelWrapRef = useRef();

  const { scene, normScale, offset, bones } = useMemo(() => {
    const cloned = fbxRaw.clone(true);

    const neutralStudioMat = new THREE.MeshStandardMaterial({
      color: '#ECE7DF',
      roughness: 0.44,
      metalness: 0.05,
    });

    const foundBones = {};
    const meshEntries = [];

    // First pass: identify meshes & hide obvious room/backdrop/light objects
    cloned.updateMatrixWorld(true);
    cloned.traverse((obj) => {
      if (obj.isLight || obj.isCamera) {
        obj.visible = false;
        return;
      }
      if (obj.isBone) {
        foundBones[obj.name.toLowerCase()] = obj;
      }
      if (obj.isMesh) {
        if (BACKDROP_NAME_RE.test(obj.name || '')) {
          obj.visible = false;
          return;
        }
        const meshBox = new THREE.Box3().setFromObject(obj);
        const meshSize = new THREE.Vector3();
        meshBox.getSize(meshSize);
        const maxDim = Math.max(meshSize.x, meshSize.y, meshSize.z);
        const minDim = Math.min(meshSize.x, meshSize.y, meshSize.z);
        // Hide flat floor/wall planes (very thin on one axis and huge on another)
        if (maxDim > 0 && minDim / maxDim < 0.025 && maxDim > 10) {
          obj.visible = false;
          return;
        }
        meshEntries.push({ obj, maxDim, meshBox });
      }
    });

    // If there are multiple meshes and one is an outlier backdrop (> 3.5x median), hide it
    if (meshEntries.length > 1) {
      const sortedDims = [...meshEntries]
        .map((m) => m.maxDim)
        .sort((a, b) => a - b);
      const medianDim = sortedDims[Math.floor(sortedDims.length / 2)];
      meshEntries.forEach((entry) => {
        if (medianDim > 0 && entry.maxDim > medianDim * 3.5) {
          entry.obj.visible = false;
        }
      });
    }

    // Apply neutral material when texture is missing & compute bounding box of visible mannequin meshes only
    const mannequinBox = new THREE.Box3();
    let hasVisibleMesh = false;

    cloned.traverse((obj) => {
      if (obj.isMesh && obj.visible) {
        const hasTexture =
          obj.material &&
          (Array.isArray(obj.material)
            ? obj.material.some((m) => m.map)
            : obj.material.map);
        if (!hasTexture) {
          obj.material = neutralStudioMat;
        }
        obj.castShadow = true;
        obj.receiveShadow = true;
        mannequinBox.expandByObject(obj);
        hasVisibleMesh = true;
      }
    });

    if (!hasVisibleMesh) {
      mannequinBox.setFromObject(cloned);
    }

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    mannequinBox.getSize(size);
    mannequinBox.getCenter(center);

    const targetHeight = 1.88;
    const scale = size.y > 0 ? targetHeight / size.y : 1;

    return {
      scene: cloned,
      normScale: scale,
      offset: new THREE.Vector3(
        -center.x * scale,
        -mannequinBox.min.y * scale,
        -center.z * scale
      ),
      bones: foundBones,
    };
  }, [fbxRaw]);

  const { actions, names } = useAnimations(fbxRaw.animations || [], modelWrapRef);

  useEffect(() => {
    if (!names || names.length === 0) return;
    const clip = actions[names[0]];
    if (!clip) return;
    if (isWalking) {
      clip.reset().fadeIn(0.25).play();
    } else {
      clip.fadeOut(0.25);
    }
  }, [isWalking, actions, names]);

  const { hScale, wScale } = useMemo(
    () => computeBodyScales(heightCm, weightKg),
    [heightCm, weightKg]
  );

  useFrame((state, delta) => {
    if (!rootRef.current) return;

    rootRef.current.scale.x = THREE.MathUtils.lerp(
      rootRef.current.scale.x,
      wScale,
      delta * 8
    );
    rootRef.current.scale.y = THREE.MathUtils.lerp(
      rootRef.current.scale.y,
      hScale,
      delta * 8
    );
    rootRef.current.scale.z = THREE.MathUtils.lerp(
      rootRef.current.scale.z,
      wScale,
      delta * 8
    );

    const hasEmbeddedAnim = names && names.length > 0;
    const t = state.clock.getElapsedTime();
    const speed = 5.2;

    if (isWalking) {
      rootRef.current.position.y = Math.abs(Math.sin(t * speed)) * 0.025;
      if (!hasEmbeddedAnim) {
        rootRef.current.rotation.y = Math.sin(t * speed) * 0.05;
        const swing = Math.sin(t * speed) * 0.35;
        Object.entries(bones).forEach(([bName, bone]) => {
          if (bName.includes('leftupleg') || bName.includes('thigh_l')) {
            bone.rotation.x = swing;
          } else if (bName.includes('rightupleg') || bName.includes('thigh_r')) {
            bone.rotation.x = -swing;
          } else if (bName.includes('leftarm') || bName.includes('upperarm_l')) {
            bone.rotation.x = -swing * 0.65;
          } else if (bName.includes('rightarm') || bName.includes('upperarm_r')) {
            bone.rotation.x = swing * 0.65;
          }
        });
      }
    } else {
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        0,
        delta * 8
      );
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        0,
        delta * 8
      );
    }
  });

  return (
    <group ref={rootRef} position={[0, 0, 0]}>
      <group
        ref={modelWrapRef}
        position={[offset.x, offset.y, offset.z]}
        scale={[normScale, normScale, normScale]}
      >
        <primitive object={scene} />
      </group>
    </group>
  );
}

function LoadingPlaceholder() {
  return (
    <mesh position={[0, 0.94, 0]}>
      <cylinderGeometry args={[0.16, 0.14, 1.6, 24]} />
      <meshStandardMaterial color="#E6DDD0" wireframe />
    </mesh>
  );
}

function StudioPodium({ isDark }) {
  return (
    <group position={[0, -0.04, 0]}>
      <mesh receiveShadow>
        <cylinderGeometry args={[0.92, 0.98, 0.08, 64]} />
        <meshStandardMaterial
          color={isDark ? '#24211E' : '#EAE2D6'}
          roughness={0.55}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.84, 0.88, 64]} />
        <meshStandardMaterial color="#C8A97E" metalness={0.65} roughness={0.3} />
      </mesh>
    </group>
  );
}

export default function MannequinCanvas({
  heightCm,
  weightKg,
  isWalking,
  cameraPreset,
  presetTrigger,
  isDark,
}) {
  const controlsRef = useRef();

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.25, 1.05, 2.85], fov: 38 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[isDark ? '#161412' : '#F2ECE1']} />
        <ambientLight intensity={isDark ? 0.65 : 0.82} />
        <directionalLight
          position={[3.2, 5, 3.8]}
          intensity={isDark ? 1.25 : 1.35}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-3, 2.5, -2.5]} intensity={0.45} color="#EADAC3" />

        <Environment preset="studio" environmentIntensity={0.4} />

        <ModelErrorBoundary fallback={<LoadingPlaceholder />}>
          <Suspense fallback={<LoadingPlaceholder />}>
            <MaleFBXMannequin
              heightCm={heightCm}
              weightKg={weightKg}
              isWalking={isWalking}
            />
          </Suspense>
        </ModelErrorBoundary>

        <StudioPodium isDark={isDark} />

        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={isDark ? 0.55 : 0.35}
          scale={3.6}
          blur={2.2}
          far={2.5}
        />

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          minDistance={1.8}
          maxDistance={4.6}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2 - 0.04}
          target={[0, 0.94, 0]}
        />

        <CameraRig
          preset={cameraPreset}
          presetTrigger={presetTrigger}
          controlsRef={controlsRef}
        />
      </Canvas>
    </div>
  );
}
