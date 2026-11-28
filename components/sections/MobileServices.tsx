import Image from "next/image";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { LayoutGroup, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import type { Transition } from "motion/react";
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

// Reading order is RTL, including in the redistributed row of three.
// All portrait cards remain in one keyed grid, even when their row changes.
const DEFAULT_PORTRAITS: readonly PortraitId[] = ["parts", "towing", "insurance", "mojaz"];
const ACTIVE_PORTRAITS: Record<PortraitId, readonly PortraitId[]> = {
  parts: ["parts", "insurance", "towing", "mojaz"],
  towing: ["towing", "insurance", "parts", "mojaz"],
  mojaz: ["towing", "parts", "insurance", "mojaz"],
  insurance: ["towing", "parts", "mojaz", "insurance"],
};
const DIRECTORIES: readonly DirectoryId[] = ["workshops", "scrapyards"];
const DESKTOP_QUERY = "(min-width: 48rem)";

const MOBILE_LAYOUT = {
  type: "tween",
  duration: 0.4,
  ease: [0.22, 1, 0.36, 1],
} satisfies Transition;

function isPortrait(id: ServiceId | null): id is PortraitId {
  return id !== null && id !== "workshops" && id !== "scrapyards";
}

export function MobileServices({ services, icons }: MobileServicesProps) {
  const [activeId, setActiveId] = useState<ServiceId | null>(null);
  const groupId = useId();
  const reduceMotion = useReducedMotion();
  const pendingFocus = useRef<HTMLButtonElement | null>(null);
  const portraitActive = isPortrait(activeId) ? activeId : null;
  const directoryActive = activeId !== null && !isPortrait(activeId) ? activeId : null;
  const portraitOrder = portraitActive ? ACTIVE_PORTRAITS[portraitActive] : DEFAULT_PORTRAITS;

  // Selection is mobile-only. A desktop round-trip starts mobile collapsed,
  // without dispatching any event or state update to the existing desktop grid.
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        pendingFocus.current = null;
        setActiveId(null);
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  // A keyed DOM move can blur a focused button in some browsers. Restore only
  // the same control if the move lost focus, never steal focus from another one.
  useLayoutEffect(() => {
    const button = pendingFocus.current;
    pendingFocus.current = null;
    if (button?.isConnected && document.activeElement === document.body) {
      button.focus({ preventScroll: true });
    }
  }, [activeId]);

  function toggle(id: ServiceId, event: MouseEvent<HTMLButtonElement>) {
    pendingFocus.current = document.activeElement === event.currentTarget ? event.currentTarget : null;
    setActiveId((previous) => previous === id ? null : id);
  }

  function renderCard(id: ServiceId, mode: CardMode) {
    const service = services.find((item) => item.id === id);
    if (!service) return null;
    return (
      <MobileServiceCard
        key={id}
        service={service}
        icon={icons[id]}
        mode={mode}
        descriptionId={`${groupId}-${id}-description`}
        reduceMotion={reduceMotion === true}
        onClick={(event) => toggle(id, event)}
      />
    );
  }

  return (
    <div className={styles.root}>
      <LayoutGroup id={groupId}>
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
      </LayoutGroup>
    </div>
  );
}

interface MobileServiceCardProps {
  service: ServiceItem;
  icon: IconAsset;
  mode: CardMode;
  descriptionId: string;
  reduceMotion: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

function MobileServiceCard({ service, icon, mode, descriptionId, reduceMotion, onClick }: MobileServiceCardProps) {
  const portrait = isPortrait(service.id);
  const expanded = mode === "expanded";
  const compressed = mode === "compressed";
  const showTitle = mode === "compact" || expanded;
  const stacked = expanded && (service.id === "parts" || service.id === "towing" || service.id === "insurance");
  const layout = reduceMotion ? false : true;
  const layoutTransition = reduceMotion ? { duration: 0 } : MOBILE_LAYOUT;
  // Full-width image budget permits opening a card without a visibly low-res
  // intermediate. The wrapper is capped at 375px, including on wider mobiles.
  const imageSizes = "(max-width: 440px) 85vw, 375px";

  return (
    <m.button
      type="button"
      className={styles.card}
      data-service={service.id}
      data-kind={portrait ? "portrait" : "directory"}
      data-mode={mode}
      aria-label={service.title}
      aria-expanded={expanded}
      aria-describedby={expanded ? descriptionId : undefined}
      onClick={onClick}
      layout={layout}
      initial={false}
      transition={{ layout: layoutTransition }}
    >
      <m.span
        className={styles.surface}
        layout={layout}
        transition={{ layout: layoutTransition }}
        style={{ borderRadius: compressed ? 8 : 16 }}
      >
        <span className={styles.image} aria-hidden="true">
          <Image
            src={service.image}
            alt=""
            fill
            quality={90}
            sizes={imageSizes}
            className="object-cover"
            style={{ objectPosition: service.imagePosition ?? "center" }}
          />
        </span>
        <span className={styles.overlay} aria-hidden="true" />
        {!compressed && (
          <span className={styles.content} data-stacked={stacked}>
            <span className={styles.primary}>
              <m.span
                className={styles.icon}
                layout={layout}
                transition={{ layout: layoutTransition }}
                aria-hidden="true"
              >
                <Image
                  src={icon.src}
                  alt=""
                  width={icon.w}
                  height={icon.h}
                  className={styles.iconImage}
                  unoptimized
                />
              </m.span>
              {showTitle && (
                <span key={mode} className={styles.title}>{service.title}</span>
              )}
            </span>
            {expanded && (
              <span id={descriptionId} className={styles.description}>{service.description}</span>
            )}
          </span>
        )}
      </m.span>
    </m.button>
  );
}
