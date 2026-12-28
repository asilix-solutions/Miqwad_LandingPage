export type ServiceId =
  | "mojaz"
  | "insurance"
  | "towing"
  | "parts"
  | "workshops"
  | "scrapyards";

export interface ServiceItem {
  id: ServiceId;
  title: string;
  description: string;
  image: string;
  /** Optional object-position override for the background image. */
  imagePosition?: string;
}

export interface ServiceIcon {
  src: string;
  w: number;
  h: number;
}

export const services: readonly ServiceItem[] = [
  {
    id: "mojaz",
    title: "تقرير موجز",
    description:
      "الاطلاع على تقرير تاريخ المركبة لفهم حالتها وسجلها قبل الشراء أو التقييم.",
    image: "/images/services/موجز.png",
  },
  {
    id: "insurance",
    title: "التأمين",
    description:
      "مقارنة عروض وأسعار تأمين السيارات من شركات التأمين المتاحة، واختيار التغطية والعرض الأنسب، ثم إكمال عملية الشراء إلكترونياً.",
    image: "/images/services/التأمين.png",
  },
  {
    id: "towing",
    title: "سطحة نقل",
    description:
      "طلب سطحة نقل لسيارتك عند الحاجة، مع تتبع حالة الطلب والوصول بسهولة.",
    image: "/images/services/السطحة.png",
  },
  {
    id: "parts",
    title: "سوق قطع الغيار",
    description:
      "شراء قطع غيار جديدة لسيارتك من المتاجر المتاحة، مع البحث عن القطعة المناسبة ومقارنة الخيارات والأسعار.",
    image: "/images/services/سوق قطع الغيار.png",
  },
  {
    id: "workshops",
    title: "دليل الورش",
    description:
      "استكشاف الورش ومراكز الصيانة المناسبة، ومعرفة الخدمات المتوفرة ومعلومات التواصل.",
    image: "/images/services/ورش.png",
  },
  {
    id: "scrapyards",
    title: "دليل التشاليح",
    description:
      "البحث عن التشاليح وقطع الغيار المستعملة المتوفرة، مع معرفة المعلومات المرتبطة بها ومواقعها.",
    image: "/images/services/تشليح.png",
  },
];

export const serviceIcons: Record<ServiceId, ServiceIcon> = {
  mojaz: { src: "/icons/services/service-mojaz.svg", w: 42, h: 50 },
  insurance: { src: "/icons/services/service-insurance.svg", w: 42, h: 50 },
  towing: { src: "/icons/services/service-towing.svg", w: 78, h: 50 },
  parts: { src: "/icons/services/service-parts-market.svg", w: 50, h: 58 },
  workshops: { src: "/icons/services/service-workshops.svg", w: 50, h: 50 },
  scrapyards: { src: "/icons/services/service-scrapyards.svg", w: 50, h: 48 },
};
