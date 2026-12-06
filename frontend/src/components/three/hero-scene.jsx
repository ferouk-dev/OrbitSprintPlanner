import { Float } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

import { cn } from '@/lib/utils'

function Particles({ count = 700 }) {
  const ref = useRef(null)

  const positions = useMemo(() => {
    const array = new Float32Array(count * 3)
    for (let index = 0; index < count; index += 1) {
      const radius = 3.1 + Math.random() * 4.4
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      array[index * 3] = radius * Math.sin(phi) * Math.cos(theta)
      array[index * 3 + 1] = radius * Math.cos(phi) * 0.72
      array[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    }
    return array
  }, [count])

  useFrame((state, delta) => {
    if (!ref.current) return
    ref.current.rotation.y += delta * 0.035
    ref.current.rotation.y += state.pointer.x * delta * 0.05
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.032}
        color="#DDD6FE"
        sizeAttenuation
        transparent
        opacity={0.75}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

function Planet() {
  const group = useRef(null)

  useFrame((state, delta) => {
    const node = group.current
    if (!node) return
    node.rotation.y += delta * 0.18
    node.rotation.x = THREE.MathUtils.lerp(node.rotation.x, state.pointer.y * 0.24, 0.04)
    node.rotation.z = THREE.MathUtils.lerp(node.rotation.z, state.pointer.x * 0.16, 0.04)
  })

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[1.5, 64, 64]} />
        <meshStandardMaterial
          color="#170F2B"
          roughness={0.32}
          metalness={0.55}
          emissive="#3B1D6E"
          emissiveIntensity={0.5}
        />
      </mesh>

      <mesh scale={1.012}>
        <sphereGeometry args={[1.52, 48, 48]} />
        <meshBasicMaterial color="#8B5CF6" transparent opacity={0.07} />
      </mesh>

      <mesh rotation={[Math.PI / 2.4, 0.22, 0]}>
        <torusGeometry args={[2.2, 0.011, 16, 200]} />
        <meshBasicMaterial color="#F472B6" transparent opacity={0.6} />
      </mesh>
      <mesh rotation={[Math.PI / 1.78, -0.5, 0.38]}>
        <torusGeometry args={[2.58, 0.006, 16, 220]} />
        <meshBasicMaterial color="#A78BFA" transparent opacity={0.38} />
      </mesh>
      <mesh rotation={[Math.PI / 2.9, 0.9, -0.22]}>
        <torusGeometry args={[1.92, 0.004, 12, 180]} />
        <meshBasicMaterial color="#60A5FA" transparent opacity={0.42} />
      </mesh>

      <Float speed={2} rotationIntensity={0.7} floatIntensity={0.9}>
        <mesh position={[2.35, 0.62, 0.38]}>
          <sphereGeometry args={[0.105, 24, 24]} />
          <meshStandardMaterial color="#F5F3FF" emissive="#A78BFA" emissiveIntensity={1.6} />
        </mesh>
      </Float>

      <Float speed={1.4} rotationIntensity={0.4} floatIntensity={0.6}>
        <mesh position={[-1.9, -1.1, 0.7]}>
          <sphereGeometry args={[0.06, 20, 20]} />
          <meshStandardMaterial color="#FDE68A" emissive="#F472B6" emissiveIntensity={1.2} />
        </mesh>
      </Float>
    </group>
  )
}

export default function HeroScene({ className }) {
  return (
    <div className={cn('absolute inset-0', className)} aria-hidden>
      <Canvas
        dpr={[1, 1.7]}
        camera={{ position: [0, 0.2, 6.3], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearAlpha(0)
        }}
      >
        <ambientLight intensity={0.4} />
        <pointLight position={[4.5, 3, 5]} intensity={32} color="#A78BFA" distance={20} />
        <pointLight position={[-5, -2.5, 3.5]} intensity={20} color="#F472B6" distance={18} />
        <pointLight position={[0, 4.5, -4]} intensity={14} color="#60A5FA" distance={22} />
        <Planet />
        <Particles />
      </Canvas>
    </div>
  )
}
