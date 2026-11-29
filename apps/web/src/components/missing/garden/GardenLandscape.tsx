"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { GardenPhase } from "./expo-environment";

function FountainRipple({ still }: { still: boolean }) {
  const ring=useRef<THREE.Mesh>(null);
  useFrame(({clock})=>{if(ring.current&&!still){const t=(clock.elapsedTime*.3)%1;ring.current.scale.setScalar(.55+t*.65);(ring.current.material as THREE.MeshBasicMaterial).opacity=(1-t)*.4;}});
  return <mesh ref={ring} position={[0,.87,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.15,1.18,32]}/><meshBasicMaterial color="#d8f2e9" transparent opacity={.25} depthWrite={false}/></mesh>;
}

/** Decorative scenery shares geometry and never participates in picking. */
export function GardenLandscape({ phase, still }: { phase: GardenPhase; still: boolean }) {
  const blades = useRef<THREE.Group>(null), beam = useRef<THREE.Group>(null), clouds = useRef<THREE.Group>(null), grass = useRef<THREE.InstancedMesh>(null);
  const wind = useRef({ value: 0 });
  const grassMaterial = useMemo(() => {
    const material = new THREE.MeshStandardMaterial({ color: "#8fab73", roughness: 1, side: THREE.DoubleSide });
    material.onBeforeCompile = shader => {
      shader.uniforms.gardenWind = wind.current;
      shader.vertexShader = 'uniform float gardenWind;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(gardenWind + instanceMatrix[3].x * .34 + instanceMatrix[3].z * .21) * position.y * .13;');
    };
    return material;
  }, []);
  const grassGeometry = useMemo(() => { const geometry=new THREE.BufferGeometry(); geometry.setAttribute("position",new THREE.Float32BufferAttribute([-.04,0,0,.04,0,0,.015,.55,0],3)); geometry.computeVertexNormals(); return geometry; }, []);
  useEffect(() => () => { grassMaterial.dispose(); grassGeometry.dispose(); }, [grassMaterial, grassGeometry]);
  useLayoutEffect(() => {
    const mesh = grass.current; if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 850; i++) {
      const x = Math.sin(i * 47.71) * 34, z = -2 - ((i * 13.731) % 65);
      const y = -3.7 + 4 * Math.sqrt(Math.max(0, 1 - (x / 75) ** 2 - ((z + 15) / 85) ** 2));
      dummy.position.set(x, y, z); dummy.rotation.y = i * 2.4;
      const scale = .55 + (i % 7) * .08; dummy.scale.set(scale, scale, scale); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame((state, dt) => {
    if (still) return;
    if (blades.current) blades.current.rotation.z -= Math.min(dt, .05) * .13;
    if (beam.current) beam.current.rotation.y += Math.min(dt, .05) * .18;
    if (clouds.current) clouds.current.position.x = Math.sin(state.clock.elapsedTime * .018) * 5;
    wind.current.value = state.clock.elapsedTime * .7;
  });
  const evening = phase === "night" || phase === "sunset";
  const december = new Date().getMonth() === 11;
  return <group raycast={() => null}>
    <group ref={clouds} position={[0, 19, -95]}>
      {[[-35,4,0],[0,8,-12],[38,3,1]].map(([x,y,z],i) => <group key={i} position={[x,y,z]} scale={[1.6,1,1]}>{[-3,0,3].map((dx,j)=><mesh key={j} position={[dx,j===1?1:0,0]}><sphereGeometry args={[4,12,8]}/><meshBasicMaterial color="#fff9ef" transparent opacity={phase === "night" ? .12 : .55} depthWrite={false}/></mesh>)}</group>)}
    </group>
    <instancedMesh ref={grass} args={[grassGeometry, grassMaterial, 850]} frustumCulled={false} raycast={() => null}/>
    <group position={[-25,0,-52]}>
      <mesh position={[0,4,0]}><cylinderGeometry args={[1.1,1.8,8,8]}/><meshStandardMaterial color="#eee0c3" roughness={1}/></mesh>
      <mesh position={[0,8.5,0]}><coneGeometry args={[1.7,2,8]}/><meshStandardMaterial color="#ad8265" roughness={1}/></mesh>
      <group ref={blades} position={[0,7,1.45]}>{[0,1,2,3].map(i=><mesh key={i} rotation={[0,0,i*Math.PI/2]} position={[Math.sin(-i*Math.PI/2)*2.5,Math.cos(i*Math.PI/2)*2.5,0]}><boxGeometry args={[.55,4.6,.1]}/><meshStandardMaterial color="#efe4cc" roughness={1}/></mesh>)}<mesh><sphereGeometry args={[.26,10,8]}/><meshStandardMaterial color="#987657"/></mesh></group>
    </group>
    <group position={[28,0,-58]}>
      <mesh position={[0,4,0]}><cylinderGeometry args={[1,1.6,8,12]}/><meshStandardMaterial color="#e9ddc8" roughness={1}/></mesh>
      <mesh position={[0,8.4,0]}><cylinderGeometry args={[1,1,1,12]}/><meshStandardMaterial color="#ffdd9d" emissive="#ffb75d" emissiveIntensity={evening?1:.1}/></mesh>
      <mesh position={[0,9.3,0]}><coneGeometry args={[1.5,1,12]}/><meshStandardMaterial color="#a76e5a"/></mesh>
      <group ref={beam} position={[0,8.5,0]} visible={evening}><mesh position={[9,0,0]} rotation={[0,0,-Math.PI/2]}><coneGeometry args={[2.3,18,16,1,true]}/><meshBasicMaterial color="#ffe3a1" transparent opacity={.1} depthWrite={false} side={THREE.DoubleSide}/></mesh></group>
    </group>
    <group position={[10,.3,-33]}><mesh position={[0,.4,0]}><cylinderGeometry args={[3,3,.8,32]}/><meshStandardMaterial color="#dfd1b9" roughness={.95}/></mesh><mesh position={[0,.83,0]}><cylinderGeometry args={[2.65,2.65,.05,32]}/><meshStandardMaterial color="#85bdbb" roughness={.3} metalness={.05}/></mesh><FountainRipple still={still}/><mesh position={[0,1.1,0]}><cylinderGeometry args={[.35,.55,.6,12]}/><meshStandardMaterial color="#dfd1b9"/></mesh></group>
    {december&&<group position={[-15,.1,-36]}><mesh position={[0,2.1,0]}><coneGeometry args={[1.4,4,10]}/><meshStandardMaterial color="#668f70"/></mesh><mesh position={[0,4.3,0]}><sphereGeometry args={[.16,8,6]}/><meshBasicMaterial color="#ffe2a3"/></mesh>{[[-.8,1.1,.65],[.7,1.4,.7],[-.45,2.2,.65],[.4,2.8,.45]].map(([x,y,z],i)=><mesh key={i} position={[x,y,z]}><sphereGeometry args={[.08,8,6]}/><meshBasicMaterial color="#ffe5a5"/></mesh>)}</group>}
  </group>;
}
