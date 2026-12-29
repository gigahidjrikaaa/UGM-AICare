import type { ResourceCardProps } from "@/components/ui/ResourceCard";
import { SEJIWA, UGM_CRISIS_CENTER, UGM_GMC } from "@/lib/crisisContacts";

export interface PracticeCardProps {
  title: string;
  duration: string;
  goal: string;
  steps: string[];
  cta?: { label: string; href: string };
}

export const selfGuidedPractices: PracticeCardProps[] = [
  {
    title: "Mindful Breathing Reset",
    duration: "5 minutes",
    goal: "Reduce stress spikes",
    steps: [
      "Sit upright, feet grounded. Place a hand on your chest to notice movement.",
      "Breathe in for 4 seconds, hold for 4, exhale for 6. Repeat for 5 cycles.",
      "Notice one thing you can see, hear, and feel to anchor yourself.",
      "Write a quick reflection in your journal about what shifted.",
    ],
    cta: { label: "Start breathing timer", href: "/activities?play=box-breathing" },
  },
  {
    title: "Two-Line Journal Check-In",
    duration: "3 minutes",
    goal: "Spot emotional patterns",
    steps: [
      "Write one sentence about something that felt heavy today.",
      "Follow with one sentence about something that gave you energy or relief.",
      "Optional: jot a next-step intention for tomorrow.",
      "Revisit in a week to notice recurring themes and improvements.",
    ],
    cta: { label: "Open journal", href: "/journaling" },
  },
  {
    title: "Night-Time Wind Down",
    duration: "10 minutes",
    goal: "Ease busy thoughts before bed",
    steps: [
      "Dim screens and lights. Play soft audio or white noise.",
      "List three things you handled today, even the small wins.",
      "Write down worries for tomorrow, then schedule when you'll handle them.",
      "Try progressive muscle relaxation: tense and release each muscle group from toes to head.",
    ],
    cta: { label: "Try a body-scan wind-down", href: "/activities?play=body-scan" },
  },
];

export const ugmResources: ResourceCardProps[] = [
  {
    name: UGM_GMC.name,
    description: UGM_GMC.description,
    targetAudience: UGM_GMC.targetAudience,
    servicesOffered: [...UGM_GMC.servicesOffered],
    address: UGM_GMC.address,
    phone: UGM_GMC.displayPhone,
    telHref: UGM_GMC.telHref,
    whatsapp: UGM_GMC.whatsappDigits,
    whatsappHref: UGM_GMC.whatsappHref,
    website: UGM_GMC.website,
    operatingHours: UGM_GMC.operatingHours,
    tone: "mist",
  },
  {
    name: "HPU UGM (Health Promoting University)",
    description:
      "Workshops, peer programmes, and health consultations to support a thriving campus community.",
    targetAudience: "UGM community",
    servicesOffered: ["Mental Health Programs", "Workshops", "Peer Support"],
    address: "Jl. Mahoni, Sekip Utara, Yogyakarta",
    phone: "+62 (0274) 552406",
    website: "https://hpu.ugm.ac.id",
    operatingHours: "Office hours (check events for schedule)",
    tone: "sage",
  },
  {
    name: "Faculty of Psychology Counseling (PPM)",
    description:
      "Licensed counselors offer individual and group sessions by appointment.",
    targetAudience: "Students, staff, public",
    servicesOffered: ["Individual Counseling", "Group Counseling", "Psychological Assessment"],
    address: "Fakultas Psikologi UGM, Bulaksumur",
    phone: "+62 (0274) 550435",
    email: "ppm.psikologi@ugm.ac.id",
    website: "https://psikologi.ugm.ac.id/ppm",
    tone: "mist",
  },
  {
    name: UGM_CRISIS_CENTER.title,
    description: UGM_CRISIS_CENTER.descriptionEn,
    targetAudience: "UGM students",
    servicesOffered: ["Crisis Support", "Emergency Response"],
    phone: UGM_CRISIS_CENTER.displayPhone,
    telHref: UGM_CRISIS_CENTER.telHref,
    whatsapp: UGM_CRISIS_CENTER.whatsappDigits,
    whatsappHref: UGM_CRISIS_CENTER.whatsappHref,
    website: UGM_CRISIS_CENTER.website,
    operatingHours: UGM_CRISIS_CENTER.hours,
    tone: "terracotta",
  },
];

export const nationalResources: ResourceCardProps[] = [
  {
    name: `SEJIWA ${SEJIWA.displayPhone}`,
    description: SEJIWA.descriptionEn,
    targetAudience: "Anyone in Indonesia",
    servicesOffered: ["Counseling", "Crisis Support"],
    phone: SEJIWA.displayPhone,
    telHref: SEJIWA.telHref,
    website: SEJIWA.website,
    operatingHours: SEJIWA.hours,
    notes: SEJIWA.extensionHintEn,
    tone: "terracotta",
  },
  {
    name: "LISA Suicide Prevention (Bahasa)",
    description: "Confidential suicide-prevention helpline in Bahasa Indonesia.",
    targetAudience: "Individuals in crisis",
    phone: "+62 811 3855 472",
    tone: "terracotta",
  },
  {
    name: "LISA Suicide Prevention (English)",
    description: "English-language suicide-prevention helpline.",
    targetAudience: "International students & English speakers",
    phone: "+62 811 3815 472",
    tone: "terracotta",
  },
  {
    name: "SAPA 129: Ministry of Women & Child Protection",
    description: "Report violence or seek guidance for women and children.",
    targetAudience: "Women & children",
    servicesOffered: ["Violence Reporting", "Counseling"],
    phone: "129",
    whatsapp: "628119129129",
    website: "https://sap129.id",
    tone: "mist",
  },
];
