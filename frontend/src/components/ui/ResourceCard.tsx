import React from 'react';
import Image from 'next/image';
import {
  FiClock,
  FiExternalLink,
  FiGlobe,
  FiInfo,
  FiMail,
  FiMapPin,
  FiMessageSquare,
  FiPhone,
  FiUsers,
} from '@/icons';
import {
  SanctuaryBadge,
  SanctuaryCard,
  type SanctuaryTone,
} from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import { toTelHref, toWhatsAppHref } from '@/lib/crisisContacts';

export interface ResourceCardProps {
  name: string;
  description: string;
  targetAudience?: string;
  servicesOffered?: string[];
  phone?: string;
  telHref?: string;
  whatsapp?: string;
  whatsappHref?: string;
  email?: string;
  website?: string;
  address?: string;
  operatingHours?: string;
  notes?: string;
  logoUrl?: string;
  category?: 'UGM' | 'National' | 'International';
  tone?: Extract<SanctuaryTone, 'mist' | 'terracotta' | 'sage'>;
}

const HEADING_COLOR: Record<'mist' | 'terracotta' | 'sage', string> = {
  mist: 'text-white',
  terracotta: 'text-[#F7C6B6]',
  sage: 'text-[#B8E6D6]',
};

const DOT_COLOR: Record<'mist' | 'terracotta' | 'sage', string> = {
  mist: 'bg-[#8BB8E8]',
  terracotta: 'bg-[#E88D72]',
  sage: 'bg-[#6EC4A7]',
};

const ICON_COLOR: Record<'mist' | 'terracotta' | 'sage', string> = {
  mist: 'text-[#8BB8E8]',
  terracotta: 'text-[#E88D72]',
  sage: 'text-[#6EC4A7]',
};

const LINK_CLASS = `inline-flex min-h-8 items-center gap-1 rounded-sm text-slate-200 underline decoration-white/20 underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:decoration-[#FFCA40]/60 ${SANCTUARY_MOTION.control} ${FOCUS_RING}`;

const ResourceCard: React.FC<ResourceCardProps> = ({
  name,
  description,
  targetAudience,
  servicesOffered,
  phone,
  telHref,
  whatsapp,
  whatsappHref,
  email,
  website,
  address,
  operatingHours,
  notes,
  logoUrl,
  tone = 'mist',
}) => {
  const resolvedTelHref =
    telHref ??
    (phone ? toTelHref(phone.replace(/\bext\.?\s*\d+.*$/i, '')) : undefined);
  const resolvedWhatsAppHref =
    whatsappHref ?? (whatsapp ? toWhatsAppHref(whatsapp) : undefined);
  const borderClass =
    tone === 'terracotta' ? 'border-[#E88D72]/25' : 'border-white/10';

  return (
    <SanctuaryCard
      padding="md"
      className={`flex h-full flex-col ${borderClass}`}
    >
      {logoUrl ? (
        <div className="mb-3">
          <Image
            src={logoUrl}
            alt={`${name} logo`}
            className="h-12 w-auto rounded object-contain"
            width={48}
            height={48}
            style={{ width: 'auto', height: '3rem' }}
            priority
          />
        </div>
      ) : null}

      <div className="flex items-start gap-2.5">
        <span
          className={`mt-2 h-2 w-2 shrink-0 rounded-full ${DOT_COLOR[tone]}`}
          aria-hidden="true"
        />
        <h3 className={`text-base font-semibold leading-snug ${HEADING_COLOR[tone]}`}>
          {name}
        </h3>
      </div>

      <p className="mt-2 grow text-sm leading-relaxed text-slate-300">
        {description}
      </p>

      {targetAudience ? (
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
          <FiUsers className={`shrink-0 ${ICON_COLOR[tone]}`} aria-hidden="true" />
          <span>For: {targetAudience}</span>
        </div>
      ) : null}

      {servicesOffered && servicesOffered.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {servicesOffered.map((service) => (
            <SanctuaryBadge key={service} tone={tone}>
              {service}
            </SanctuaryBadge>
          ))}
        </div>
      ) : null}

      <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3.5 text-sm text-slate-300">
        {operatingHours ? (
          <div className="flex items-start gap-2.5">
            <FiClock className="mt-1 shrink-0 text-slate-400" size={14} aria-hidden="true" />
            <span className="leading-relaxed">{operatingHours}</span>
          </div>
        ) : null}

        {address ? (
          <div className="flex items-start gap-2.5">
            <FiMapPin className="mt-1 shrink-0 text-slate-400" size={14} aria-hidden="true" />
            <span className="leading-relaxed">{address}</span>
          </div>
        ) : null}

        {phone && resolvedTelHref ? (
          <div className="flex items-center gap-2.5">
            <FiPhone className="shrink-0 text-slate-400" size={14} aria-hidden="true" />
            <a
              href={resolvedTelHref}
              className={`${LINK_CLASS} font-mono tabular-nums`}
            >
              {phone}
            </a>
          </div>
        ) : null}

        {whatsapp && resolvedWhatsAppHref ? (
          <div className="flex items-center gap-2.5">
            <FiMessageSquare className="shrink-0 text-slate-400" size={14} aria-hidden="true" />
            <a
              href={resolvedWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${LINK_CLASS} font-mono tabular-nums`}
            >
              <span>WhatsApp: {whatsapp}</span>
              <FiExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        ) : null}

        {email ? (
          <div className="flex items-center gap-2.5">
            <FiMail className="shrink-0 text-slate-400" size={14} aria-hidden="true" />
            <a href={`mailto:${email}`} className={`${LINK_CLASS} truncate`}>
              {email}
            </a>
          </div>
        ) : null}

        {website ? (
          <div className="flex items-center gap-2.5">
            <FiGlobe className="shrink-0 text-slate-400" size={14} aria-hidden="true" />
            <a
              href={website.startsWith('http') ? website : `https://${website}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${LINK_CLASS} min-w-0`}
            >
              <span className="truncate">{website}</span>
              <FiExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        ) : null}

        {notes ? (
          <div className="mt-2 flex items-start gap-2 rounded-lg bg-[#021029]/70 px-3 py-2 text-xs text-slate-300">
            <FiInfo className={`mt-0.5 shrink-0 ${ICON_COLOR[tone]}`} size={13} aria-hidden="true" />
            <span className="leading-relaxed">{notes}</span>
          </div>
        ) : null}
      </div>
    </SanctuaryCard>
  );
};

export default ResourceCard;
