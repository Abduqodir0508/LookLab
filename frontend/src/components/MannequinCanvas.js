'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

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
  const targetPos = useRef(new THREE.Vector3(0.35, 1.18, 3.15));
  const animating = useRef(false);

  useEffect(() => {
    const map = {
      front: new THREE.Vector3(0, 1.15, 3.15),
      side: new THREE.Vector3(3.1, 1.15, 0.15),
      back: new THREE.Vector3(0, 1.15, -3.15),
      reset: new THREE.Vector3(0.45, 1.2, 3.15),
    };
    targetPos.current.copy(map[preset] || map.front);
    animating.current = true;
  }, [preset, presetTrigger]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    camera.position.lerp(targetPos.current, Math.min(1, delta * 5.5));
    if (controlsRef.current) {
      controlsRef.current.target.lerp(
        new THREE.Vector3(0, 0.95, 0),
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

function AthleticMannequin({ gender, heightCm, weightKg, isWalking, equipped }) {
  const rootRef = useRef();
  const torsoRef = useRef();
  const headRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const leftForearmRef = useRef();
  const rightForearmRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const leftShinRef = useRef();
  const rightShinRef = useRef();

  const dims = useMemo(() => {
    const h = Math.max(140, Math.min(215, Number(heightCm) || 175));
    const w = Math.max(35, Math.min(160, Number(weightKg) || 72));

    const hScale = THREE.MathUtils.clamp(h / 175, 0.84, 1.2);
    const bmi = w / Math.pow(h / 100, 2);
    // Athletic / muscular base with clear morphing from slim (BMI ~17) to fuller/muscular (BMI ~27+)
    const wScale = THREE.MathUtils.clamp(0.82 + (bmi - 17) * 0.032, 0.78, 1.38);

    const isFemale = gender === 'female';
    return {
      hScale,
      wScale,
      // Athletic V-taper proportions
      shoulderHalf: (isFemale ? 0.21 : 0.255) * wScale,
      chestTop: (isFemale ? 0.175 : 0.22) * wScale,
      chestMid: (isFemale ? 0.155 : 0.19) * wScale,
      waistWidth: (isFemale ? 0.122 : 0.155) * wScale,
      hipWidth: (isFemale ? 0.18 : 0.172) * wScale,
      armRadius: (isFemale ? 0.048 : 0.058) * Math.sqrt(wScale),
      forearmRadius: (isFemale ? 0.038 : 0.046) * Math.sqrt(wScale),
      thighRadius: (isFemale ? 0.072 : 0.08) * Math.sqrt(wScale),
      calfRadius: (isFemale ? 0.052 : 0.058) * Math.sqrt(wScale),
    };
  }, [gender, heightCm, weightKg]);

  const mannequinMat = useMemo(
    () => ({
      color: '#F4F1EC',
      roughness: 0.38,
      metalness: 0.04,
    }),
    []
  );

  const jointMat = useMemo(
    () => ({
      color: '#E7E1D8',
      roughness: 0.45,
      metalness: 0.05,
    }),
    []
  );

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
    const t = state.clock.getElapsedTime();
    const speed = 5.4;

    if (isWalking) {
      const swing = Math.sin(t * speed) * 0.42;
      const oppSwing = -swing;
      const bob = Math.abs(Math.sin(t * speed)) * 0.032;

      if (rootRef.current) {
        rootRef.current.position.y = THREE.MathUtils.lerp(
          rootRef.current.position.y,
          bob,
          delta * 10
        );
      }
      if (torsoRef.current) {
        torsoRef.current.rotation.y = Math.sin(t * speed) * 0.06;
        torsoRef.current.rotation.z = Math.cos(t * speed) * 0.02;
      }
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = swing;
        rightLegRef.current.rotation.x = oppSwing;
      }
      if (leftShinRef.current && rightShinRef.current) {
        leftShinRef.current.rotation.x = Math.max(0, -swing * 0.85);
        rightShinRef.current.rotation.x = Math.max(0, -oppSwing * 0.85);
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = oppSwing * 0.72;
        rightArmRef.current.rotation.x = swing * 0.72;
      }
      if (leftForearmRef.current && rightForearmRef.current) {
        leftForearmRef.current.rotation.x = -0.24 + Math.max(0, oppSwing * 0.32);
        rightForearmRef.current.rotation.x = -0.24 + Math.max(0, swing * 0.32);
      }
      if (headRef.current) {
        headRef.current.rotation.y = -Math.sin(t * speed) * 0.03;
      }
    } else {
      const lerpVal = Math.min(1, delta * 7);
      if (rootRef.current) {
        rootRef.current.position.y = THREE.MathUtils.lerp(
          rootRef.current.position.y,
          0,
          lerpVal
        );
      }
      if (torsoRef.current) {
        torsoRef.current.rotation.y = THREE.MathUtils.lerp(
          torsoRef.current.rotation.y,
          0,
          lerpVal
        );
        torsoRef.current.rotation.z = THREE.MathUtils.lerp(
          torsoRef.current.rotation.z,
          0,
          lerpVal
        );
      }
      [
        leftLegRef,
        rightLegRef,
        leftShinRef,
        rightShinRef,
        leftArmRef,
        rightArmRef,
      ].forEach((ref) => {
        if (ref.current) {
          ref.current.rotation.x = THREE.MathUtils.lerp(
            ref.current.rotation.x,
            0,
            lerpVal
          );
        }
      });
      if (leftForearmRef.current && rightForearmRef.current) {
        leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(
          leftForearmRef.current.rotation.x,
          -0.08,
          lerpVal
        );
        rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(
          rightForearmRef.current.rotation.x,
          -0.08,
          lerpVal
        );
      }
      if (headRef.current) {
        headRef.current.rotation.y = THREE.MathUtils.lerp(
          headRef.current.rotation.y,
          0,
          lerpVal
        );
      }
    }
  });

  const hipX = dims.hipWidth * 0.54;

  return (
    <group ref={rootRef} scale={[1, dims.hScale, 1]}>
      {/* Pelvis / Hips (feet rest cleanly at y = 0) */}
      <group position={[0, 0.94, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry
            args={[dims.waistWidth * 0.94, dims.hipWidth, 0.22, 28]}
          />
          <meshStandardMaterial {...(bottomMat || mannequinMat)} />
        </mesh>

        {/* Torso + Upper Body */}
        <group ref={torsoRef} position={[0, 0.11, 0]}>
          {/* Athletic Lower -> Upper Torso */}
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <cylinderGeometry
              args={[dims.chestMid, dims.waistWidth * 0.94, 0.28, 28]}
            />
            <meshStandardMaterial {...mannequinMat} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
            <cylinderGeometry
              args={[dims.chestTop, dims.chestMid, 0.24, 28]}
            />
            <meshStandardMaterial {...mannequinMat} />
          </mesh>

          {/* Top Garment Layer */}
          {top && (
            <group>
              <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
                <cylinderGeometry
                  args={[
                    dims.chestTop * 1.045,
                    dims.waistWidth * 0.99,
                    0.51,
                    28,
                  ]}
                />
                <meshStandardMaterial {...topMat} />
              </mesh>
            </group>
          )}

          {/* Outerwear Layer (Olimpiyka Zip Jacket or Suit Blazer) */}
          {outerwear && (
            <group>
              <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
                <cylinderGeometry
                  args={[
                    dims.chestTop * 1.095,
                    dims.waistWidth * 1.06,
                    0.55,
                    28,
                  ]}
                />
                <meshStandardMaterial {...outerMat} />
              </mesh>
              <mesh position={[0, 0.53, 0]} castShadow>
                <cylinderGeometry
                  args={[0.085, 0.095, isBlazer ? 0.05 : 0.075, 22]}
                />
                <meshStandardMaterial {...outerMat} />
              </mesh>
              {!isBlazer ? (
                <mesh position={[0, 0.24, dims.chestTop * 0.92]} castShadow>
                  <boxGeometry args={[0.014, 0.49, 0.016]} />
                  <meshStandardMaterial
                    color="#C8A97E"
                    metalness={0.8}
                    roughness={0.25}
                  />
                </mesh>
              ) : (
                <>
                  <mesh
                    position={[-0.048, 0.38, dims.chestTop * 0.88]}
                    rotation={[0, 0, -0.22]}
                    castShadow
                  >
                    <boxGeometry args={[0.048, 0.25, 0.018]} />
                    <meshStandardMaterial {...outerMat} />
                  </mesh>
                  <mesh
                    position={[0.048, 0.38, dims.chestTop * 0.88]}
                    rotation={[0, 0, 0.22]}
                    castShadow
                  >
                    <boxGeometry args={[0.048, 0.25, 0.018]} />
                    <meshStandardMaterial {...outerMat} />
                  </mesh>
                </>
              )}
            </group>
          )}

          {/* Neck & Sculpted Head */}
          <group ref={headRef} position={[0, 0.5, 0]}>
            <mesh position={[0, 0.055, 0]} castShadow>
              <cylinderGeometry args={[0.056, 0.068, 0.13, 20]} />
              <meshStandardMaterial {...mannequinMat} />
            </mesh>
            <mesh position={[0, 0.2, 0]} scale={[0.88, 1.1, 0.96]} castShadow>
              <sphereGeometry args={[0.108, 32, 32]} />
              <meshStandardMaterial {...mannequinMat} />
            </mesh>
          </group>

          {/* Left Arm */}
          <group
            ref={leftArmRef}
            position={[-dims.shoulderHalf, 0.45, 0]}
            rotation={[0, 0, 0.09]}
          >
            <mesh castShadow>
              <sphereGeometry args={[dims.armRadius * 1.16, 20, 20]} />
              <meshStandardMaterial {...(outerMat || topMat || jointMat)} />
            </mesh>
            <mesh position={[0, -0.145, 0]} castShadow>
              <cylinderGeometry
                args={[dims.armRadius, dims.armRadius * 0.86, 0.29, 20]}
              />
              <meshStandardMaterial {...(outerMat || topMat || mannequinMat)} />
            </mesh>
            <group
              ref={leftForearmRef}
              position={[0, -0.29, 0]}
              rotation={[-0.08, 0, 0]}
            >
              <mesh castShadow>
                <sphereGeometry args={[dims.armRadius * 0.88, 18, 18]} />
                <meshStandardMaterial {...(outerMat || jointMat)} />
              </mesh>
              <mesh position={[0, -0.135, 0]} castShadow>
                <cylinderGeometry
                  args={[dims.forearmRadius, dims.forearmRadius * 0.76, 0.27, 20]}
                />
                <meshStandardMaterial {...(outerMat || mannequinMat)} />
              </mesh>
              <mesh
                position={[0, -0.29, 0]}
                scale={[0.8, 1.2, 0.6]}
                castShadow
              >
                <sphereGeometry args={[dims.forearmRadius * 0.85, 16, 16]} />
                <meshStandardMaterial {...mannequinMat} />
              </mesh>
            </group>
          </group>

          {/* Right Arm */}
          <group
            ref={rightArmRef}
            position={[dims.shoulderHalf, 0.45, 0]}
            rotation={[0, 0, -0.09]}
          >
            <mesh castShadow>
              <sphereGeometry args={[dims.armRadius * 1.16, 20, 20]} />
              <meshStandardMaterial {...(outerMat || topMat || jointMat)} />
            </mesh>
            <mesh position={[0, -0.145, 0]} castShadow>
              <cylinderGeometry
                args={[dims.armRadius, dims.armRadius * 0.86, 0.29, 20]}
              />
              <meshStandardMaterial {...(outerMat || topMat || mannequinMat)} />
            </mesh>
            <group
              ref={rightForearmRef}
              position={[0, -0.29, 0]}
              rotation={[-0.08, 0, 0]}
            >
              <mesh castShadow>
                <sphereGeometry args={[dims.armRadius * 0.88, 18, 18]} />
                <meshStandardMaterial {...(outerMat || jointMat)} />
              </mesh>
              <mesh position={[0, -0.135, 0]} castShadow>
                <cylinderGeometry
                  args={[dims.forearmRadius, dims.forearmRadius * 0.76, 0.27, 20]}
                />
                <meshStandardMaterial {...(outerMat || mannequinMat)} />
              </mesh>
              <mesh
                position={[0, -0.29, 0]}
                scale={[0.8, 1.2, 0.6]}
                castShadow
              >
                <sphereGeometry args={[dims.forearmRadius * 0.85, 16, 16]} />
                <meshStandardMaterial {...mannequinMat} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-hipX, -0.08, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[dims.thighRadius * 1.02, 20, 20]} />
            <meshStandardMaterial {...(bottomMat || jointMat)} />
          </mesh>
          <mesh position={[0, -0.215, 0]} castShadow>
            <cylinderGeometry
              args={[
                dims.thighRadius * (bottoms ? 1.08 : 1),
                dims.thighRadius * (bottoms ? 0.92 : 0.78),
                0.43,
                22,
              ]}
            />
            <meshStandardMaterial {...(bottomMat || mannequinMat)} />
          </mesh>
          <group ref={leftShinRef} position={[0, -0.43, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[dims.calfRadius * 1.05, 18, 18]} />
              <meshStandardMaterial {...(bottomMat || jointMat)} />
            </mesh>
            <mesh position={[0, -0.205, 0]} castShadow>
              <cylinderGeometry
                args={[
                  dims.calfRadius * (bottoms ? 1.05 : 0.96),
                  dims.calfRadius * (bottoms ? 0.92 : 0.68),
                  0.41,
                  22,
                ]}
              />
              <meshStandardMaterial {...(bottomMat || mannequinMat)} />
            </mesh>
            <group position={[0, -0.425, 0.035]}>
              <mesh scale={[0.92, 0.65, 1.95]} castShadow>
                <sphereGeometry
                  args={[dims.calfRadius * (shoes ? 1.02 : 0.78), 18, 18]}
                />
                <meshStandardMaterial {...(shoeMat || mannequinMat)} />
              </mesh>
              {shoes && (
                <mesh position={[0, -0.032, 0.01]} castShadow>
                  <boxGeometry args={[0.1, 0.024, 0.22]} />
                  <meshStandardMaterial color="#EFECE6" roughness={0.5} />
                </mesh>
              )}
            </group>
          </group>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[hipX, -0.08, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[dims.thighRadius * 1.02, 20, 20]} />
            <meshStandardMaterial {...(bottomMat || jointMat)} />
          </mesh>
          <mesh position={[0, -0.215, 0]} castShadow>
            <cylinderGeometry
              args={[
                dims.thighRadius * (bottoms ? 1.08 : 1),
                dims.thighRadius * (bottoms ? 0.92 : 0.78),
                0.43,
                22,
              ]}
            />
            <meshStandardMaterial {...(bottomMat || mannequinMat)} />
          </mesh>
          <group ref={rightShinRef} position={[0, -0.43, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[dims.calfRadius * 1.05, 18, 18]} />
              <meshStandardMaterial {...(bottomMat || jointMat)} />
            </mesh>
            <mesh position={[0, -0.205, 0]} castShadow>
              <cylinderGeometry
                args={[
                  dims.calfRadius * (bottoms ? 1.05 : 0.96),
                  dims.calfRadius * (bottoms ? 0.92 : 0.68),
                  0.41,
                  22,
                ]}
              />
              <meshStandardMaterial {...(bottomMat || mannequinMat)} />
            </mesh>
            <group position={[0, -0.425, 0.035]}>
              <mesh scale={[0.92, 0.65, 1.95]} castShadow>
                <sphereGeometry
                  args={[dims.calfRadius * (shoes ? 1.02 : 0.78), 18, 18]}
                />
                <meshStandardMaterial {...(shoeMat || mannequinMat)} />
              </mesh>
              {shoes && (
                <mesh position={[0, -0.032, 0.01]} castShadow>
                  <boxGeometry args={[0.1, 0.024, 0.22]} />
                  <meshStandardMaterial color="#EFECE6" roughness={0.5} />
                </mesh>
              )}
            </group>
          </group>
        </group>
      </group>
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

  return (
    <div className="relative h-full w-full min-h-[460px] lg:min-h-[600px]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.35, 1.18, 3.15], fov: 38 }}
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

        <AthleticMannequin
          gender={gender}
          heightCm={heightCm}
          weightKg={weightKg}
          isWalking={isWalking}
          equipped={equipped}
        />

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
          maxDistance={4.8}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2 - 0.04}
          target={[0, 0.95, 0]}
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
