"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MobileNavigation } from "./MobileNavigation";
import styles from "./SiteHeader.module.css";

const NAV_ITEMS = [
  { id: "hero", label: "الرئيسية" },
  { id: "services", label: "الخدمات" },
  { id: "how-it-works", label: "آلية العمل" },
] as const;

type SectionId = (typeof NAV_ITEMS)[number]["id"];

/** Hero bottom, in px from the viewport top, at which the capsule forms: before any light section reaches it. */
const PILL_THRESHOLD = 250;

export function SiteHeader({ variant = "overlay" }: { variant?: "overlay" | "solid" }) {
  const solid = variant === "solid";
  const homeHrefPrefix = solid ? "/" : "";
  const [scrolled, setScrolled] = useState(false);
  const [pill, setPill] = useState(false);
  const [activeId, setActiveId] = useState<SectionId>("hero");
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLUListElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (solid) return;
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [solid]);

  useEffect(() => {
    if (solid) return;
    const heroObserver = new IntersectionObserver(
      ([entry]) => setPill(!entry.isIntersecting),
      { rootMargin: `-${PILL_THRESHOLD}px 0px 0px 0px` },
    );
    // A section counts as reached once its top passes 40% of the viewport, and stays so
    // after leaving the screen. The last one reached is the one being read.
    const reached = new Set<string>();
    const readingObserver = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) reached.add(target.id);
          else reached.delete(target.id);
        }
        setActiveId(NAV_ITEMS.findLast(({ id }) => reached.has(id))?.id ?? "hero");
      },
      { rootMargin: "99999px 0px -60% 0px" },
    );
    for (const { id } of NAV_ITEMS) {
      const section = document.getElementById(id);
      if (!section) continue;
      if (id === "hero") heroObserver.observe(section);
      readingObserver.observe(section);
    }
    return () => {
      heroObserver.disconnect();
      readingObserver.disconnect();
    };
  }, [solid]);

  useEffect(() => {
    const list = navRef.current;
    if (!list) return;
    const place = () => {
      const link = list.querySelector<HTMLElement>(`[data-section="${activeId}"]`);
      const indicator = indicatorRef.current;
      if (!link || !indicator) return;
      indicator.style.scale = `${link.offsetWidth} 1`;
      indicator.style.translate = `${link.offsetLeft}px`;
    };
    place();
    // Also covers late font loading and the desktop nav appearing on resize.
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeId]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const href = e.currentTarget.getAttribute("href");
    if (href && href.startsWith("#")) {
      const targetId = href.slice(1);
      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        setOpen(false);
        // Leaves the section heading just below the floating capsule.
        const offset = window.matchMedia("(min-width: 768px)").matches ? 44 : 24;
        const targetPosition = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: targetPosition, behavior: "smooth" });
      }
    }
  };

  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia("(min-width: 768px)");
    const closeAtDesktop = () => { if (media.matches) setOpen(false); };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const outsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    document.addEventListener("pointerdown", outsideClick);
    media.addEventListener("change", closeAtDesktop);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("pointerdown", outsideClick);
      media.removeEventListener("change", closeAtDesktop);
    };
  }, [open]);

  return (
    <header ref={headerRef} onBlur={(event) => { if (open && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} data-scrolled={scrolled} data-pill={pill && !open} data-menu-open={open} className={`fixed inset-x-0 top-0 z-50 border-b ${styles.header} ${open ? "max-h-dvh overflow-y-auto border-transparent bg-surface text-brand" : solid ? "border-border bg-surface text-brand" : "pointer-events-none border-transparent text-white"}`}>
      {!solid && !open && <div aria-hidden="true" className={styles.shell} />}
      <a href="#main-content" className="sr-only pointer-events-auto focus:not-sr-only focus:absolute focus:top-2 focus:right-2 focus:z-10 focus:rounded-control focus:bg-white focus:p-3 focus:text-brand">تخطي إلى المحتوى</a>
      <div className={`flex items-center justify-between *:pointer-events-auto ${styles.row}`}>
        <a href={`${homeHrefPrefix}#hero`} aria-label="مقود — الرئيسية" onClick={() => setOpen(false)} className={styles.rowStart}>
          <Image src={open || solid ? "/brand/miqwad-blue.svg" : "/brand/miqwad-white.svg"} alt="مقود" width={100} height={36} className="h-9 w-[100px]" />
        </a>
        <nav aria-label="التنقل الرئيسي" className="hidden md:block">
          <ul ref={navRef} className="relative flex items-center gap-8 text-base font-medium leading-6">
            {NAV_ITEMS.map(({ id, label }) => (
              <li key={id}>
                <a data-section={id} href={`${homeHrefPrefix}#${id}`} onClick={handleNavClick} aria-current={!solid && activeId === id ? "location" : undefined}>{label}</a>
              </li>
            ))}
            {!solid && <li aria-hidden="true" className="contents"><span ref={indicatorRef} className={styles.indicator} /></li>}
          </ul>
        </nav>
        <a href={`${homeHrefPrefix}#download`} className={`hidden h-[35px] w-32 items-center justify-center bg-accent text-sm font-medium text-white md:flex ${styles.cta} ${styles.rowEnd}`}>تحميل التطبيق</a>
        <button ref={triggerRef} type="button" aria-expanded={open} aria-controls="mobile-navigation" aria-label={open ? "إغلاق القائمة" : "فتح القائمة"} onClick={() => setOpen(!open)} className="relative -ms-3 flex size-11 items-center justify-center rounded-control md:hidden">
          <span aria-hidden="true" className={`absolute h-[1.5px] w-5 bg-current ${open ? "rotate-45" : "-translate-y-[6px]"}`} />
          {!open && <span aria-hidden="true" className="absolute h-[1.5px] w-5 bg-current" />}
          <span aria-hidden="true" className={`absolute h-[1.5px] w-5 bg-current ${open ? "-rotate-45" : "translate-y-[6px]"}`} />
        </button>
      </div>
      {open ? <MobileNavigation homeHrefPrefix={homeHrefPrefix} onClose={() => setOpen(false)} onNavClick={solid ? undefined : handleNavClick} /> : <div id="mobile-navigation" hidden />}
    </header>
  );
}
