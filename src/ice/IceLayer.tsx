/**
 * The ice cube's layer: fixed under the page's content, below the hero. The
 * sections below the hero have no background of their own, so the cube shows
 * between their words; the words are always on top. (The photo that opens
 * The Mix is the exception: it is opaque, and the cube keeps aside while it goes by.)
 *
 * Nothing loads until every section is in (the anchors have to be there). Then,
 * in idle time while the visitor is still in the hero, the scene is built and
 * its shaders compiled and drawn once out of sight, so the first frame that
 * shows is as cheap as any other. Nothing is drawn unless one of those sections
 * is on or near the screen, and while the hero is leaving only the part of the
 * screen below it is drawn. The 3D code is its own download (three.js comes
 * from the ride, already loaded). If WebGL is missing, there is simply no cube.
 */
import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useAllMounted } from "../lib/mount";
import { createResolution, isLite } from "../lib/gpu";
import { syncScroll } from "../lib/smooth";
import { camFor, createTrack, type Cam } from "./beats";
import type { IceEngine } from "./engine";

const idle = () =>
  new Promise<void>((done) =>
    typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(() => done(), { timeout: 1500 }) : setTimeout(done, 200),
  );

const clampTo = (h: number, x: number) => Math.min(h, Math.max(0, x));

export function IceLayer() {
  const host = useRef<HTMLDivElement>(null);
  const all = useAllMounted();
  const reduce = useReducedMotion() ?? false;

  useEffect(() => {
    const el = host.current;
    if (!all || !el) return;
    let disposed = false;
    let engine: IceEngine | null = null;
    let ready = false;
    let cam: Cam | null = null;
    let raf = 0;
    let drawn = "";
    const lite = isLite();
    const track = createTrack();
    const near = new Set<Element>();
    const hero = document.getElementById("hero");
    const photo = document.querySelector("[data-ice-cover]");
    el.style.visibility = "hidden";
    // If frames run slow for a while, draw at fewer pixels: smooth beats sharp.
    // The cube is drawn finer than the screen (its edges are traced, not smoothed); if it must, it gives up only
    // that extra, never going below the screen's own pixels.
    const top = lite ? Math.min(window.devicePixelRatio, 1.75) : 2;
    const native = Math.min(window.devicePixelRatio, top);
    const res = createResolution([...[top, top * 0.75, top * 0.6].filter((r) => r > native * 1.05), native], (pr) => engine?.setPixelRatio(pr));

    function size() {
      cam = camFor({ w: el!.clientWidth, h: el!.clientHeight, wide: el!.clientWidth >= 1024, lite });
      engine?.resize(cam.w, cam.h);
      drawn = "";
    }

    /** How much of the screen, from the top, is covered by something opaque: the hero, as it leaves, or the photo in The Mix when it fills the screen. */
    const covered = (h: number) => {
      const p = photo?.getBoundingClientRect();
      if (p && p.top <= 0 && p.bottom > 0) return Math.min(h, Math.ceil(p.bottom));
      return hero ? clampTo(h, Math.ceil(hero.getBoundingClientRect().bottom)) : 0;
    };

    function loop(now: number) {
      raf = 0;
      if (disposed || !engine || !ready || !cam || near.size === 0 || document.hidden) return;
      raf = requestAnimationFrame(loop);
      // The page moves first (a wheel glide's step for this frame), then the cube is placed for where it now is.
      syncScroll(now);
      const top = covered(cam.h);
      if (top >= cam.h) {
        res.reset();
        return;
      }
      const f = track.frame(window.scrollY, cam, now / 1000, reduce);
      if (!f) return;
      // Reduced motion: nothing moves by itself, so draw only when the page has.
      if (reduce) {
        const key = `${window.scrollY}|${cam.w}|${cam.h}|${top}`;
        if (key === drawn) return;
        drawn = key;
      }
      engine.render(f, cam, now / 1000, top);
      if (!reduce) res.tick(now);
    }
    const start = () => {
      el.style.visibility = near.size > 0 && engine && ready ? "visible" : "hidden";
      if (!raf && engine && ready && near.size > 0 && !document.hidden) {
        res.reset();
        raf = requestAnimationFrame(loop);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) near.add(e.target);
          else near.delete(e.target);
        }
        start();
      },
      { rootMargin: "20% 0px" },
    );
    document.querySelectorAll("#main > section:not(#hero)").forEach((s) => io.observe(s));
    const ro = new ResizeObserver(size);
    ro.observe(el);
    document.addEventListener("visibilitychange", start);

    void (async () => {
      try {
        await idle();
        const { createIceEngine } = await import("./engine");
        if (disposed) return;
        await idle();
        if (disposed) return;
        const built = await createIceEngine({ lite, pause: idle });
        if (disposed) {
          built.dispose();
          return;
        }
        engine = built;
        engine.setPixelRatio(res.ratio);
        el.append(engine.canvas);
        size();
        if (import.meta.env.DEV) (window as unknown as { __ice: unknown }).__ice = { engine, track, cam: () => cam };
        await engine.warm();
        if (disposed || !cam) return;
        // One frame drawn out of sight: buffers and textures go up now, not when the cube first shows.
        const f = track.frame(window.scrollY, cam, performance.now() / 1000, reduce);
        if (f) engine.render(f, cam, performance.now() / 1000);
        ready = true;
        start();
      } catch (err) {
        console.warn("No ice: WebGL is not available.", err);
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", start);
      engine?.canvas.remove();
      engine?.dispose();
    };
  }, [all, reduce]);

  return <div ref={host} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh" />;
}
