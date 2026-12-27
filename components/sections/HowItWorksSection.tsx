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
      <div className="mx-auto max-w-site px-5 pt-[54px] pb-[38px] md:px-10 md:pt-[60px] md:pb-[88px]">
        <SectionHeading id="how-it-works-title" title="آلية عمل" subtitle="خليها أسهل مع مقود" />

        <ol className="mt-[53px] flex flex-col md:mx-auto md:mt-10 md:grid md:max-w-[852px] md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="relative flex flex-col items-center text-center">
              <Image src={step.icon} alt="" width={46} height={46} className="size-[46px]" />
              <h3 className="mt-3 text-base leading-[24.8px] font-medium text-[#0B2340] md:mt-[13px]">
                {step.title}
              </h3>
              <p className="text-sm leading-5 text-[#5B6B84] md:mt-1 md:font-supporting md:leading-[18.6px] md:whitespace-nowrap">
                {step.description}
              </p>
              {/* Equal connectors: below the text on mobile, between icon edges (5px clear) on desktop. */}
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="mt-[13px] mb-[17px] h-[59px] w-0.5 bg-[#D8DDE6] md:absolute md:start-[calc(50%+28px)] md:top-[22px] md:m-0 md:h-px md:w-[calc(100%-56px)]"
                />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
