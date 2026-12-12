import { useMemo, type ReactNode } from "react";
import { ExtrudeGeometry, Quaternion, Shape, Vector3 } from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { LANDMARKS, doorOf, facingOf, type Landmark } from "../content";
import { useGame } from "../store";
import { STONE_COUNT, STONE_RING, rng } from "./layout";

function goTo(l: Landmark) {
  return (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const { dialogueOpen, setWalkTarget } = useGame.getState();
    if (dialogueOpen) return;
    const [x, z] = doorOf(l);
    setWalkTarget({ x, z, open: l.id });
  };
}

function Clickable({ l, children }: { l: Landmark; children: ReactNode }) {
  return (
    <group
      position={[l.at[0], 0, l.at[1]]}
      rotation={[0, facingOf(l), 0]}
      onPointerDown={goTo(l)}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {children}
    </group>
  );
}

function Box({ size, at, colour, turn = [0, 0, 0], glow }: { size: [number, number, number]; at: [number, number, number]; colour: string; turn?: [number, number, number]; glow?: number }) {
  return (
    <mesh position={at} rotation={turn} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={colour} flatShading emissive={glow ? colour : "#000000"} emissiveIntensity={glow ?? 0} />
    </mesh>
  );
}

/** edit-slice: a small stone library with a gabled roof and a portico. */
function Archive() {
  const roof = useMemo(() => {
    const s = new Shape();
    s.moveTo(-3.3, 0);
    s.lineTo(3.3, 0);
    s.lineTo(0, 1.9);
    s.lineTo(-3.3, 0);
    const g = new ExtrudeGeometry(s, { depth: 7, bevelEnabled: false });
    g.translate(0, 0, -3.5);
    g.rotateY(Math.PI / 2);
    return g;
  }, []);
  const columns = [-2.2, -0.75, 0.75, 2.2];
  return (
    <group>
      <Box size={[7.4, 0.35, 6.6]} at={[0, 0.17, 0.3]} colour="#9d9484" />
      <Box size={[6.4, 0.2, 1.2]} at={[0, 0.1, 3.9]} colour="#a59c8b" />
      <Box size={[6.2, 3.4, 4.2]} at={[0, 2.05, -0.4]} colour="#c2b293" />
      <mesh geometry={roof} position={[0, 3.75, 0.2]} castShadow receiveShadow>
        <meshStandardMaterial color="#6d3b2e" flatShading />
      </mesh>
      <Box size={[6.8, 0.3, 6.8]} at={[0, 3.6, 0.2]} colour="#a89a7e" />
      {columns.map((x) => (
        <mesh key={x} position={[x, 2.0, 2.75]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 3.3, 8]} />
          <meshStandardMaterial color="#d3c6a8" flatShading />
        </mesh>
      ))}
      <Box size={[1.2, 2.2, 0.12]} at={[0, 1.45, 1.72]} colour="#2c2420" />
      <Box size={[0.8, 1.1, 0.08]} at={[-2.0, 2.3, 1.73]} colour="#ffb760" glow={1.4} />
      <Box size={[0.8, 1.1, 0.08]} at={[2.0, 2.3, 1.73]} colour="#ffb760" glow={1.4} />
      <Box size={[0.08, 1.1, 0.8]} at={[3.12, 2.3, -0.8]} colour="#ffb760" glow={1.2} />
      {/* A stack of index cards on the steps. */}
      <Box size={[0.5, 0.25, 0.35]} at={[1.4, 0.48, 3.6]} colour="#e8dfc8" turn={[0, 0.3, 0]} />
    </group>
  );
}

/** claim-graph: a ring of standing stones, ropes between them for typed edges. */
function StoneCircle() {
  const stones = useMemo(() => {
    const r = rng(53);
    return Array.from({ length: STONE_COUNT }, (_, i) => {
      const a = (i / STONE_COUNT) * Math.PI * 2 + 0.2;
      const h = 1.8 + r() * 0.9;
      return {
        x: Math.cos(a) * STONE_RING,
        z: Math.sin(a) * STONE_RING,
        h,
        w: 0.7 + r() * 0.25,
        turn: -a + Math.PI / 2,
        tilt: (r() - 0.5) * 0.12,
        colour: ["#8f8b80", "#9a958a", "#85827a"][i % 3],
      };
    });
  }, []);

  // Most edges are RELATED (rope colour); a few are typed. The dialogue counts them.
  const edges: [number, number, string][] = [
    [0, 3, "#c9b48a"],
    [1, 5, "#c9b48a"],
    [2, 6, "#c9b48a"],
    [3, 7, "#c9b48a"],
    [4, 0, "#c9b48a"],
    [5, 2, "#6fb3a8"],
    [6, 1, "#d4a04c"],
  ];

  const ropes = useMemo(
    () =>
      edges.map(([a, b, colour]) => {
        const p = new Vector3(stones[a].x, stones[a].h * 0.78, stones[a].z);
        const q = new Vector3(stones[b].x, stones[b].h * 0.78, stones[b].z);
        const mid = p.clone().add(q).multiplyScalar(0.5);
        mid.y -= 0.35; // a little sag
        const dir = q.clone().sub(p);
        const len = dir.length();
        const rot = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
        return { mid, len, rot, colour };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stones],
  );

  return (
    <group>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[STONE_RING + 1.1, 10]} />
        <meshStandardMaterial color="#8f8a6c" flatShading />
      </mesh>
      {stones.map((s, i) => (
        <mesh key={i} position={[s.x, s.h / 2, s.z]} rotation={[s.tilt, s.turn, s.tilt * 0.5]} castShadow receiveShadow>
          <boxGeometry args={[s.w, s.h, 0.45]} />
          <meshStandardMaterial color={s.colour} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.75, 0.85, 1.1, 7]} />
        <meshStandardMaterial color="#a19c90" flatShading />
      </mesh>
      {ropes.map((r, i) => (
        <mesh key={i} position={r.mid} quaternion={r.rot} castShadow>
          <cylinderGeometry args={[0.075, 0.075, r.len, 5]} />
          <meshStandardMaterial color={r.colour} />
        </mesh>
      ))}
    </group>
  );
}

/** opz: an open-fronted shed with a bench of small broken machines. */
function Workshop() {
  return (
    <group>
      <Box size={[6.2, 0.25, 5.0]} at={[0, 0.12, 0]} colour="#6b5341" />
      <Box size={[6.2, 3.1, 0.3]} at={[0, 1.8, -2.35]} colour="#7a5c44" />
      <Box size={[0.3, 3.1, 4.7]} at={[-2.95, 1.8, -0.1]} colour="#735640" />
      <Box size={[0.3, 3.1, 4.7]} at={[2.95, 1.8, -0.1]} colour="#735640" />
      <Box size={[6.9, 0.22, 5.8]} at={[0, 3.45, 0]} colour="#4b5560" turn={[0.16, 0, 0]} />
      <Box size={[0.6, 1.6, 0.6]} at={[1.9, 4.0, -1.5]} colour="#8a4a37" />
      {/* Bench, with machines waiting to be fixed. */}
      <Box size={[4.4, 0.16, 1.1]} at={[0, 1.05, -1.5]} colour="#8b6a45" />
      <Box size={[0.12, 1.0, 0.12]} at={[-2.0, 0.5, -1.1]} colour="#5a4334" />
      <Box size={[0.12, 1.0, 0.12]} at={[2.0, 0.5, -1.1]} colour="#5a4334" />
      <Box size={[0.7, 0.5, 0.5]} at={[-1.3, 1.38, -1.5]} colour="#5d6670" />
      <Box size={[0.5, 0.36, 0.45]} at={[0.2, 1.31, -1.6]} colour="#6b625a" />
      <Box size={[0.08, 0.08, 0.04]} at={[-1.1, 1.5, -1.23]} colour="#ff5a3c" glow={3} />
      <Box size={[0.08, 0.08, 0.04]} at={[0.3, 1.42, -1.36]} colour="#ff5a3c" glow={3} />
      <mesh position={[1.4, 1.35, -1.5]} rotation={[Math.PI / 2, 0, 0.4]} castShadow>
        <torusGeometry args={[0.32, 0.1, 6, 12]} />
        <meshStandardMaterial color="#a68a5b" metalness={0.5} roughness={0.5} flatShading />
      </mesh>
      <Box size={[0.9, 0.9, 0.9]} at={[3.8, 0.45, 1.6]} colour="#8b6a45" turn={[0, 0.4, 0]} />
      <Box size={[0.7, 0.7, 0.7]} at={[3.9, 1.25, 1.5]} colour="#9a7a52" turn={[0, 0.1, 0]} />
      <Box size={[0.8, 0.8, 0.8]} at={[-3.8, 0.4, 1.9]} colour="#8b6a45" turn={[0, -0.3, 0]} />
      <Box size={[0.3, 0.3, 0.3]} at={[0, 2.7, -0.4]} colour="#ffcf8a" glow={2.5} />
    </group>
  );
}

export function Landmarks() {
  const parts: Record<Landmark["id"], () => ReactNode> = {
    archive: () => <Archive />,
    stones: () => <StoneCircle />,
    workshop: () => <Workshop />,
  };
  return (
    <>
      {LANDMARKS.map((l) =>
        l.id === "stones" ? (
          // The circle's stones have world-space colliders, so it is not rotated.
          <group key={l.id} position={[l.at[0], 0, l.at[1]]} onPointerDown={goTo(l)}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
            onPointerOut={() => { document.body.style.cursor = ""; }}>
            {parts[l.id]()}
          </group>
        ) : (
          <Clickable key={l.id} l={l}>
            {parts[l.id]()}
          </Clickable>
        ),
      )}
    </>
  );
}
