"use client";

import Image from "next/image";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { animateCards, captureCards } from "./serviceCardMotion";
import type { Snapshot } from "./serviceCardMotion";
import type { ServiceIcon, ServiceId, ServiceItem } from "./services";
import styles from "./MobileServices.module.css";

type PortraitId = Exclude<ServiceId, "workshops" | "scrapyards">;
type DirectoryId = Extract<ServiceId, "workshops" | "scrapyards">;
type CardMode = "compact" | "expanded" | "iconOnly" | "compressed";

interface MobileServicesProps {
  services: readonly ServiceItem[];
  icons: Record<ServiceId, ServiceIcon>;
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

function isPortrait(id: ServiceId | null): id is PortraitId {
  return id !== null && id !== "workshops" && id !== "scrapyards";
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
      cancel.current = animateCards(first, captureCards(root.current), activeId, { duration: DURATION });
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
    before.current = root.current && !window.matchMedia(REDUCED_QUERY).matches ? captureCards(root.current) : null;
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
  icon: ServiceIcon;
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
