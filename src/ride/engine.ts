/**
 * The projector: one WebGL canvas, the world, and (on capable screens) a light
 * bloom and a film finish of grain and vignette. `frame(s)` draws second `s`.
 * Loaded on its own after the first paint, so three.js never delays the page.
 */
import { ACESFilmicToneMapping, PMREMGenerator, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, type Object3D, type SkinnedMesh, type Texture } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildWorld } from "./world";
import { loadCast } from "./world/cast";

/**
 * The last pass, onto the screen: tone mapping and sRGB (what three's
 * OutputPass does), then the film finish (colour fringes towards the corners,
 * vignette, grain). One full-screen pass instead of two: on a laptop's
 * graphics every full-screen pass is a real share of the frame.
 */
const FinishShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.05 }, uVignette: { value: 0.9 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  // Drawn to the screen, a ShaderMaterial gets the renderer's tone mapping (toneMapping, with its exposure)
  // and output encoding (linearToOutputTexel) from three's own prefix: used here, not redeclared.
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 17.0) * 43758.5453); }
    /** The frame at uv as the output pass left it: tone-mapped and encoded for the screen. */
    vec3 shown(vec2 uv) {
      vec3 c = texture2D(tDiffuse, uv).rgb;
      #ifdef TONE_MAPPING
      c = toneMapping(c);
      #endif
      return linearToOutputTexel(vec4(c, 1.0)).rgb;
    }
    void main() {
      vec2 c = vUv - 0.5;
      // The film finish works on the finished picture, as it always did (after the output pass): grain added
      // before tone mapping would be magnified many times over in the dark.
      // A touch of lens: colour fringes grow towards the corners.
      float ca = dot(c, c) * 0.006;
      vec3 col;
      col.r = shown(vUv + c * ca).r;
      col.g = shown(vUv).g;
      col.b = shown(vUv - c * ca).b;
      float v = smoothstep(0.95, 0.25, length(c * vec2(1.0, 0.85)));
      col *= mix(1.0, v, uVignette);
      col += (hash(vUv * 1000.0) - 0.5) * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export type Engine = {
  canvas: HTMLCanvasElement;
  frame: (s: number, time: number) => void;
  resize: (w: number, h: number) => void;
  warm: () => Promise<void>;
  /** Draw at this pixel ratio from now on (see lib/gpu: createResolution). The look stays; only sharpness changes. */
  setPixelRatio: (pr: number) => void;
  dispose: () => void;
};

/** The most pixels the film is drawn at: past this, nobody sees the difference. */
export const MAX_RATIO = { full: 1.75, lite: 1.5 };

export function createEngine({ lite }: { lite: boolean }): Engine {
  // No multisampling: on capable screens the scene is drawn into the composer's buffers, which have none, so
  // multisampling the screen would only smooth the final full-screen quad (nothing) at a real cost.
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? MAX_RATIO.lite : MAX_RATIO.full));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;
  const canvas = renderer.domElement;
  canvas.className = "ride-canvas";
  canvas.setAttribute("aria-hidden", "true");

  const world = buildWorld({ lite });
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  world.scene.environment = env;
  world.scene.environmentIntensity = 0.22;

  let composer: EffectComposer | null = null;
  let finish: ShaderPass | null = null;
  let bloom: UnrealBloomPass | null = null;
  if (!lite) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(world.scene, world.camera));
    bloom = new UnrealBloomPass(new Vector2(512, 512), 0.62, 0.5, 0.9);
    composer.addPass(bloom);
    finish = new ShaderPass(FinishShader);
    composer.addPass(finish);
  }

  // Liquids see through a copy of the frame drawn so far: the composer's buffer, or the canvas.
  world.kit.bind(
    renderer,
    () => (composer ? [composer.renderTarget1.width, composer.renderTarget1.height] : [canvas.width, canvas.height]),
    !lite,
  );
  let barEnv: Texture | null = null;
  let disposed = false;

  // Development only: a handle for timing and tuning shots from the browser console
  // (set `hold` to a second to freeze the film there, whatever the scroll says).
  const dev = { world, renderer, composer, bloom, hold: null as number | null, frame: (s: number, time: number) => frame(s, time) };
  if (import.meta.env.DEV) (window as unknown as { __ride: unknown }).__ride = dev;

  let aspect = 16 / 9;
  let size = { w: 1, h: 1 };
  function resize(w: number, h: number) {
    size = { w, h };
    aspect = w / Math.max(1, h);
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    // Bloom at half resolution: soft is what we want, and it is a quarter of the cost.
    bloom?.resolution.set(w / 2, h / 2);
  }

  function setPixelRatio(pr: number) {
    if (renderer.getPixelRatio() === pr) return;
    renderer.setPixelRatio(pr);
    composer?.setPixelRatio(pr);
    resize(size.w, size.h);
  }

  function frame(s: number, time: number) {
    if (import.meta.env.DEV && dev.hold !== null) s = dev.hold;
    world.update(s, time, aspect);
    if (composer && finish) {
      finish.uniforms.uTime.value = time % 10;
      composer.render();
    } else renderer.render(world.scene, world.camera);
  }

  /**
   * Compiles shaders for what the frame is really drawn into (the composer's
   * buffer on capable screens), so nothing stutters when it first comes into
   * view. Twice: with the street's lights and without them (the street is
   * hidden while the camera is in the bar, and each count of lights is its own
   * set of shaders: built mid-film, that was seconds of frozen page).
   */
  async function compile(scene: Object3D) {
    const prev = renderer.getRenderTarget();
    if (composer) renderer.setRenderTarget(composer.readBuffer);
    const street = world.street;
    const was = street.visible;
    // compileAsync takes the lights as they are when it is called; only the waiting is asynchronous.
    street.visible = true;
    const outside = renderer.compileAsync(scene, world.camera, world.scene);
    street.visible = false;
    const inside = renderer.compileAsync(scene, world.camera, world.scene);
    street.visible = was;
    renderer.setRenderTarget(prev);
    await Promise.all([outside, inside]);
  }

  /**
   * One frame drawn where the film is drawn, with `scope` (or everything)
   * showing and nothing culled: every mesh and texture goes up to the graphics
   * card now, not the first time the camera turns to it. Everything else is
   * hidden for it but the lights, so the shaders are the ones already built.
   */
  function upload(scope: Object3D = world.scene) {
    const inScope = new Set<Object3D>();
    scope.traverse((o) => inScope.add(o));
    const undo: (() => void)[] = [];
    world.scene.traverse((o) => {
      const v = o.visible;
      const c = o.frustumCulled;
      if (inScope.has(o)) {
        if ((o as { isLight?: boolean }).isLight) return;
        o.visible = true;
        o.frustumCulled = false;
      } else if ((o as { isMesh?: boolean; isPoints?: boolean; isLine?: boolean; isSprite?: boolean }).isMesh || (o as { isPoints?: boolean }).isPoints || (o as { isLine?: boolean }).isLine || (o as { isSprite?: boolean }).isSprite) {
        o.visible = false;
      } else return;
      undo.push(() => {
        o.visible = v;
        o.frustumCulled = c;
      });
    });
    world.kit.hold(true);
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(composer ? composer.readBuffer : null);
    // One pixel written: the draws (and so the uploads) all happen, the drawing costs nothing.
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    renderer.render(world.scene, world.camera);
    renderer.setScissorTest(false);
    renderer.setRenderTarget(prev);
    world.kit.hold(false);
    undo.forEach((f) => f());
  }

  /** Runs `step` in the page's idle moments (as many times as fit in each) until it returns true. */
  function inIdle(step: () => boolean) {
    return new Promise<void>((done) => {
      const later = () =>
        typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(run, { timeout: 250 }) : window.setTimeout(run, 30);
      const run = (deadline?: IdleDeadline) => {
        if (disposed) return done();
        do {
          if (step()) return done();
        } while (deadline && deadline.timeRemaining() > 8);
        later();
      };
      later();
    });
  }

  /** The bar as the bottles see it: one look round from behind the counter, for every reflection. */
  function bakeBar() {
    world.kit.hold(true);
    world.update(19.5, 0, aspect);
    barEnv = pmrem.fromScene(world.scene, 0.02, 0.05, 30, { size: 256, position: new Vector3(0.6, 1.5, -2.6) }).texture;
    pmrem.dispose();
    world.kit.setEnv(barEnv, 1);
    world.kit.hold(false);
  }

  /** The people load behind the street scene and walk in when they are ready; the film never waits for them. */
  async function bringPeople() {
    try {
      const cast = await loadCast({ lite });
      if (disposed) return;
      cast.textures.forEach((t) => renderer.initTexture(t));
      await compile(withAll(cast.group)).finally(restoreHidden);
      if (disposed) return;
      // Each skeleton's bone texture, made and sent now (three would on the first draw).
      cast.group.traverse((o) => {
        const sk = (o as SkinnedMesh).isSkinnedMesh ? (o as SkinnedMesh).skeleton : null;
        if (!sk) return;
        if (!sk.boneTexture) sk.computeBoneTexture();
        if (sk.boneTexture) renderer.initTexture(sk.boneTexture);
      });
      // Then each person drawn once out of sight, one or two at a time in the page's idle moments, before
      // they join the film: their first draws all in one frame were a quarter of a second of frozen film.
      const pieces = [...cast.group.children];
      await inIdle(() => {
        const piece = pieces.shift();
        if (piece) {
          world.scene.add(cast.group);
          upload(piece);
          world.scene.remove(cast.group);
        }
        return pieces.length === 0;
      });
      if (disposed) return;
      world.addCast(cast);
    } catch (err) {
      console.warn("The ride's people could not load:", err);
    }
  }

  /** `o` with everything in it showing (for compiling); restores it when called back. */
  function withAll(o: Object3D) {
    o.traverse((c) => {
      if (!c.visible) {
        c.visible = true;
        hiddenNow.push(c);
      }
    });
    return o;
  }
  const hiddenNow: Object3D[] = [];
  const restoreHidden = () => hiddenNow.splice(0).forEach((c) => (c.visible = false));

  async function warm() {
    world.update(0, 0, aspect);
    // Every part showing, outside and in: each one's shaders built before the film starts.
    await compile(withAll(world.scene)).finally(restoreHidden);
    upload();
    bakeBar();
    void bringPeople();
  }

  function dispose() {
    disposed = true;
    composer?.dispose();
    world.kit.dispose();
    barEnv?.dispose();
    renderer.dispose();
    env.dispose();
  }

  return { canvas, frame, resize, warm, setPixelRatio, dispose };
}
