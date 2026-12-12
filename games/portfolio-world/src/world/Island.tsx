import { useMemo, useRef } from "react";
import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, Vector3 } from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { playerPos } from "./shared";
import { LANDMARKS, SPAWN, doorOf } from "../content";
import { useGame } from "../store";
import { LAMPS, PATCHES, ROCKS, SIGNPOST, STEPS, TREES, islandRadius, type Tree } from "./layout";

function islandShape(extra: number): Shape {
  const shape = new Shape();
  const n = 96;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = islandRadius(a) + extra;
    // Shape y becomes world -z after the -90 degree tilt below, so store -sin to keep angles.
    const x = Math.cos(a) * r;
    const y = -Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return shape;
}

function slab(extra: number, depth: number): ExtrudeGeometry {
  const g = new ExtrudeGeometry(islandShape(extra), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.3,
    bevelSize: 0.5,
    bevelSegments: 2,
    curveSegments: 4,
  });
  g.rotateX(-Math.PI / 2);
  g.computeBoundingBox();
  g.translate(0, -(g.boundingBox?.max.y ?? 0), 0); // top face at y = 0
  g.computeVertexNormals();
  return g;
}

function walkTo(e: ThreeEvent<PointerEvent>) {
  if (e.button !== 0) return;
  e.stopPropagation();
  const { dialogueOpen, setWalkTarget } = useGame.getState();
  if (dialogueOpen) return;
  setWalkTarget({ x: e.point.x, z: e.point.z });
}

function TreeMesh({ t, refFn }: { t: Tree; refFn: (g: Group | null) => void }) {
  return (
    <group ref={refFn} position={[t.x, 0, t.z]} scale={t.scale} rotation={[0, t.turn, 0]}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 1.2, 6]} />
        <meshStandardMaterial color="#5a4334" flatShading transparent />
      </mesh>
      {t.kind === "conifer" ? (
        <>
          <mesh position={[0, 1.6, 0]} castShadow>
            <coneGeometry args={[0.95, 1.7, 7]} />
            <meshStandardMaterial color={t.colour} flatShading transparent />
          </mesh>
          <mesh position={[0, 2.5, 0]} castShadow>
            <coneGeometry args={[0.7, 1.4, 7]} />
            <meshStandardMaterial color={t.colour} flatShading transparent />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 1.9, 0]} castShadow>
          <icosahedronGeometry args={[1.05, 0]} />
          <meshStandardMaterial color={t.colour} flatShading transparent />
        </mesh>
      )}
    </group>
  );
}

function Lamp({ at }: { at: [number, number] }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.08, 2.4, 6]} />
        <meshStandardMaterial color="#2f2b28" />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <boxGeometry args={[0.32, 0.4, 0.32]} />
        <meshStandardMaterial color="#ffcf8a" emissive="#ffb35c" emissiveIntensity={2.2} />
      </mesh>
      <pointLight position={[0, 2.5, 0]} color="#ffb45e" intensity={14} distance={9} decay={2} />
    </group>
  );
}

function Signpost() {
  return (
    <group position={[SIGNPOST[0], 0, SIGNPOST[1]]}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 2.2, 6]} />
        <meshStandardMaterial color="#5a4334" flatShading />
      </mesh>
      {LANDMARKS.map((l, i) => {
        const [dx, dz] = doorOf(l);
        const turn = Math.atan2(dx - SIGNPOST[0], dz - SIGNPOST[1]) - Math.PI / 2;
        return (
          <mesh key={l.id} position={[0, 1.95 - i * 0.32, 0]} rotation={[0, turn, 0]} castShadow>
            <boxGeometry args={[1.1, 0.22, 0.06]} />
            <meshStandardMaterial color={["#c2b293", "#9d9484", "#8b6a45"][i]} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

/** Toward the camera on the ground; matches CAMERA_OFFSET in Player.tsx. */
const TO_CAMERA = new Vector3(1, 0, 1).normalize();

function useTreeFade() {
  const groups = useRef<(Group | null)[]>([]);
  const fade = useRef<number[]>(TREES.map(() => 1));
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 8);
    groups.current.forEach((g, i) => {
      if (!g) return;
      const rx = g.position.x - playerPos.x;
      const rz = g.position.z - playerPos.z;
      const along = rx * TO_CAMERA.x + rz * TO_CAMERA.z;
      const across = Math.abs(rx * TO_CAMERA.z - rz * TO_CAMERA.x);
      const hides = along > 0.2 && along < 6 && across < 1.4 + 0.6 * TREES[i].scale;
      const next = fade.current[i] + ((hides ? 0.22 : 1) - fade.current[i]) * k;
      if (Math.abs(next - fade.current[i]) < 1e-3) return;
      fade.current[i] = next;
      g.traverse((o) => {
        if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) {
          o.material.opacity = next;
          o.material.depthWrite = next > 0.95;
        }
      });
    });
  });
  return (i: number) => (g: Group | null) => {
    groups.current[i] = g;
  };
}

export function Island() {
  const ground = useMemo(() => slab(0, 1.2), []);
  const sand = useMemo(() => slab(1.6, 0.9), []);
  const treeRef = useTreeFade();

  return (
    <group>
      {/* Grass top sits at y = 0. Clicking it walks there. */}
      <mesh geometry={ground} position={[0, 0, 0]} receiveShadow onPointerDown={walkTo}>
        <meshStandardMaterial color="#76814e" flatShading />
      </mesh>
      <mesh geometry={sand} position={[0, -0.32, 0]} receiveShadow>
        <meshStandardMaterial color="#b9a27b" flatShading />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.75, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#3f5d66" roughness={0.35} metalness={0.05} />
      </mesh>

      {PATCHES.map((p, i) => (
        <mesh key={i} position={[p.x, 0.01 + i * 0.0004, p.z]} rotation={[-Math.PI / 2, 0, i]} receiveShadow>
          <circleGeometry args={[p.r, 7]} />
          <meshStandardMaterial color={p.colour} flatShading />
        </mesh>
      ))}

      {STEPS.map((s, i) => (
        <mesh key={i} position={[s.x, 0.04, s.z]} rotation={[0, s.turn, 0]} receiveShadow>
          <cylinderGeometry args={[s.r, s.r * 1.1, 0.1, 6]} />
          <meshStandardMaterial color="#a89f8c" flatShading />
        </mesh>
      ))}

      {TREES.map((t, i) => (
        <TreeMesh key={i} t={t} refFn={treeRef(i)} />
      ))}

      {ROCKS.map((k, i) => (
        <mesh key={i} position={[k.x, k.scale * 0.3, k.z]} rotation={[0.3, k.turn, 0.2]} scale={k.scale} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.8, 0]} />
          <meshStandardMaterial color="#8b897f" flatShading />
        </mesh>
      ))}

      {LAMPS.map((at, i) => (
        <Lamp key={i} at={at} />
      ))}

      <Signpost />

      {/* A worn spot where visitors arrive. */}
      <mesh position={[SPAWN[0], 0.02, SPAWN[1]]} rotation={[-Math.PI / 2, 0, 0.4]} receiveShadow>
        <circleGeometry args={[2.2, 9]} />
        <meshStandardMaterial color="#9c9474" flatShading />
      </mesh>
    </group>
  );
}
