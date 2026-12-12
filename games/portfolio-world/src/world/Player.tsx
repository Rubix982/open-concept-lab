import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Group, MathUtils, Vector3 } from "three";
import { LANDMARKS, SPAWN, doorOf, type LandmarkId } from "../content";
import { useGame } from "../store";
import { openKnot } from "../dialogue/engine";
import { held } from "../input";
import { COLLIDERS, walkRadius } from "./layout";
import { playerPos } from "./shared";

const SPEED = 4.6;
const BODY = 0.38;
const NEAR_DOOR = 2.2;
const CAMERA_OFFSET = new Vector3(12, 14.5, 12);

/** Push a point out of every collider and back inside the island. */
function resolve(p: Vector3) {
  for (const c of COLLIDERS) {
    const dx = p.x - c.x;
    const dz = p.z - c.z;
    const d = Math.hypot(dx, dz);
    const min = c.r + BODY;
    if (d < min && d > 1e-4) {
      p.x = c.x + (dx / d) * min;
      p.z = c.z + (dz / d) * min;
    }
  }
  const a = Math.atan2(p.z, p.x);
  const max = walkRadius(a);
  const d = Math.hypot(p.x, p.z);
  if (d > max) {
    p.x *= max / d;
    p.z *= max / d;
  }
}

function nearestDoor(p: Vector3): LandmarkId | null {
  for (const l of LANDMARKS) {
    const [x, z] = doorOf(l);
    if (Math.hypot(p.x - x, p.z - z) < NEAR_DOOR) return l.id;
  }
  return null;
}

export function enter(id: LandmarkId) {
  useGame.getState().setWalkTarget(null);
  openKnot(id);
}

export function Player() {
  const body = useRef<Group>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const pos = useRef(new Vector3(SPAWN[0], 0, SPAWN[1]));
  const look = useRef(new Vector3(SPAWN[0], 0.8, SPAWN[1]));
  const heading = useRef(Math.PI * 1.25);
  const stride = useRef(0);
  const stuck = useRef({ last: new Vector3(), time: 0 });
  const zoom = useRef(1);
  const { camera } = useThree();

  useEffect(() => {
    camera.position.copy(pos.current).add(CAMERA_OFFSET);
    camera.lookAt(look.current);
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.(".panel, .notebook")) return;
      zoom.current = MathUtils.clamp(zoom.current * Math.exp(e.deltaY * 0.001), 0.6, 1.7);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [camera]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const game = useGame.getState();
    const p = pos.current;

    // Camera-relative directions on the ground.
    const fwd = new Vector3().subVectors(look.current, camera.position).setY(0).normalize();
    const right = new Vector3().crossVectors(fwd, new Vector3(0, 1, 0)).normalize();

    const move = new Vector3();
    if (!game.dialogueOpen && !game.notebookOpen) {
      if (held.has("w") || held.has("arrowup")) move.add(fwd);
      if (held.has("s") || held.has("arrowdown")) move.sub(fwd);
      if (held.has("d") || held.has("arrowright")) move.add(right);
      if (held.has("a") || held.has("arrowleft")) move.sub(right);
    }

    const target = game.walkTarget;
    if (move.lengthSq() > 0) {
      if (target) game.setWalkTarget(null);
      move.normalize();
    } else if (target && !game.dialogueOpen) {
      const to = new Vector3(target.x - p.x, 0, target.z - p.z);
      const dist = to.length();
      const arrived = dist < 0.25 || (target.open && dist < 0.6);
      if (arrived) {
        game.setWalkTarget(null);
        if (target.open) enter(target.open);
      } else {
        move.copy(to.normalize());
        // Give up if a tree or wall has us pinned.
        stuck.current.time += dt;
        if (stuck.current.time > 0.6) {
          if (stuck.current.last.distanceTo(p) < 0.15) game.setWalkTarget(null);
          stuck.current.last.copy(p);
          stuck.current.time = 0;
        }
      }
    }

    const moving = move.lengthSq() > 0;
    if (moving) {
      p.addScaledVector(move, SPEED * dt);
      resolve(p);
      const want = Math.atan2(move.x, move.z);
      const diff = Math.atan2(Math.sin(want - heading.current), Math.cos(want - heading.current));
      heading.current += diff * Math.min(1, dt * 12);
      stride.current += dt * 9;
    } else {
      stride.current = 0;
    }

    playerPos.copy(p);
    game.setNear(game.dialogueOpen ? null : nearestDoor(p));

    // Body, a small bob and swinging arms.
    if (body.current) {
      const bob = moving ? Math.abs(Math.sin(stride.current)) * 0.07 : 0;
      body.current.position.set(p.x, bob, p.z);
      body.current.rotation.y = heading.current;
      const swing = moving ? Math.sin(stride.current) * 0.6 : 0;
      if (armL.current) armL.current.rotation.x = swing;
      if (armR.current) armR.current.rotation.x = -swing;
    }

    // Follow camera. With the dialogue open, keep the walker in the left part of the screen.
    const aim = new Vector3(p.x, 0.8, p.z);
    if (game.dialogueOpen) aim.addScaledVector(right, 3.2);
    const k = 1 - Math.exp(-dt * 4);
    look.current.lerp(aim, k);
    const want = look.current.clone().addScaledVector(CAMERA_OFFSET, zoom.current);
    camera.position.lerp(want, k);
    camera.lookAt(look.current);
  });

  return (
    <group ref={body}>
      {/* Coat */}
      <mesh position={[0, 0.62, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.42, 1.2, 8]} />
        <meshStandardMaterial color="#3a3e48" flatShading />
      </mesh>
      {/* Shoulders */}
      <mesh position={[0, 1.24, 0]} castShadow>
        <sphereGeometry args={[0.27, 8, 6]} />
        <meshStandardMaterial color="#3a3e48" flatShading />
      </mesh>
      {/* Scarf: the one loud colour on the island */}
      <mesh position={[0, 1.34, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.17, 0.08, 6, 10]} />
        <meshStandardMaterial color="#c2452d" flatShading />
      </mesh>
      <mesh position={[0.1, 1.05, 0.2]} rotation={[0.15, 0, 0.1]} castShadow>
        <boxGeometry args={[0.12, 0.42, 0.06]} />
        <meshStandardMaterial color="#c2452d" flatShading />
      </mesh>
      {/* Head and hair */}
      <mesh position={[0, 1.6, 0]} castShadow>
        <sphereGeometry args={[0.22, 10, 8]} />
        <meshStandardMaterial color="#d8b48e" flatShading />
      </mesh>
      <mesh position={[0, 1.68, -0.03]} castShadow>
        <sphereGeometry args={[0.225, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#2b2420" flatShading />
      </mesh>
      {/* Arms swing from the shoulder */}
      <group ref={armL} position={[-0.3, 1.25, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.72, 6]} />
          <meshStandardMaterial color="#343843" flatShading />
        </mesh>
      </group>
      <group ref={armR} position={[0.3, 1.25, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.72, 6]} />
          <meshStandardMaterial color="#343843" flatShading />
        </mesh>
      </group>
    </group>
  );
}
