import { DesktopServices } from "./DesktopServices";
import { MobileServices } from "./MobileServices";
import { SectionHeading } from "./SectionHeading";
import { serviceIcons, services } from "./services";
import mobileStyles from "./MobileServices.module.css";

export function ServicesSection() {
  return (
    <section
      id="services"
      aria-labelledby="services-title"
      className={`relative isolate overflow-hidden bg-surface bg-[url(/icons/services/services-rings.svg)] bg-[length:745px_745px] bg-[position:center_26px] bg-no-repeat py-section md:bg-[length:1300px_1300px] md:bg-[position:center_-311px] ${mobileStyles.section}`}
    >
      <div className="relative mx-auto max-w-site px-5">
        <SectionHeading id="services-title" title="خدمات" subtitle="كل ما تحتاجه لسيارتك" />
      </div>

      {/* The two layouts are independent and keep their own selection. */}
      <div className="relative mx-auto mt-14 hidden max-w-site px-5 md:block">
        <DesktopServices services={services} icons={serviceIcons} />
      </div>
      <div className="md:hidden">
        <MobileServices services={services} icons={serviceIcons} />
      </div>
    </section>
  );
}
