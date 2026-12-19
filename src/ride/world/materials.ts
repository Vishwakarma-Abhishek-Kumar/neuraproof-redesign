/**
 * The ride's own shaders: the city's bottle labels (instanced, lit per bottle
 * so the city can go dark around the right drink), the beam and the rain.
 * Glass and liquid live in glass.ts.
 */
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  type Texture,
} from "three";
import { LABEL_GRID } from "./textures";

const FOG_V = /* glsl */ `#include <fog_pars_vertex>`;
const FOG_F = /* glsl */ `#include <fog_pars_fragment>`;
const END_F = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
`;

const withFog = (u: Record<string, { value: unknown }>) => UniformsUtils.merge([UniformsLib.fog, u]);

/** Bottle labels: a cell of the atlas each, lit like a backlit sign. */
export function labelMaterial(atlas: Texture) {
  return new ShaderMaterial({
    uniforms: withFog({ uAtlas: { value: atlas }, uBlur: { value: 0 } }),
    fog: true,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aCell;
      attribute float aLit;
      varying vec2 vUv;
      varying float vLit;
      varying float vFacing;
      ${FOG_V}
      void main() {
        float g = ${LABEL_GRID.toFixed(1)};
        vec2 cell = vec2(mod(aCell, g), floor(aCell / g));
        vUv = (vec2(uv.x, 1.0 - uv.y) + cell) / g;
        vUv.y = 1.0 - vUv.y;
        vLit = aLit;
        vec4 mvPosition = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vFacing = abs(dot(n, normalize(-mvPosition.xyz)));
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform float uBlur;
      varying vec2 vUv;
      varying float vLit;
      varying float vFacing;
      ${FOG_F}
      void main() {
        vec3 c = texture2D(uAtlas, vUv, uBlur).rgb;
        float light = 0.04 + 1.05 * vLit;
        gl_FragColor = vec4(c * light * (0.55 + 0.45 * vFacing), 1.0);
        ${END_F}
      }
    `,
  });
}

/** The beam of light that finds the route: drawn up to `uHead` along the tube. */
export function beamMaterial() {
  return new ShaderMaterial({
    uniforms: { uHead: { value: 0 }, uTime: { value: 0 }, uColor: { value: new Color("#ffc46b") } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vFacing;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uHead;
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vFacing;
      void main() {
        float d = uHead - vUv.x;
        if (d < 0.0) discard;
        float tail = exp(-d * 9.0);
        float pulse = 0.55 + 0.45 * sin(vUv.x * 160.0 - uTime * 9.0);
        float core = pow(vFacing, 1.5);
        float k = (0.35 + 2.6 * tail) * (0.6 + 0.4 * pulse) * core;
        gl_FragColor = vec4(uColor * k * 2.2, 1.0);
      }
    `,
  });
}

/** Falling rain: each line is moved by the shader, so it costs nothing per frame. */
export function rainMaterial(height: number) {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHeight: { value: height }, uOpacity: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aEnd;
      uniform float uTime;
      uniform float uHeight;
      varying float vA;
      void main() {
        vec3 p = position;
        float speed = 9.0 + aSeed * 5.0;
        p.y = mod(p.y - uTime * speed, uHeight) - aEnd * 0.32;
        p.x += aEnd * 0.03;
        vA = (1.0 - aEnd * 0.9) * (0.35 + aSeed * 0.65);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vA;
      void main() {
        gl_FragColor = vec4(vec3(0.55, 0.62, 0.78) * vA * 0.5 * uOpacity, 1.0);
      }
    `,
  });
}
