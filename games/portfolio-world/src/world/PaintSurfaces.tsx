// Gives every surface uneven paint: light and dark patches, a slight warm/cool drift, and
// streaks stretched across the ground. The noise is fixed in world space, so it stays on
// the surfaces as the camera moves. On its own it looks blotchy; the Kuwahara pass in
// Painterly.tsx turns the blotches into strokes.

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial } from "three";

const NOISE = /* glsl */ `
  varying vec3 vPaintPos;
  float pw_hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float pw_noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(pw_hash(i), pw_hash(i + vec3(1, 0, 0)), f.x),
                   mix(pw_hash(i + vec3(0, 1, 0)), pw_hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(pw_hash(i + vec3(0, 0, 1)), pw_hash(i + vec3(1, 0, 1)), f.x),
                   mix(pw_hash(i + vec3(0, 1, 1)), pw_hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
`;

const APPLY = /* glsl */ `
  {
    vec3 p = vPaintPos;
    float big = pw_noise(p * 0.32);
    // Strokes: long along x+z diagonal, short across it.
    vec3 q = vec3(p.x + p.z, p.y, p.x - p.z);
    float stroke = pw_noise(vec3(q.x * 0.9, q.y * 2.4, q.z * 3.2) + 7.0);
    float fine = pw_noise(p * 6.0 + 13.0);
    float v = big * 0.4 + stroke * 0.45 + fine * 0.15;
    diffuseColor.rgb *= 0.7 + 0.6 * v;
    float drift = pw_noise(p * 0.55 + 31.0) - 0.5;
    diffuseColor.rgb += drift * vec3(0.07, 0.025, -0.06);
  }
`;

function paint(m: MeshStandardMaterial) {
  if (m.userData.painted) return;
  m.userData.painted = true;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPaintPos;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvPaintPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${APPLY}`);
  };
  m.customProgramCacheKey = () => "painted-surface";
  m.needsUpdate = true;
}

/** Patches every standard material in the scene once everything has mounted. */
export function PaintSurfaces() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) if (m instanceof MeshStandardMaterial) paint(m);
    });
  }, [scene]);
  return null;
}
