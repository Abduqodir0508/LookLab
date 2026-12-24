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
  const targetPos = useRef(new THREE.Vector3(0.35, 1.18, 3.2));
  const animating = useRef(false);

  useEffect(() => {
    const map = {
      front: new THREE.Vector3(0, 1.15, 3.2),
      side: new THREE.Vector3(3.15, 1.15, 0.15),
      back: new THREE.Vector3(0, 1.15, -3.2),
      reset: new THREE.Vector3(0.45, 1.2, 3.2),
    };
    targetPos.current.copy(map[preset] || map.front);
    animating.current = true;
  }, [preset, presetTrigger]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    camera.position.lerp(targetPos.current, Math.min(1, delta * 5.5));
    if (controlsRef.current) {
      controlsRef.current.target.lerp(
        new THREE.Vector3(0, 0.92, 0),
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
  const h = Math.max(140, Math.min(215, Number(heightCm) || 175));
  const w = Math.max(35, Math.min(160, Number(weightKg) || 72));

  const hScale = THREE.MathUtils.clamp(h / 175, 0.82, 1.22);
  const bmi = w / Math.pow(h / 100, 2);
  const wScale = THREE.MathUtils.clamp(0.78 + (bmi - 16) * 0.034, 0.76, 1.38);

  return { hScale, wScale };
}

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
    cloned.traverse((obj) => {
      if (obj.isMesh) {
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
      }
      if (obj.isBone) {
        foundBones[obj.name.toLowerCase()] = obj;
      }
    });

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const targetHeight = 1.78;
    const scale = size.y > 0 ? targetHeight / size.y : 1;

    return {
      scene: cloned,
      normScale: scale,
      offset: new THREE.Vector3(
        -center.x * scale,
        -box.min.y * scale,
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
    <mesh position={[0, 0.9, 0]}>
      <cylinderGeometry args={[0.16, 0.14, 1.5, 24]} />
      <meshStandardMaterial color="#E6DDD0" wireframe />
    </mesh>
  );
}

function StudioPodium({ isDark }) {
  return (
    <group position={[0, -0.04, 0]}>
      <mesh receiveShadow>
        <cylinderGeometry args={[1.05, 1.12, 0.08, 64]} />
        <meshStandardMaterial
          color={isDark ? '#24211E' : '#EAE2D6'}
          roughness={0.55}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.96, 1.0, 64]} />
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
    <div className="relative h-full w-full min-h-[460px] lg:min-h-[600px]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.35, 1.18, 3.2], fov: 38 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[isDark ? '#161412' : '#F2ECE1']} />
        <ambientLight intensity={isDark ? 0.65 : 0.8} />
        <directionalLight
          position={[3.5, 5, 4]}
          intensity={isDark ? 1.25 : 1.35}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-3, 2.5, -2.5]} intensity={0.45} color="#EADAC3" />

        <Environment preset="studio" environmentIntensity={0.42} />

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
          scale={4}
          blur={2.2}
          far={2.5}
        />

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          minDistance={2.1}
          maxDistance={5.0}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2 - 0.04}
          target={[0, 0.92, 0]}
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
