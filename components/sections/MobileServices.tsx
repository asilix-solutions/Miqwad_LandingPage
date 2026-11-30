import Image from "next/image";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import type { ServiceId, ServiceItem } from "./ServicesSection";
import styles from "./MobileServices.module.css";

type PortraitId = Exclude<ServiceId, "workshops" | "scrapyards">;
type DirectoryId = Extract<ServiceId, "workshops" | "scrapyards">;
type CardMode = "compact" | "expanded" | "iconOnly" | "compressed";
type IconAsset = { src: string; w: number; h: number };

interface MobileServicesProps {
  services: readonly ServiceItem[];
  icons: Record<ServiceId, IconAsset>;
}

// Reading order is RTL. Keep all cards keyed within their original grid.
const DEFAULT_PORTRAITS: readonly PortraitId[] = ["parts", "towing", "insurance", "mojaz"];
const ACTIVE_PORTRAITS: Record<PortraitId, readonly PortraitId[]> = {
  parts: ["parts", "insurance", "towing", "mojaz"],
  towing: ["towing", "insurance", "parts", "mojaz"],
  mojaz: ["towing", "parts", "insurance", "mojaz"],
  insurance: ["towing", "parts", "mojaz", "insurance"],
};
const DIRECTORIES: readonly DirectoryId[] = ["workshops", "scrapyards"];
const DESKTOP_QUERY = "(min-width: 48rem)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const DURATION = 400;
const PARTS = ["icon", "title", "description"] as const;
type Part = (typeof PARTS)[number];
type Rect = { x: number; y: number; w: number; h: number };
type VisualPart = { node: HTMLElement; rect: Rect; opacity: number; textAlign: string };
type CardSnapshot = {
  button: HTMLButtonElement;
  surface: HTMLElement;
  image: HTMLElement;
  box: Rect;
  face: Rect;
  radius: number;
  mode: string;
  parts: Partial<Record<Part, VisualPart>>;
};
type Snapshot = Map<string, CardSnapshot>;
type PartTrack = { kind: Part; node: HTMLElement; from?: VisualPart; to?: VisualPart; base: Rect; ghost: boolean };
type CardTrack = { first: CardSnapshot; last: CardSnapshot; parts: PartTrack[]; plane: { w: number; h: number; ratio: number } };

function isPortrait(id: ServiceId | null): id is PortraitId {
  return id !== null && id !== "workshops" && id !== "scrapyards";
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function mixRect(a: Rect, b: Rect, t: number): Rect {
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) };
}
function sameRect(a: Rect, b: Rect) {
  return Math.abs(a.x - b.x) < 0.1 && Math.abs(a.y - b.y) < 0.1 &&
    Math.abs(a.w - b.w) < 0.1 && Math.abs(a.h - b.h) < 0.1;
}
function localRect(node: HTMLElement, origin: DOMRect): Rect {
  const r = node.getBoundingClientRect();
  return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
}

// Read the *currently painted* projection, not the previous target. A new tap
// can reverse an in-flight transition without resetting positions or opacity.
function capture(root: HTMLElement): Snapshot {
  const origin = root.getBoundingClientRect();
  const result: Snapshot = new Map();
  for (const button of root.querySelectorAll<HTMLButtonElement>("button[data-service]")) {
    const surface = button.querySelector<HTMLElement>("[data-motion-surface]");
    const image = button.querySelector<HTMLElement>("[data-motion-image]");
    const id = button.dataset.service;
    if (!surface || !image || !id) continue;
    const box = localRect(button, origin);
    const face = localRect(surface, origin);
    if (!box.w || !box.h || !face.w || !face.h) continue;
    const parts: CardSnapshot["parts"] = {};
    for (const kind of PARTS) {
      // Exit-only snapshots are inert and removed at settle. On interruption
      // choose the visible instance of this part, including an exiting ghost.
      const nodes = surface.querySelectorAll<HTMLElement>(`[data-motion-part="${kind}"], [data-motion-ghost="${kind}"]`);
      for (const node of nodes) {
        const rect = localRect(node, origin);
        if (!rect.w || !rect.h) continue;
        const css = getComputedStyle(node);
        const opacity = Number(css.opacity);
        if (css.visibility === "hidden") continue;
        if (!parts[kind] || opacity > parts[kind].opacity) {
          parts[kind] = { node, rect, opacity, textAlign: css.textAlign };
        }
      }
    }
    const radius = parseFloat(getComputedStyle(surface).borderTopLeftRadius) * face.w / surface.offsetWidth;
    result.set(id, { button, surface, image, box, face, radius, mode: button.dataset.mode ?? "", parts });
  }
  return result;
}

// Bounded cubic easing with quick response and a soft, non-overshooting stop.
// Solve x(t) for cubic-bezier(.22,.68,.25,1); then evaluate y(t).
function eased(time: number) {
  if (time <= 0 || time >= 1) return clamp(time);
  const bezier = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 14; i++) {
    const t = (lo + hi) / 2;
    if (bezier(t, 0.22, 0.25) < time) lo = t;
    else hi = t;
  }
  return bezier((lo + hi) / 2, 0.68, 1);
}

function transform(node: HTMLElement, x: number, y: number, sx = 1, sy = 1) {
  node.style.transform = `translate(${x}px, ${y}px) scale(${sx}, ${sy})`;
}

// Use the actual source aspect ratio even on a cold tap before decoding.
// Five existing PNGs are 1672×941; scrapyards is 898×706. No asset changes.
function coverRatio(id: string) {
  return id === "scrapyards" ? 898 / 706 : 1672 / 941;
}
function coverWidth(face: Rect, ratio: number) {
  return Math.max(face.w, face.h * ratio);
}
function clearance(a: Rect, b: Rect) {
  return Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h);
}
function room(rect: Rect, face: Rect) {
  return Math.min(rect.x - face.x, rect.y - face.y, face.x + face.w - rect.x - rect.w, face.y + face.h - rect.y - rect.h);
}

function makeExitGhost(part: VisualPart, kind: Part, surface: HTMLElement, face: Rect): PartTrack {
  const node = part.node.cloneNode(true) as HTMLElement;
  node.removeAttribute("id");
  node.removeAttribute("data-motion-part");
  node.setAttribute("data-motion-ghost", kind);
  node.setAttribute("aria-hidden", "true");
  // The ghost is visual only; the original button and text identity persist.
  node.style.cssText = "";
  Object.assign(node.style, {
    width: `${part.rect.w}px`, height: `${part.rect.h}px`, textAlign: part.textAlign,
    position: "absolute", left: "0", top: "0", margin: "0", pointerEvents: "none",
  });
  // React owns the empty host, but never renders its transient children.
  surface.querySelector<HTMLElement>("[data-motion-ghosts]")?.appendChild(node);
  return { kind, node, from: part, base: { ...part.rect, x: face.x, y: face.y }, ghost: true };
}

// One controller per mobile grid. Layout reads occur only at the two FLIP
// boundaries. Each frame writes transforms, opacity and the corrected radius;
// no React renders or synchronous layout reads occur inside the frame loop.
function animateCards(first: Snapshot, last: Snapshot, selected: ServiceId | null) {
  const tracks: CardTrack[] = [];
  const cleanups: (() => void)[] = [];
  let raf = 0;
  let stopped = false;
  function clean(node: HTMLElement, ...properties: string[]) {
    cleanups.push(() => properties.forEach((property) => node.style.removeProperty(property)));
  }
  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    cleanups.forEach((cleanup) => cleanup());
  }
  for (const [id, target] of last) {
    const source = first.get(id);
    if (!source) continue;
    if (sameRect(source.box, target.box) && sameRect(source.face, target.face) && source.mode === target.mode &&
      PARTS.every((kind) => {
        const a = source.parts[kind], b = target.parts[kind];
        return !a && !b || !!a && !!b && sameRect(a.rect, b.rect) && a.opacity > 0.999;
      })) continue;
    const { button, surface, image, face } = target;
    clean(button, "transform", "z-index");
    clean(surface, "transform", "border-radius");
    clean(image, "inset", "left", "top", "width", "height", "transform");
    // A selected card travels above siblings; the departing card is next.
    // No stacking change survives the animation or touches the desktop grid.
    button.style.zIndex = id === selected ? "4" : source.mode === "expanded" ? "3" : "1";
    const ratio = coverRatio(id);
    const w = coverWidth(face, ratio), h = w / ratio;
    Object.assign(image.style, { inset: "auto", left: "50%", top: "50%", width: `${w}px`, height: `${h}px` });
    const parts: PartTrack[] = [];
    for (const kind of PARTS) {
      const from = source.parts[kind], to = target.parts[kind];
      if (to) {
        parts.push({ kind, node: to.node, from, to, base: to.rect, ghost: false });
        clean(to.node, "transform", "opacity");
      } else if (from && from.opacity > 0.001) {
        const ghost = makeExitGhost(from, kind, surface, face);
        parts.push(ghost);
        cleanups.push(() => ghost.node.remove());
      }
    }
    tracks.push({ first: source, last: target, parts, plane: { w, h, ratio } });
  }
  if (!tracks.length) return stop;

  function paint(track: CardTrack, t: number, time: number) {
    const { first: a, last: b, parts, plane } = track;
    const box = mixRect(a.box, b.box, t), face = mixRect(a.face, b.face, t);
    const bx = box.w / b.box.w, by = box.h / b.box.h;
    const sx = face.w / b.face.w, sy = face.h / b.face.h;
    transform(b.button, box.x - b.box.x, box.y - b.box.y, bx, by);
    // The surface can have different bounds from the 44px directory hit area.
    transform(b.surface, (face.x - box.x) / bx - (b.face.x - b.box.x),
      (face.y - box.y) / by - (b.face.y - b.box.y), sx / bx, sy / by);
    const radius = mix(a.radius, b.radius, t);
    b.surface.style.borderRadius = `${radius / sx}px / ${radius / sy}px`;
    // Cover plane scales uniformly in screen space, unlike the parent box.
    // Centered crop matches the current assets' approved object-position.
    const zoom = coverWidth(face, plane.ratio) / plane.w;
    b.image.style.transform = `translate(-50%, -50%) scale(${zoom / sx}, ${zoom / sy})`;

    const occupied: Rect[] = [];
    for (const part of parts) {
      const { from, to, base, node, kind, ghost } = part;
      let rect: Rect, alpha: number;
      if (ghost && from) {
        rect = { ...from.rect, x: from.rect.x + face.x - a.face.x, y: from.rect.y + face.y - a.face.y };
        alpha = from.opacity * (1 - clamp(time / (kind === "icon" ? 0.42 : 0.34)));
      } else if (to) {
        // Text uses its final, unscaled line box. Only the icon changes size.
        // Incoming text stays anchored to the target face until it fits.
        const start = from?.rect ?? { ...to.rect,
          x: a.face.x + to.rect.x - b.face.x,
          y: a.face.y + a.face.h - (b.face.y + b.face.h - to.rect.y),
        };
        const moving = mixRect(start, to.rect, t);
        rect = kind === "icon" ? moving : { ...to.rect,
          x: moving.x + (moving.w - to.rect.w) / 2,
          y: moving.y + (moving.h - to.rect.h) / 2,
        };
        alpha = mix(from?.opacity ?? 0, 1, clamp(time / (kind === "icon" ? 0.42 : 0.5)));
      } else continue;
      // Geometry, not a timer, determines whether a layer can be seen. The
      // 3px ramp fades before collision/crop, including interrupted motions.
      const space = Math.min(room(rect, face), ...occupied.map((other) => clearance(rect, other)));
      alpha *= clamp(space / 3);
      if (alpha > 0.001) occupied.push(rect);
      else alpha = 0;
      node.style.opacity = String(alpha);
      transform(node, (rect.x - face.x) / sx - (base.x - b.face.x),
        (rect.y - face.y) / sy - (base.y - b.face.y), rect.w / base.w / sx, rect.h / base.h / sy);
    }
  }
  const started = performance.now();
  function frame(now: number) {
    if (stopped) return;
    const time = clamp((now - started) / DURATION);
    if (time === 1) { stop(); return; }
    const t = eased(time);
    tracks.forEach((track) => paint(track, t, time));
    raf = requestAnimationFrame(frame);
  }
  // Invert before the browser paints the newly committed grid.
  tracks.forEach((track) => paint(track, 0, 0));
  raf = requestAnimationFrame(frame);
  return stop;
}

export function MobileServices({ services, icons }: MobileServicesProps) {
  const [activeId, setActiveId] = useState<ServiceId | null>(null);
  const groupId = useId();
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<Snapshot | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  const pendingFocus = useRef<HTMLButtonElement | null>(null);
  const portraitActive = isPortrait(activeId) ? activeId : null;
  const directoryActive = activeId !== null && !isPortrait(activeId) ? activeId : null;
  const portraitOrder = portraitActive ? ACTIVE_PORTRAITS[portraitActive] : DEFAULT_PORTRAITS;

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const reduced = window.matchMedia(REDUCED_QUERY);
    const settle = () => {
      before.current = null;
      cancel.current?.();
      cancel.current = null;
    };
    // Only register resize work while mobile is visible. No desktop projection,
    // per-frame loop, or Motion layout nodes exist in this subtree anymore.
    let width = window.innerWidth;
    const onResize = () => {
      // Mobile browser chrome can change only the height during a scroll.
      if (window.innerWidth !== width) {
        width = window.innerWidth;
        settle();
      }
    };
    const onFonts = () => { if (!desktop.matches) settle(); };
    const onBreakpoint = () => {
      settle();
      width = window.innerWidth;
      window.removeEventListener("resize", onResize);
      if (desktop.matches) {
        pendingFocus.current = null;
        setActiveId(null);
      } else window.addEventListener("resize", onResize);
    };
    if (!desktop.matches) window.addEventListener("resize", onResize);
    desktop.addEventListener("change", onBreakpoint);
    reduced.addEventListener("change", settle);
    document.fonts.addEventListener("loadingdone", onFonts);
    return () => {
      settle();
      desktop.removeEventListener("change", onBreakpoint);
      reduced.removeEventListener("change", settle);
      window.removeEventListener("resize", onResize);
      document.fonts.removeEventListener("loadingdone", onFonts);
    };
  }, []);

  useLayoutEffect(() => {
    const first = before.current;
    before.current = null;
    cancel.current?.();
    cancel.current = null;
    if (first && root.current && !window.matchMedia(DESKTOP_QUERY).matches && !window.matchMedia(REDUCED_QUERY).matches) {
      cancel.current = animateCards(first, capture(root.current), activeId);
    }
    const button = pendingFocus.current;
    pendingFocus.current = null;
    if (button?.isConnected && document.activeElement === document.body) {
      button.focus({ preventScroll: true });
    }
  }, [activeId]);

  function toggle(id: ServiceId, event: MouseEvent<HTMLButtonElement>) {
    if (window.matchMedia(DESKTOP_QUERY).matches) return;
    pendingFocus.current = document.activeElement === event.currentTarget ? event.currentTarget : null;
    before.current = root.current && !window.matchMedia(REDUCED_QUERY).matches ? capture(root.current) : null;
    setActiveId((previous) => previous === id ? null : id);
  }

  function renderCard(id: ServiceId, mode: CardMode) {
    const service = services.find((item) => item.id === id);
    if (!service) return null;
    return <MobileServiceCard key={id} service={service} icon={icons[id]} mode={mode}
      descriptionId={`${groupId}-${id}-description`} onClick={(event) => toggle(id, event)} />;
  }

  return (
    <div className={styles.root} ref={root}>
      <div className={styles.portraits} data-expanded={portraitActive !== null}>
        {portraitOrder.map((id) => renderCard(id,
          portraitActive === null ? "compact" : portraitActive === id ? "expanded" : "iconOnly",
        ))}
      </div>
      <div className={styles.directories}>
        {DIRECTORIES.map((id) => renderCard(id,
          directoryActive === null ? "compact" : directoryActive === id ? "expanded" : "compressed",
        ))}
      </div>
    </div>
  );
}

interface MobileServiceCardProps {
  service: ServiceItem;
  icon: IconAsset;
  mode: CardMode;
  descriptionId: string;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

function MobileServiceCard({ service, icon, mode, descriptionId, onClick }: MobileServiceCardProps) {
  const portrait = isPortrait(service.id);
  const expanded = mode === "expanded";
  const stacked = expanded && (service.id === "parts" || service.id === "towing" || service.id === "insurance");
  return (
    <button type="button" className={styles.card} data-service={service.id}
      data-kind={portrait ? "portrait" : "directory"} data-mode={mode}
      aria-label={service.title} aria-expanded={expanded}
      aria-describedby={expanded ? descriptionId : undefined} onClick={onClick}>
      <span className={styles.surface} data-motion-surface>
        <span className={styles.image} data-motion-image aria-hidden="true">
          <Image src={service.image} alt="" fill quality={90} sizes="(max-width: 440px) 85vw, 375px"
            className="object-cover" style={{ objectPosition: service.imagePosition ?? "center" }} />
        </span>
        <span className={styles.overlay} aria-hidden="true" />
        <span className={styles.content} data-stacked={stacked}>
          <span className={styles.primary}>
            <span className={styles.icon} data-motion-part="icon" aria-hidden="true">
              <Image src={icon.src} alt="" width={icon.w} height={icon.h} className={styles.iconImage} unoptimized />
            </span>
            <span className={styles.title} data-motion-part="title">{service.title}</span>
          </span>
          <span id={descriptionId} className={styles.description} data-motion-part="description">{service.description}</span>
        </span>
        <span className={styles.ghosts} data-motion-ghosts aria-hidden="true" />
      </span>
    </button>
  );
}
