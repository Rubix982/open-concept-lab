// Turns the rendered frame into something that looks painted.
//
// Order: render the scene -> tone map to screen colours (OutputPass) -> Kuwahara filter
// (flattens each small patch into the calmest nearby stroke of colour, keeping edges)
// -> colour grade, canvas texture and vignette. Press P to switch it off and compare.

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector2 } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// A generalised Kuwahara filter. Samples a disc around each pixel, splits it into eight
// overlapping wedges, and averages the wedge means weighted toward the wedges whose colours
// vary least. Flat areas turn into strokes; edges stay because a wedge that crosses an edge
// has a high variance and gets almost no say.
const kuwahara = {
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new Vector2(1, 1) },
    radius: { value: 6.0 },
    spread: { value: 1.7 },
    sharpness: { value: 8.0 },
  },
  vertexShader,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    uniform float radius;
    uniform float spread;
    uniform float sharpness;
    varying vec2 vUv;

    const int MAXR = 7;

    void main() {
      vec2 px = spread / resolution;
      vec3 m[8];
      vec3 s[8];
      float w[8];
      vec2 dirs[8];
      for (int k = 0; k < 8; k++) {
        m[k] = vec3(0.0);
        s[k] = vec3(0.0);
        w[k] = 0.0;
        float a = float(k) * 0.78539816;
        dirs[k] = vec2(cos(a), sin(a));
      }
      float r2 = radius * radius;
      for (int j = -MAXR; j <= MAXR; j++) {
        for (int i = -MAXR; i <= MAXR; i++) {
          vec2 o = vec2(float(i), float(j));
          float d2 = dot(o, o);
          if (d2 > r2) continue;
          vec3 c = texture2D(tDiffuse, vUv + o * px).rgb;
          float g = exp(-2.0 * d2 / r2);
          vec2 dir = d2 > 0.0 ? o * inversesqrt(d2) : vec2(0.0);
          for (int k = 0; k < 8; k++) {
            float h = d2 > 0.0 ? max(0.0, dot(dir, dirs[k])) : 1.0;
            float wk = g * h * h * h;
            m[k] += c * wk;
            s[k] += c * c * wk;
            w[k] += wk;
          }
        }
      }
      vec3 num = vec3(0.0);
      float den = 0.0;
      for (int k = 0; k < 8; k++) {
        vec3 mean = m[k] / max(w[k], 1e-5);
        vec3 v = abs(s[k] / max(w[k], 1e-5) - mean * mean);
        float sigma = sqrt(v.r + v.g + v.b);
        float a = 1.0 / (1.0 + pow(sigma * 40.0, sharpness));
        num += mean * a;
        den += a;
      }
      gl_FragColor = vec4(num / max(den, 1e-20), 1.0);
    }
  `,
};

// Muted, split-toned colour (cool green shadows, warm lights), uneven paint, a fine canvas
// weave and a vignette. All of it is fixed to the screen, like a canvas, so it never crawls.
const grade = {
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new Vector2(1, 1) },
  },
  vertexShader,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }

    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 0.86);
      c *= mix(vec3(0.82, 0.95, 0.94), vec3(1.07, 1.0, 0.89), smoothstep(0.08, 0.8, l));

      vec2 p = vUv * resolution;
      float weave = sin(p.x * 1.7) * sin(p.y * 1.7) * 0.5 + 0.5;
      float blotch = noise(p / 110.0) * 0.6 + noise(p / 27.0) * 0.4;
      float grain = hash(floor(p));
      c *= 1.0 + (weave - 0.5) * 0.035 + (blotch - 0.5) * 0.1 + (grain - 0.5) * 0.03;

      vec2 q = vUv - 0.5;
      q.x *= resolution.x / resolution.y;
      c *= mix(1.0, 0.7, smoothstep(0.38, 1.05, length(q)));
      gl_FragColor = vec4(c, 1.0);
    }
  `,
};

export function Painterly({ enabled }: { enabled: boolean }) {
  const { gl, scene, camera, size, viewport } = useThree();

  const { composer, paint, finish } = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new OutputPass());
    const paint = new ShaderPass(kuwahara);
    const finish = new ShaderPass(grade);
    composer.addPass(paint);
    composer.addPass(finish);
    return { composer, paint, finish };
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
    const w = size.width * viewport.dpr;
    const h = size.height * viewport.dpr;
    paint.uniforms.resolution.value.set(w, h);
    finish.uniforms.resolution.value.set(w, h);
    // Keep the brush the same size on screen whatever the pixel density.
    paint.uniforms.spread.value = 1.7 * viewport.dpr;
  }, [composer, paint, finish, size, viewport.dpr]);

  useEffect(() => {
    paint.enabled = enabled;
    finish.enabled = enabled;
  }, [enabled, paint, finish]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame((_, delta) => composer.render(delta), 1);
  return null;
}
