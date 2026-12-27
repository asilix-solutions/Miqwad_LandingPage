import Image from "next/image";
import { SectionHeading } from "./SectionHeading";

const steps = [
  {
    icon: "/icons/how-it-works/steering.svg",
    title: "اختر الخدمة",
    description: "اختر ما تحتاجه لسيارتك.",
  },
  {
    icon: "/icons/how-it-works/search.svg",
    title: "اطلب أو ابحث",
    description: "أكمل طلبك أو ابحث عن الخدمة المناسبة.",
  },
  {
    icon: "/icons/how-it-works/miqwad-complete.svg",
    title: "خل الباقي على مقود",
    description: "تابع طلبك حتى تحصل على الخدمة.",
  },
] as const;

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="border-b border-border bg-app"
    >
      <div className="mx-auto max-w-site px-5 pt-[54px] pb-[38px] md:pt-[60px] md:pb-[88px]">
        <SectionHeading id="how-it-works-title" title="آلية عمل" subtitle="خليها أسهل مع مقود" />

        {/* Spans the services grid above; item widths keep Figma's icon spacing relative to that grid (284 of 753). */}
        <ol className="mt-[53px] flex flex-col md:mt-10 md:flex-row md:justify-between">
          {steps.map((step, index) => (
            <li key={step.title} className="relative flex flex-col items-center text-center md:w-[27.3%] lg:w-[24.6%]">
              <Image src={step.icon} alt="" width={64} height={64} className="size-[46px] lg:size-16" />
              <h3 className="mt-3 text-base leading-[24.8px] font-medium text-[#0B2340] md:mt-[13px] lg:mt-4 lg:text-xl">
                {step.title}
              </h3>
              <p className="text-sm leading-5 text-[#5B6B84] md:mt-1 md:font-supporting md:leading-[18.6px] md:whitespace-nowrap lg:text-base lg:leading-[22px]">
                {step.description}
              </p>
              {/* Equal connectors: below the text on mobile, between icon edges (5px clear) on desktop. */}
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="mt-[13px] mb-[17px] h-[59px] w-0.5 bg-[#D8DDE6] md:absolute md:start-[calc(50%+28px)] md:top-[22px] md:m-0 md:h-px md:w-[calc(133.15%-56px)] lg:start-[calc(50%+37px)] lg:top-[31px] lg:w-[calc(153.25%-74px)]"
                />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
