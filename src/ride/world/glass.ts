/**
 * Glass and liquid that read as real: the bar reflected in every bottle, the
 * pendants' highlights, and liquid that bends what is behind it.
 *
 * Refraction without a second render: the first liquid drawn in a frame
 * copies what has been drawn so far (the room, the people, the shelf, the
 * labels) into a texture, and every liquid looks through that copy, bent by
 * its own shape. One copy a frame, at the screen's own size, so it stays sharp.
 *
 * The model: liquids are solid, refracting volumes; bottle and glass walls are
 * thin shells laid over them (reflection, highlights, darker edges where the
 * light crosses more glass).
 */
import {
  Color,
  BackSide,
  FrontSide,
  HalfFloatType,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type IUniform,
  type Texture,
  type WebGLRenderer,
} from "three";
import { ROOM } from "../layout";

/** The pendants over the counter: where the highlights on every bottle come from. */
const LIGHTS = [-3, -1, 1, 3].map((x) => new Vector3(x, ROOM.h - 1.3, -2.5));

export type GlassKit = ReturnType<typeof createGlassKit>;

export function createGlassKit() {
  const shared = {
    uBackdrop: { value: null as Texture | null },
    uBackdropSize: { value: new Vector2(1, 1) },
    uEnv: { value: null as Texture | null },
    uEnvGain: { value: 1 },
    uLights: { value: LIGHTS },
    uRoom: { value: 1 },
    uTime: { value: 0 },
  };
  let renderer: WebGLRenderer | null = null;
  let target: WebGLRenderTarget | null = null;
  let size: () => [number, number] = () => [1, 1];
  let frame = 0;
  let captured = -1;
  let held = false;

  /** Connects the kit to the renderer. `drawSize` is the size of what the scene is drawn into. */
  function bind(r: WebGLRenderer, drawSize: () => [number, number], hdr: boolean) {
    renderer = r;
    size = drawSize;
    target = new WebGLRenderTarget(1, 1, { type: hdr ? HalfFloatType : UnsignedByteType, depthBuffer: false });
    shared.uBackdrop.value = target.texture;
  }

  /** Before each frame: a new copy is due, at the right size. */
  function newFrame(time: number) {
    frame++;
    shared.uTime.value = time;
    if (!renderer || !target) return;
    const [w, h] = size();
    if (target.width !== w || target.height !== h) {
      target.setSize(w, h);
      renderer.initRenderTarget(target);
      shared.uBackdropSize.value.set(w, h);
    }
  }

  /** onBeforeRender of every refracting object: copies the frame so far, once a frame. */
  function capture() {
    if (held || captured === frame || !renderer || !target) return;
    captured = frame;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const props = renderer.properties.get(target) as { __webglFramebuffer?: WebGLFramebuffer };
    const dst = props.__webglFramebuffer;
    if (!dst) return;
    const src = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    const scissor = gl.isEnabled(gl.SCISSOR_TEST);
    if (scissor) gl.disable(gl.SCISSOR_TEST);
    const { width: w, height: h } = target;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, src);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dst);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, src);
    if (scissor) gl.enable(gl.SCISSOR_TEST);
  }

  /** While held, nothing is copied (for renders that are not the frame, like the reflection bake). */
  function hold(on: boolean) {
    held = on;
  }

  function setEnv(env: Texture, gain: number) {
    shared.uEnv.value = env;
    shared.uEnvGain.value = gain;
  }

  function dispose() {
    target?.dispose();
  }

  return { shared, bind, newFrame, capture, hold, setEnv, dispose };
}

/* ── Shared shader code ─────────────────────────────────────────────── */

export const GLASS_PARS = /* glsl */ `
  uniform sampler2D uBackdrop;
  uniform vec2 uBackdropSize;
  uniform samplerCube uEnv;
  uniform float uEnvGain;
  uniform vec3 uLights[4];
  uniform float uRoom;
  uniform float uTime;

  vec3 envAt(vec3 dir, float lod) {
    return textureLod(uEnv, dir, lod).rgb * uEnvGain;
  }
  /** Sharp highlights of the pendants. */
  float specAt(vec3 p, vec3 n, vec3 v, float shininess) {
    float s = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 d = uLights[i] - p;
      float dist = length(d);
      vec3 h = normalize(d / dist + v);
      s += pow(max(dot(n, h), 0.0), shininess) / (1.0 + dist * dist * 0.2);
    }
    return s * uRoom;
  }
  /** What is behind this pixel, looked at from \`offset\` pixels away. */
  vec3 backdrop(vec2 offset) {
    vec2 uv = (gl_FragCoord.xy + offset) / uBackdropSize;
    return texture2D(uBackdrop, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
  }
  /** How far (in pixels) a lens \`depth\` metres thick, \`z\` metres away, bends the view. */
  vec2 bend(vec3 nWorld, float depth, float z, float focal) {
    vec3 nv = normalize((viewMatrix * vec4(nWorld, 0.0)).xyz);
    vec2 o = -nv.xy * depth * focal * 0.5 * uBackdropSize.y / max(z, 0.02);
    float m = 0.14 * uBackdropSize.y;
    return clamp(o, vec2(-m), vec2(m));
  }
`;

/**
 * The end of every glass or liquid shader: tone-map, encode, fog what the
 * surface itself gives off, then add what shows through it (`through`, which
 * the backdrop already holds tone-mapped, fogged and encoded when the frame is
 * drawn straight to the screen, and linear when it is drawn for the bloom).
 */
export const GLASS_END = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  gl_FragColor.rgb += through;
`;

/** World position/normal with the instance's scale undone (bottles are scaled unevenly). */
const PLACE_V = /* glsl */ `
  #ifdef USE_INSTANCING
    mat4 placed = modelMatrix * instanceMatrix;
  #else
    mat4 placed = modelMatrix;
  #endif
  vec3 scl = vec3(length(placed[0].xyz), length(placed[1].xyz), length(placed[2].xyz));
  vec4 wp = placed * vec4(position, 1.0);
  vWP = wp.xyz;
  vWN = normalize(mat3(placed) * (normal / (scl * scl)));
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
`;

const withFog = (u: Record<string, IUniform>) => UniformsUtils.merge([UniformsLib.fog, u]);

/** Shared uniforms are passed by reference (merge() would copy them). */
function uniformsWith(kit: GlassKit, own: Record<string, IUniform>): Record<string, IUniform> {
  return { ...withFog(own), ...kit.shared };
}

/**
 * A bottle's or glass's wall: reflection of the bar, pendant highlights, and
 * glass that tints and darkens towards the edges. Drawn with premultiplied
 * alpha: what it gives off is added, and alpha is how much it hides.
 */
export function shellMaterial(kit: GlassKit, o: { tint?: Color; lit?: number; thick?: number; base?: number } = {}) {
  return new ShaderMaterial({
    uniforms: uniformsWith(kit, {
      uTint: { value: o.tint ?? new Color(1, 1, 1) },
      uLit: { value: o.lit ?? 1 },
      uThick: { value: o.thick ?? 1 },
      uBase: { value: o.base ?? 1 },
    }),
    fog: true,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      #ifdef USE_INSTANCING
        attribute float aLit;
      #else
        uniform float uLit;
        uniform vec3 uTint;
      #endif
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vTint;
      varying float vLit;
      varying float vY;
      #include <fog_pars_vertex>
      void main() {
        ${PLACE_V}
        #ifdef USE_INSTANCING
          vLit = aLit;
          #ifdef USE_INSTANCING_COLOR
            vTint = instanceColor;
          #else
            vTint = vec3(1.0);
          #endif
        #else
          vLit = uLit;
          vTint = uTint;
        #endif
        vY = position.y;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLASS_PARS}
      uniform float uThick;
      uniform float uBase;
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vTint;
      varying float vLit;
      varying float vY;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vWN);
        vec3 v = normalize(cameraPosition - vWP);
        float facing = abs(dot(n, v));
        if (dot(n, v) < 0.0) n = -n;
        float fres = 0.04 + 0.96 * pow(max(1.0 - facing, 0.0), 5.0);
        float glow = 0.06 + 0.94 * vLit;
        float room = 0.35 + 0.65 * uRoom;
        // Towards the edges the eye crosses more glass: it tints and darkens what is behind.
        float edge = pow(max(1.0 - facing, 0.0), 2.2) * uThick;
        vec3 reflected = envAt(reflect(-v, n), 0.4) * fres * room;
        float hi = specAt(vWP, n, v, 380.0);
        // The back wall glows behind the shelf: the glass's edges catch it.
        vec3 rim = vTint * pow(max(1.0 - facing, 0.0), 3.0) * 0.55 * glow;
        // The thick base catches the shelf's light strip.
        vec3 base = vec3(1.0, 0.7, 0.4) * smoothstep(0.07, 0.0, vY) * 0.3 * glow * uBase;
        vec3 own = reflected + vec3(1.0, 0.86, 0.68) * hi * 3.0 + rim + base;
        float alpha = clamp(fres * 0.7 + edge * 0.5, 0.0, 0.92);
        // Premultiplied: what is behind is dimmed by alpha, tinted by the glass.
        gl_FragColor = vec4(own, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Fog, premultiplied: the glass fades into the haze rather than glowing with it.
        #ifdef USE_FOG
          #ifdef FOG_EXP2
            float fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
          #else
            float fogF = smoothstep(fogNear, fogFar, vFogDepth);
          #endif
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * gl_FragColor.a, fogF);
        #endif
      }
    `,
  });
}

/**
 * Liquid in a bottle or glass: it bends and colours what is behind it, glows
 * where the shelf's light comes through it, and shines at its rim.
 *
 * Instanced (the city): each bottle's colour is its instance colour, already
 * scaled by how lit it is, and the meniscus is the top of a capped cylinder.
 * Single (the chosen bottle): `clip` cuts it at a level in world space that
 * stays level however the bottle turns; the inside of the far wall, seen
 * through the cut, is drawn as the liquid's surface.
 */
type LiquidOptions = { color?: Color; absorb?: Vector3; radius?: number; refract?: number };

export function liquidMaterial(kit: GlassKit, o: LiquidOptions = {}) {
  return makeLiquid(liquidUniforms(kit, o), false, FrontSide);
}

/**
 * A liquid cut level at `uniforms.uLevel` (world height): two materials, drawn
 * in order, the far side first (seen through the cut, it is the surface) and
 * then the near side. Neither writes depth, so what floats in the liquid
 * (bubbles, ice, the plunging stream) can be drawn after it and show through.
 */
export function clippedLiquid(kit: GlassKit, o: LiquidOptions = {}) {
  const uniforms = liquidUniforms(kit, o);
  return { uniforms, back: makeLiquid(uniforms, true, BackSide), front: makeLiquid(uniforms, true, FrontSide) };
}

function liquidUniforms(kit: GlassKit, o: LiquidOptions) {
  return uniformsWith(kit, {
    uColor: { value: o.color ?? new Color(1, 1, 1) },
    uAbsorb: { value: o.absorb ?? new Vector3(2, 6, 14) },
    uRadius: { value: o.radius ?? 0.04 },
    uRefract: { value: o.refract ?? 1.1 },
    uLevel: { value: 99 },
    uGlow: { value: 1 },
  });
}

function makeLiquid(uniforms: Record<string, IUniform>, clip: boolean, side: typeof FrontSide | typeof BackSide) {
  const m = new ShaderMaterial({
    uniforms,
    defines: clip ? { CLIP: "" } : {},
    fog: true,
    transparent: true,
    depthWrite: !clip,
    side,
    vertexShader: /* glsl */ `
      uniform float uRadius;
      uniform vec3 uColor;
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vVP;
      varying float vFocal;
      varying float vRad;
      varying vec3 vColor;
      varying float vCap;
      varying float vRing;
      #include <fog_pars_vertex>
      void main() {
        ${PLACE_V}
        vVP = mvPosition.xyz;
        vFocal = projectionMatrix[1][1];
        #ifdef USE_INSTANCING
          vRad = scl.x * 0.9;
          #ifdef USE_INSTANCING_COLOR
            vColor = instanceColor;
          #else
            vColor = vec3(1.0);
          #endif
        #else
          vRad = uRadius;
          vColor = uColor;
        #endif
        vCap = step(0.5, normal.y);
        #ifdef USE_INSTANCING
          vRing = length(position.xz) / 0.9;
        #else
          vRing = 0.0;
        #endif
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLASS_PARS}
      uniform vec3 uAbsorb;
      uniform float uRefract;
      uniform float uLevel;
      uniform float uGlow;
      varying vec3 vWP;
      varying vec3 vWN;
      varying vec3 vVP;
      varying float vFocal;
      varying float vRad;
      varying vec3 vColor;
      varying float vCap;
      varying float vRing;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vWN);
        float cap = vCap;
        #ifdef CLIP
          if (vWP.y > uLevel) discard;
          if (!gl_FrontFacing) { n = vec3(0.0, 1.0, 0.0); cap = 1.0; }
        #endif
        vec3 v = normalize(cameraPosition - vWP);
        float facing = abs(dot(n, v));
        float fres = 0.02 + 0.98 * pow(max(1.0 - facing, 0.0), 5.0);
        float z = -vVP.z;
        vec3 bg = backdrop(bend(n, vRad * uRefract, z, vFocal));
        // Light crossing the liquid: the chord through it, longest through the middle.
        float chord = 2.0 * vRad * mix(max(facing, 0.2), 0.6, cap);
        #ifdef USE_INSTANCING
          // The city's colours are scaled by how lit each bottle is: absorb by the hue, not the brightness.
          vec3 hue = vColor / max(max(vColor.r, vColor.g), max(vColor.b, 0.02));
          vec3 absorb = (1.0 - hue) * 26.0 + 0.6;
          vec3 emit = vColor;
        #else
          vec3 absorb = uAbsorb;
          vec3 emit = vColor * uGlow;
        #endif
        vec3 trans = exp(-absorb * chord);
        vec3 own = emit * (0.3 + 0.7 * facing) * (1.0 - cap * 0.4);
        own += envAt(reflect(-v, n), 0.25) * fres * 0.7 * (0.35 + 0.65 * uRoom);
        own += vec3(1.0, 0.88, 0.7) * specAt(vWP, n, v, 260.0) * 2.0;
        // The meniscus: liquid climbs the glass at the rim and catches the light.
        own += cap * smoothstep(0.78, 0.97, vRing) * (emit * 0.8 + 0.06);
        gl_FragColor = vec4(own, 1.0);
        vec3 through = bg * trans * (1.0 - fres);
        ${GLASS_END}
      }
    `,
  });
  return m;
}
