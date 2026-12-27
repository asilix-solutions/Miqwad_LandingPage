"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MobileNavigation } from "./MobileNavigation";

type HeaderSurface = "top" | "glass";

// Clear at the top of the page, then the same tinted glass over every section.
const glassEdge = "border-border text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),inset_0_-1px_0_rgb(255_255_255/0.08)]";
const surfaceClasses: Record<HeaderSurface, string> = {
  top: `${glassEdge} bg-transparent`,
  glass: `${glassEdge} bg-hero-deep/40 backdrop-blur-[8px]`,
};

export function SiteHeader({ variant = "overlay" }: { variant?: "overlay" | "solid" }) {
  const solid = variant === "solid";
  const homeHrefPrefix = solid ? "/" : "";
  const [surface, setSurface] = useState<HeaderSurface>("top");
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => setSurface(window.scrollY > 8 ? "glass" : "top");
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const href = e.currentTarget.getAttribute("href");
    if (href && href.startsWith("#")) {
      const targetId = href.slice(1);
      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        setOpen(false);
        const offset = window.matchMedia("(min-width: 768px)").matches ? 101 : 67;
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
    <header ref={headerRef} onBlur={(event) => { if (open && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} data-surface={surface} data-menu-open={open} className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,backdrop-filter,border-color] duration-200 motion-reduce:transition-none ${open ? "max-h-dvh overflow-y-auto border-transparent bg-surface text-brand" : solid ? "border-border bg-surface text-brand" : surfaceClasses[surface]}`}>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:right-2 focus:z-10 focus:rounded-control focus:bg-white focus:p-3 focus:text-brand">تخطي إلى المحتوى</a>
      <div className="mx-auto flex h-[67px] max-w-site items-center justify-between px-8 md:h-[101px] md:px-0 min-[768px]:max-[1137px]:mx-8">
        <a href={`${homeHrefPrefix}#hero`} aria-label="مقود — الرئيسية" onClick={() => setOpen(false)}>
          <Image src={open || solid ? "/brand/miqwad-blue.svg" : "/brand/miqwad-white.svg"} alt="مقود" width={100} height={36} className="h-9 w-[100px]" />
        </a>
        <nav aria-label="التنقل الرئيسي" className="hidden md:block">
          <ul className="flex items-center gap-8 text-base font-medium leading-6">
            <li><a href={`${homeHrefPrefix}#hero`} onClick={handleNavClick} aria-current={solid ? undefined : "page"}>الرئيسية</a></li>
            <li><a href={`${homeHrefPrefix}#services`} onClick={handleNavClick}>الخدمات</a></li>
            <li><a href={`${homeHrefPrefix}#how-it-works`} onClick={handleNavClick}>آلية العمل</a></li>
          </ul>
        </nav>
        <a href={`${homeHrefPrefix}#download`} className="hidden h-[35px] w-32 items-center justify-center rounded-control bg-accent text-sm font-medium text-white md:flex">تحميل التطبيق</a>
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
