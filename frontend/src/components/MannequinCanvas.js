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

function getMaterialProps(preset, colorHex) {
  const color = colorHex || '#1C1917';
  switch (preset) {
    case 'suede':
      return { color, roughness: 0.92, metalness: 0.04 };
    case 'leather':
      return { color, roughness: 0.36, metalness: 0.14 };
    case 'wool':
      return { color, roughness: 0.85, metalness: 0.03 };
    case 'cotton':
    default:
      return { color, roughness: 0.78, metalness: 0.02 };
  }
}

function CameraRig({ preset, presetTrigger, controlsRef }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(0.4, 1.35, 3.6));
  const animating = useRef(false);

  useEffect(() => {
    const map = {
      front: new THREE.Vector3(0, 1.35, 3.6),
      side: new THREE.Vector3(3.5, 1.35, 0.2),
      back: new THREE.Vector3(0, 1.35, -3.6),
      reset: new THREE.Vector3(0.55, 1.4, 3.55),
    };
    targetPos.current.copy(map[preset] || map.front);
    animating.current = true;
  }, [preset, presetTrigger]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    camera.position.lerp(targetPos.current, Math.min(1, delta * 5.5));
    if (controlsRef.current) {
      controlsRef.current.target.lerp(
        new THREE.Vector3(0, 0.98, 0),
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

function computeBodyScales(gender, heightCm, weightKg) {
  const h = Math.max(140, Math.min(215, Number(heightCm) || 175));
  const w = Math.max(35, Math.min(160, Number(weightKg) || 70));

  const hScale = THREE.MathUtils.clamp(h / 175, 0.8, 1.23);
  const bmi = w / Math.pow(h / 100, 2);

  // Clear visual difference between slim (e.g. 168cm/48kg -> BMI 17 -> ~0.81)
  // and heavier/muscular build (e.g. 168cm/75kg -> BMI 26.6 -> ~1.16)
  const baseWidth = THREE.MathUtils.clamp(0.76 + (bmi - 15.5) * 0.036, 0.76, 1.42);
  const genderFactor = gender === 'female' ? 0.93 : 1.0;

  return {
    hScale,
    wScaleX: baseWidth * genderFactor,
    wScaleZ: baseWidth * (gender === 'female' ? 0.95 : 1.0),
  };
}

function GarmentLayers({ equipped, isWalking }) {
  const garmentGroupRef = useRef();
  const top = equipped?.Tops || null;
  const outerwear = equipped?.Outerwear || null;
  const bottoms = equipped?.Bottoms || null;
  const shoes = equipped?.Shoes || null;

  const isBlazer =
    outerwear &&
    /blazer|pidjak|kostyum|suit|coat/i.test(
      `${outerwear.name} ${outerwear.description || ''}`
    );

  const topMat = top ? getMaterialProps(top.material_preset, top.color_hex) : null;
  const outerMat = outerwear
    ? getMaterialProps(outerwear.material_preset, outerwear.color_hex)
    : null;
  const bottomMat = bottoms
    ? getMaterialProps(bottoms.material_preset, bottoms.color_hex)
    : null;
  const shoeMat = shoes
    ? getMaterialProps(shoes.material_preset, shoes.color_hex)
    : null;

  useFrame((state, delta) => {
    if (!garmentGroupRef.current) return;
    if (isWalking) {
      const t = state.clock.getElapsedTime();
      garmentGroupRef.current.rotation.y = Math.sin(t * 5.2) * 0.04;
    } else {
      garmentGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        garmentGroupRef.current.rotation.y,
        0,
        delta * 6
      );
    }
  });

  return (
    <group ref={garmentGroupRef}>
      {/* Tops Layer */}
      {top && (
        <group position={[0, 1.18, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.178, 0.148, 0.48, 28]} />
            <meshStandardMaterial {...topMat} transparent opacity={0.96} />
          </mesh>
          <mesh position={[-0.21, 0.16, 0]} rotation={[0, 0, 0.28]} castShadow>
            <cylinderGeometry args={[0.055, 0.048, 0.18, 16]} />
            <meshStandardMaterial {...topMat} />
          </mesh>
          <mesh position={[0.21, 0.16, 0]} rotation={[0, 0, -0.28]} castShadow>
            <cylinderGeometry args={[0.055, 0.048, 0.18, 16]} />
            <meshStandardMaterial {...topMat} />
          </mesh>
        </group>
      )}

      {/* Outerwear Layer */}
      {outerwear && (
        <group position={[0, 1.17, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.192, 0.164, 0.52, 28]} />
            <meshStandardMaterial {...outerMat} />
          </mesh>
          <mesh position={[0, 0.27, 0]} castShadow>
            <cylinderGeometry args={[0.082, 0.092, isBlazer ? 0.05 : 0.075, 20]} />
            <meshStandardMaterial {...outerMat} />
          </mesh>
          {!isBlazer ? (
            <mesh position={[0, 0.01, 0.178]} castShadow>
              <boxGeometry args={[0.014, 0.48, 0.016]} />
              <meshStandardMaterial color="#C8A97E" metalness={0.8} roughness={0.25} />
            </mesh>
          ) : (
            <>
              <mesh
                position={[-0.048, 0.13, 0.175]}
                rotation={[0, 0, -0.2]}
                castShadow
              >
                <boxGeometry args={[0.045, 0.24, 0.018]} />
                <meshStandardMaterial {...outerMat} />
              </mesh>
              <mesh
                position={[0.048, 0.13, 0.175]}
                rotation={[0, 0, 0.2]}
                castShadow
              >
                <boxGeometry args={[0.045, 0.24, 0.018]} />
                <meshStandardMaterial {...outerMat} />
              </mesh>
            </>
          )}
          <mesh position={[-0.23, 0.02, 0]} rotation={[0, 0, 0.14]} castShadow>
            <cylinderGeometry args={[0.058, 0.044, 0.52, 16]} />
            <meshStandardMaterial {...outerMat} />
          </mesh>
          <mesh position={[0.23, 0.02, 0]} rotation={[0, 0, -0.14]} castShadow>
            <cylinderGeometry args={[0.058, 0.044, 0.52, 16]} />
            <meshStandardMaterial {...outerMat} />
          </mesh>
        </group>
      )}

      {/* Bottoms Layer */}
      {bottoms && (
        <group>
          <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.152, 0.168, 0.18, 24]} />
            <meshStandardMaterial {...bottomMat} />
          </mesh>
          <mesh position={[-0.09, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.076, 0.056, 0.72, 20]} />
            <meshStandardMaterial {...bottomMat} />
          </mesh>
          <mesh position={[0.09, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.076, 0.056, 0.72, 20]} />
            <meshStandardMaterial {...bottomMat} />
          </mesh>
        </group>
      )}

      {/* Shoes Layer */}
      {shoes && (
        <group>
          <group position={[-0.095, 0.05, 0.04]}>
            <mesh scale={[0.95, 0.62, 1.95]} castShadow>
              <sphereGeometry args={[0.056, 18, 18]} />
              <meshStandardMaterial {...shoeMat} />
            </mesh>
            <mesh position={[0, -0.028, 0.01]} castShadow>
              <boxGeometry args={[0.095, 0.022, 0.21]} />
              <meshStandardMaterial color="#EFECE6" roughness={0.5} />
            </mesh>
          </group>
          <group position={[0.095, 0.05, 0.04]}>
            <mesh scale={[0.95, 0.62, 1.95]} castShadow>
              <sphereGeometry args={[0.056, 18, 18]} />
              <meshStandardMaterial {...shoeMat} />
            </mesh>
            <mesh position={[0, -0.028, 0.01]} castShadow>
              <boxGeometry args={[0.095, 0.022, 0.21]} />
              <meshStandardMaterial color="#EFECE6" roughness={0.5} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}

function UploadedFBXMannequin({ gender, heightCm, weightKg, isWalking, equipped }) {
  const fbxRaw = useLoader(FBXLoader, '/models/mannequin_male.fbx');
  const rootRef = useRef();
  const modelWrapRef = useRef();

  const { scene, normScale, offset, bones } = useMemo(() => {
    const cloned = fbxRaw.clone(true);

    const matteWhite = new THREE.MeshStandardMaterial({
      color: '#F4F1EC',
      roughness: 0.42,
      metalness: 0.05,
    });

    const foundBones = {};
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.material = matteWhite;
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

    const targetHeight = 1.75;
    const scale = size.y > 0 ? targetHeight / size.y : 1;

    return {
      scene: cloned,
      normScale: scale,
      offset: new THREE.Vector3(-center.x * scale, -box.min.y * scale, -center.z * scale),
      bones: foundBones,
    };
  }, [fbxRaw]);

  const { actions, names } = useAnimations(fbxRaw.animations || [], modelWrapRef);

  useEffect(() => {
    if (!names || names.length === 0) return;
    const firstClip = actions[names[0]];
    if (!firstClip) return;
    if (isWalking) {
      firstClip.reset().fadeIn(0.25).play();
    } else {
      firstClip.fadeOut(0.25);
    }
  }, [isWalking, actions, names]);

  const { hScale, wScaleX, wScaleZ } = useMemo(
    () => computeBodyScales(gender, heightCm, weightKg),
    [gender, heightCm, weightKg]
  );

  useFrame((state, delta) => {
    if (!rootRef.current) return;

    // Smoothly morph height & weight proportions while keeping feet on podium (y = 0)
    rootRef.current.scale.x = THREE.MathUtils.lerp(
      rootRef.current.scale.x,
      wScaleX,
      delta * 8
    );
    rootRef.current.scale.y = THREE.MathUtils.lerp(
      rootRef.current.scale.y,
      hScale,
      delta * 8
    );
    rootRef.current.scale.z = THREE.MathUtils.lerp(
      rootRef.current.scale.z,
      wScaleZ,
      delta * 8
    );

    const hasEmbeddedAnim = names && names.length > 0;
    const t = state.clock.getElapsedTime();
    const speed = 5.2;

    if (isWalking) {
      rootRef.current.position.y = Math.abs(Math.sin(t * speed)) * 0.025;
      if (!hasEmbeddedAnim) {
        rootRef.current.rotation.y = Math.sin(t * speed) * 0.05;
        // Animate skeletal bones if present in FBX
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
      <GarmentLayers equipped={equipped} isWalking={isWalking} />
    </group>
  );
}

function ProceduralFallbackMannequin({ gender, heightCm, weightKg, isWalking, equipped }) {
  const rootRef = useRef();
  const { hScale, wScaleX, wScaleZ } = useMemo(
    () => computeBodyScales(gender, heightCm, weightKg),
    [gender, heightCm, weightKg]
  );

  useFrame((state, delta) => {
    if (!rootRef.current) return;
    rootRef.current.scale.set(wScaleX, hScale, wScaleZ);
    if (isWalking) {
      const t = state.clock.getElapsedTime();
      rootRef.current.position.y = Math.abs(Math.sin(t * 5.2)) * 0.025;
      rootRef.current.rotation.y = Math.sin(t * 5.2) * 0.05;
    } else {
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        0,
        delta * 8
      );
    }
  });

  return (
    <group ref={rootRef}>
      <mesh position={[0, 1.05, 0]} castShadow>
        <capsuleGeometry args={[0.16, 0.55, 16, 24]} />
        <meshStandardMaterial color="#F4F1EC" roughness={0.42} />
      </mesh>
      <mesh position={[0, 1.62, 0]} castShadow>
        <sphereGeometry args={[0.1, 24, 24]} />
        <meshStandardMaterial color="#F4F1EC" roughness={0.42} />
      </mesh>
      <GarmentLayers equipped={equipped} isWalking={isWalking} />
    </group>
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
  gender,
  heightCm,
  weightKg,
  isWalking,
  equipped,
  cameraPreset,
  presetTrigger,
  isDark,
}) {
  const controlsRef = useRef();

  const fallbackFigure = (
    <ProceduralFallbackMannequin
      gender={gender}
      heightCm={heightCm}
      weightKg={weightKg}
      isWalking={isWalking}
      equipped={equipped}
    />
  );

  return (
    <div className="relative h-full w-full min-h-[460px] lg:min-h-[600px]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.4, 1.35, 3.6], fov: 38 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[isDark ? '#161412' : '#F2ECE1']} />
        <ambientLight intensity={isDark ? 0.58 : 0.75} />
        <directionalLight
          position={[3.5, 5, 4]}
          intensity={isDark ? 1.25 : 1.35}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-3, 2.5, -2.5]} intensity={0.45} color="#EADAC3" />

        <Environment preset="studio" environmentIntensity={0.42} />

        <ModelErrorBoundary fallback={fallbackFigure}>
          <Suspense fallback={fallbackFigure}>
            <UploadedFBXMannequin
              gender={gender}
              heightCm={heightCm}
              weightKg={weightKg}
              isWalking={isWalking}
              equipped={equipped}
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
          minDistance={2.2}
          maxDistance={5.2}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2 - 0.04}
          target={[0, 0.98, 0]}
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
