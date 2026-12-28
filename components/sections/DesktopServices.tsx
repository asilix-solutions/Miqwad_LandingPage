"use client";

import Image from "next/image";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { animateCards, captureCards } from "./serviceCardMotion";
import type { Snapshot } from "./serviceCardMotion";
import type { ServiceIcon, ServiceId, ServiceItem } from "./services";
import styles from "./DesktopServices.module.css";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
/** Figma: Smart animate with the "Gentle" spring, which settles in 1022ms. */
const SPRING = { stiffness: 100, damping: 15, duration: 1022 };
/** Lets the pointer cross the grid, or a page scroll under it, without a change. */
const HOVER_DELAY = 60;
const LEAVE_DELAY = 160;

type CardMode = "compact" | "expanded" | "collapsed";
type RowKind = "portrait" | "directory";
interface Row {
  kind: RowKind;
  /** Reading order, so the first card is at the right edge. */
  ids: readonly ServiceId[];
  /** Column shares of the open card and its neighbours, from the Figma widths. */
  open: number;
  closed: number;
}

const ROWS: readonly Row[] = [
  { kind: "portrait", ids: ["parts", "towing", "insurance", "mojaz"], open: 455, closed: 80 },
  { kind: "directory", ids: ["scrapyards", "workshops"], open: 605, closed: 128 },
];

/** Progress of an underdamped spring with a mass of 1. */
function gentleSpring(time: number) {
  const seconds = (time * SPRING.duration) / 1000;
  const decay = SPRING.damping / 2;
  const frequency = Math.sqrt(SPRING.stiffness - decay * decay);
  const angle = frequency * seconds;
  return 1 - Math.exp(-decay * seconds) * (Math.cos(angle) + (decay / frequency) * Math.sin(angle));
}

function columns({ ids, open, closed }: Row, active: ServiceId | null) {
  const rowIsOpen = active !== null && ids.includes(active);
  return ids.map((id) => `minmax(0, ${rowIsOpen ? (id === active ? open : closed) : 1}fr)`).join(" ");
}

function modeOf(id: ServiceId, { ids }: Row, active: ServiceId | null): CardMode {
  if (id === active) return "expanded";
  return active !== null && ids.includes(active) ? "collapsed" : "compact";
}

interface DesktopServicesProps {
  services: readonly ServiceItem[];
  icons: Record<ServiceId, ServiceIcon>;
}

export function DesktopServices({ services, icons }: DesktopServicesProps) {
  const [active, setActive] = useState<ServiceId | null>(null);
  const groupId = useId();
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<Snapshot | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const pointerType = useRef("");

  useLayoutEffect(() => {
    const first = before.current;
    before.current = null;
    cancel.current?.();
    cancel.current = first && root.current
      ? animateCards(first, captureCards(root.current), active, {
        duration: SPRING.duration,
        ease: gentleSpring,
        scaleTitle: true,
      })
      : null;
  }, [active]);

  useEffect(() => {
    const reduced = window.matchMedia(REDUCED_QUERY);
    // Projections are measured in pixels, so they are void once the grid resizes.
    const settle = () => cancel.current?.();
    window.addEventListener("resize", settle);
    reduced.addEventListener("change", settle);
    return () => {
      window.clearTimeout(timer.current);
      settle();
      window.removeEventListener("resize", settle);
      reduced.removeEventListener("change", settle);
    };
  }, []);

  function choose(id: ServiceId | null) {
    window.clearTimeout(timer.current);
    if (id === active) return;
    before.current = root.current && !window.matchMedia(REDUCED_QUERY).matches ? captureCards(root.current) : null;
    setActive(id);
  }

  function chooseLater(id: ServiceId | null, delay: number) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => choose(id), delay);
  }

  function handleClick(id: ServiceId, event: MouseEvent) {
    // A mouse already previews on hover, so its click only opens. Touch and
    // keyboard (detail 0) have no hover and need the click to close as well.
    const byMouse = event.detail > 0 && pointerType.current === "mouse";
    choose(!byMouse && id === active ? null : id);
  }

  function renderCard(id: ServiceId, row: Row) {
    const service = services.find((item) => item.id === id);
    if (!service) return null;
    return (
      <DesktopServiceCard
        key={id}
        service={service}
        icon={icons[id]}
        kind={row.kind}
        mode={modeOf(id, row, active)}
        descriptionId={`${groupId}-${id}`}
        onHover={() => chooseLater(id, HOVER_DELAY)}
        onClick={(event) => handleClick(id, event)}
      />
    );
  }

  return (
    <div className={styles.container}>
      <div
        ref={root}
        className={styles.rows}
        onPointerDown={(event) => { pointerType.current = event.pointerType; }}
        onPointerLeave={(event) => { if (event.pointerType === "mouse") chooseLater(null, LEAVE_DELAY); }}
      >
        {ROWS.map((row) => (
          <div key={row.kind} className={styles.row} style={{ gridTemplateColumns: columns(row, active) }}>
            {row.ids.map((id) => renderCard(id, row))}
          </div>
        ))}
      </div>
    </div>
  );
}

interface DesktopServiceCardProps {
  service: ServiceItem;
  icon: ServiceIcon;
  kind: RowKind;
  mode: CardMode;
  descriptionId: string;
  onHover: () => void;
  onClick: (event: MouseEvent) => void;
}

function DesktopServiceCard({ service, icon, kind, mode, descriptionId, onHover, onClick }: DesktopServiceCardProps) {
  const expanded = mode === "expanded";
  const iconStyle: CSSProperties & Record<"--icon-height", number> = { "--icon-height": icon.h };
  return (
    <button
      type="button"
      className={styles.card}
      data-service={service.id}
      data-kind={kind}
      data-mode={mode}
      aria-expanded={expanded}
      aria-label={service.title}
      aria-describedby={expanded ? descriptionId : undefined}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") onHover(); }}
      onClick={onClick}
    >
      <span className={styles.surface} data-motion-surface>
        <span className={styles.image} data-motion-image aria-hidden="true">
          <Image
            src={service.image}
            alt=""
            fill
            quality={90}
            sizes="(max-width: 1074px) 80vw, 840px"
            className="object-cover"
            style={{ objectPosition: service.imagePosition ?? "center" }}
          />
        </span>
        <span className={styles.overlay} aria-hidden="true" />
        <span className={styles.content}>
          <span className={styles.icon} data-motion-part="icon" aria-hidden="true">
            <Image src={icon.src} alt="" width={icon.w} height={icon.h} className={styles.iconImage} style={iconStyle} unoptimized />
          </span>
          <span className={styles.title} data-motion-part="title">{service.title}</span>
          <span id={descriptionId} className={styles.description} data-motion-part="description">{service.description}</span>
        </span>
        <span className={styles.ghosts} data-motion-ghosts aria-hidden="true" />
      </span>
    </button>
  );
}
