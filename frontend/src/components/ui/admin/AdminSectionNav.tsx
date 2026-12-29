"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const careViews = [
  { href: "/admin/cases", label: "Cases" },
  { href: "/admin/flags", label: "Flagged conversations" },
  { href: "/admin/quick-triage", label: "Create case" },
];

const outreachViews = [
  { href: "/admin/outreach", label: "Outreach" },
  { href: "/admin/campaigns", label: "Campaigns" },
  { href: "/admin/email-templates", label: "Email templates" },
];

export function CareQueueNav() {
  return <AdminSectionNav label="Care Queue views" views={careViews} />;
}

export function OutreachNav() {
  return <AdminSectionNav label="Outreach views" views={outreachViews} />;
}

function AdminSectionNav({ label, views }: { label: string; views: typeof careViews }) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="flex flex-wrap gap-x-4 gap-y-1 border-b border-white/10">
      {views.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={`inline-flex min-h-11 items-center border-b-2 px-2 text-sm font-medium transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] ${
            pathname === href
              ? "border-[#FFCA40] text-[#FFCA40]"
              : "border-transparent text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
