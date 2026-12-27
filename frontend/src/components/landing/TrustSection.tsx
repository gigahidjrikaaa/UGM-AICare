"use client";

import Image from 'next/image';
import { useI18n } from '@/i18n/I18nProvider';

const partners = [
  { name: "Universitas Gadjah Mada", logo: "/UGM_Lambang.png" },
  { name: "DTETI UGM", logo: "/DTETI_Logo.png" }
];

export default function TrustSection() {
  const { t } = useI18n();

  return (
    <section className="py-10 bg-transparent border-y border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
           
           <div className="text-sm font-bold text-[#FFCA40] uppercase tracking-widest whitespace-nowrap">
              {t('landing.trust.title', 'Bersama UGM')}
           </div>

           <div className="flex items-center gap-12">
              {partners.map((partner) => {
                const isLightAsset = partner.logo === '/DTETI_Logo.png';
                return (
                  <div key={partner.name} className="flex items-center gap-4">
                    <div
                      className={
                        isLightAsset
                          ? 'relative h-12 w-16 rounded-xl bg-white/95 px-2 py-1.5 shadow-sm'
                          : 'relative h-12 w-12'
                      }
                    >
                      <Image
                        src={partner.logo}
                        alt={partner.name}
                        fill
                        className={
                          isLightAsset
                            ? 'object-contain p-1'
                            : 'object-contain drop-shadow-[0_0_12px_rgba(255,255,255,0.2)]'
                        }
                      />
                    </div>
                    <span className="text-white font-bold text-sm hidden sm:block tracking-wide">
                      {partner.name}
                    </span>
                  </div>
                );
              })}
           </div>

           <div className="hidden md:flex items-center gap-6">
              <div className="pl-6 border-l border-white/10">
                 <div className="text-2xl font-bold text-white">{t('landing.trust.kpi.private', 'Mengutamakan privasi')}</div>
                 <div className="text-xs text-slate-400">{t('landing.trust.kpi.free', 'Untuk mahasiswa UGM')}</div>
              </div>
           </div>

        </div>
      </div>
    </section>
  );
}
