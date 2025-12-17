import React, { useRef, useState } from 'react';
import { Canvas, useFrame, extend, Object3DNode } from '@react-three/fiber';
import { OrbitControls, Stars, useTexture, Text } from '@react-three/drei';
import * as THREE from 'three';
import { SimulationState } from '../types';

// --- Custom Shader Material for Tidal Visualization ---

const TideShaderMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uMoonPosition: { value: new THREE.Vector3(0, 0, 0) },
    uIntensity: { value: 0.5 },
    uVisible: { value: 1.0 }, // 1.0 = true, 0.0 = false
  },
  vertexShader: `
    uniform float uTime;
    uniform vec3 uMoonPosition;
    uniform float uIntensity;
    
    varying float vElevation;
    varying vec3 vNormal;

    void main() {
      vNormal = normalize(normalMatrix * normal);
      
      // Calculate world position of vertex
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      
      // Direction to moon from this vertex
      vec3 dirToMoon = normalize(uMoonPosition - worldPosition.xyz);
      
      // Calculate world normal
      vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
      
      // Dot product determines alignment with Moon
      // 1.0 = facing moon, -1.0 = opposite moon, 0.0 = perpendicular
      float alignment = dot(worldNormal, dirToMoon);
      
      // Tidal force creates two bulges: one facing moon, one opposite.
      // We use alignment^2 to make both sides positive.
      float tideForce = alignment * alignment; 
      
      // Pass elevation to fragment for coloring
      vElevation = tideForce;

      // Displace vertex along normal
      // Base radius is maintained, we just add the bulge
      float displacement = tideForce * uIntensity * 0.4; 
      
      vec3 newPosition = position + normal * displacement;

      vec4 mvPosition = modelViewMatrix * vec4(newPosition, 1.0);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform float uVisible;
    varying float vElevation;
    varying vec3 vNormal;

    void main() {
      if (uVisible < 0.5) discard;

      // Color Ramp
      // Low Tide (Blue) -> High Tide (Red)
      vec3 colorLow = vec3(0.0, 0.4, 1.0); // Ocean Blue
      vec3 colorHigh = vec3(1.0, 0.2, 0.2); // Alert Red
      
      // Mix based on elevation (vElevation is between 0 and 1)
      float mixFactor = smoothstep(0.2, 0.8, vElevation);
      
      vec3 finalColor = mix(colorLow, colorHigh, mixFactor);
      
      // Add a rim light effect for 3D volume feel
      float rim = 1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0)));
      finalColor += vec3(0.5) * rim * 0.5;

      // Transparency: make low tides more transparent to see the Earth below
      float alpha = 0.3 + (vElevation * 0.4);

      gl_FragColor = vec4(finalColor, alpha);
    }
  `
};

// Register custom material
export class TideMaterial extends THREE.ShaderMaterial {
  constructor() {
    super({
      uniforms: THREE.UniformsUtils.clone(TideShaderMaterial.uniforms),
      vertexShader: TideShaderMaterial.vertexShader,
      fragmentShader: TideShaderMaterial.fragmentShader,
      transparent: true,
      side: THREE.DoubleSide,
    });
  }
}
extend({ TideMaterial });

// Add type definition for the custom element
declare global {
  namespace JSX {
    interface IntrinsicElements {
      tideMaterial: Object3DNode<TideMaterial, typeof TideMaterial>;
    }
  }
}

// --- Components ---

const Moon = ({ distance, angle }: { distance: number; angle: number }) => {
  const moonRef = useRef<THREE.Mesh>(null);
  
  // Calculate position based on angle and distance
  const x = Math.sin(angle) * distance;
  const z = Math.cos(angle) * distance;
  const position = new THREE.Vector3(x, 0, z);

  // Load Moon Texture
  const texture = useTexture('https://upload.wikimedia.org/wikipedia/commons/d/db/Moonmap_from_clementine_data.png');

  useFrame(() => {
    if (moonRef.current) {
      moonRef.current.position.copy(position);
      moonRef.current.rotation.y += 0.005; // Slowly rotate moon
    }
  });

  return (
    <group position={position}>
      <mesh ref={moonRef} castShadow receiveShadow>
        <sphereGeometry args={[0.27, 32, 32]} />
        <meshStandardMaterial map={texture} color="#cccccc" roughness={0.9} />
      </mesh>
      {/* Label */}
      <Text
        position={[0, 0.5, 0]}
        fontSize={0.2}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        Moon
      </Text>
    </group>
  );
};

const EarthSystem = ({ state }: { state: SimulationState }) => {
  const earthRef = useRef<THREE.Mesh>(null);
  const tideMaterialRef = useRef<TideMaterial>(null);
  const earthGroupRef = useRef<THREE.Group>(null);
  
  // Simulation Time
  const [angle, setAngle] = useState(0);

  // Load Earth Texture
  const earthTexture = useTexture('https://upload.wikimedia.org/wikipedia/commons/0/04/Solarsystemscope_texture_2k_earth_daymap.jpg');

  useFrame((_, delta) => {
    if (state.paused) return;

    // Update orbit angle
    const speedFactor = 0.5 * state.speed;
    const newAngle = angle + (speedFactor * delta);
    setAngle(newAngle);

    // Rotate Earth on its axis
    if (earthRef.current) {
      earthRef.current.rotation.y += 0.1 * delta;
    }

    // Update Shader Uniforms
    if (tideMaterialRef.current) {
      // Calculate moon position for shader
      const moonX = Math.sin(newAngle) * state.distance;
      const moonZ = Math.cos(newAngle) * state.distance;
      
      tideMaterialRef.current.uniforms.uMoonPosition.value.set(moonX, 0, moonZ);
      tideMaterialRef.current.uniforms.uIntensity.value = state.tideIntensity;
      tideMaterialRef.current.uniforms.uVisible.value = state.showTides ? 1.0 : 0.0;
      tideMaterialRef.current.uniforms.uTime.value += delta;
    }
  });

  return (
    <group ref={earthGroupRef}>
      {/* Main Solid Earth */}
      <mesh ref={earthRef} castShadow receiveShadow>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial map={earthTexture} roughness={0.6} metalness={0.1} />
      </mesh>

      {/* Tidal "Force Field" Mesh */}
      {state.showTides && (
        <mesh>
          <sphereGeometry args={[1.02, 128, 128]} />
          <tideMaterial ref={tideMaterialRef} />
        </mesh>
      )}

      {/* Moon */}
      <Moon distance={state.distance} angle={angle} />

      {/* Orbit Path Visualizer */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[state.distance - 0.02, state.distance + 0.02, 128]} />
        <meshBasicMaterial color="#ffffff" opacity={0.1} transparent side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

export const TideScene: React.FC<{ state: SimulationState }> = ({ state }) => {
  return (
    <Canvas shadows camera={{ position: [0, 4, 8], fov: 45 }}>
      <color attach="background" args={['#000000']} />
      
      <ambientLight intensity={0.2} />
      <directionalLight 
        position={[10, 5, 5]} 
        intensity={1.5} 
        castShadow 
      />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

      <EarthSystem state={state} />

      <OrbitControls 
        enablePan={true} 
        enableZoom={true} 
        minDistance={3} 
        maxDistance={20}
      />
      
      <gridHelper args={[30, 30, 0x222222, 0x111111]} position={[0, -2, 0]} />
    </Canvas>
  );
};