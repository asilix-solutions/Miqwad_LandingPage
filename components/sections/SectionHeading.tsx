import Image from "next/image";

interface SectionHeadingProps {
  id: string;
  /** Leading words of the title; the brand name is always appended in the accent color. */
  title: string;
  subtitle: string;
}

/** Shared landing-section heading, so every section keeps the same type scale. */
export function SectionHeading({ id, title, subtitle }: SectionHeadingProps) {
  return (
    <div className="text-center">
      <h2
        id={id}
        className="flex items-center justify-center gap-2.5 text-[30px] leading-[31px] font-semibold text-brand"
      >
        <Image src="/icons/miqwad-mark.svg" alt="" width={26} height={25} className="h-[25px] w-auto shrink-0" />
        <span>
          {title} <span className="text-accent">مقود</span>
        </span>
      </h2>
      <p className="mt-3 text-[22px] leading-[26px] font-semibold text-[#0B2340] md:font-normal">{subtitle}</p>
    </div>
  );
}
