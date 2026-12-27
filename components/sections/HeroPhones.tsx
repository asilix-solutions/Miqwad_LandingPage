"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import * as m from "motion/react-m";
import { LazyMotion, MotionConfig } from "motion/react";
import styles from "./HeroSection.module.css";

const loadMotionFeatures = () =>
  import("@/lib/motion-features").then((module) => module.default);

/** Visible float: distance in px, duration and per-phone offset in seconds. */
const FLOAT = { distance: 12, duration: 5, stagger: 0.8 } as const;

function FloatingPhone({ order = 0, className = "", children }: {
  order?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <m.div
      initial={{ y: 0 }}
      animate={{ y: [0, -FLOAT.distance, 0] }}
      transition={{
        duration: FLOAT.duration,
        ease: "easeInOut",
        repeat: Infinity,
        delay: order * FLOAT.stagger,
      }}
      className={`${styles.composition} ${className}`}
    >
      {children}
    </m.div>
  );
}

export function HeroPhones() {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion="user">
        {/* Desktop: one composite image; the Hero boundary crops its lower part. */}
        <div className="absolute inset-x-0 top-0 hidden md:block">
          <FloatingPhone>
            <Image src="/images/hero/phones.png" alt="" width={2017} height={2048} sizes="426px" className="h-auto w-full" />
          </FloatingPhone>
        </div>
        {/* Mobile: the same artwork split into two staggered phones. */}
        <div className="absolute inset-0 md:hidden">
          <FloatingPhone order={1} className="absolute inset-0">
            <Image src="/images/hero/phones.png" alt="" width={2017} height={2048} sizes="(max-width: 440px) 78vw, 342px" className="absolute top-[12.335%] left-[11.4%] h-auto w-[77.72%] max-w-none [clip-path:polygon(49%_0,100%_0,100%_100%,44%_100%,49%_70%)]" />
          </FloatingPhone>
          <FloatingPhone className="absolute inset-0">
            <Image src="/images/hero/phones.png" alt="" width={2017} height={2048} sizes="(max-width: 440px) 87vw, 380px" className="absolute top-0 left-[8.636%] h-auto w-[86.34%] max-w-none [clip-path:polygon(0_0,49%_0,49%_70%,44%_100%,0_100%)]" />
          </FloatingPhone>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
