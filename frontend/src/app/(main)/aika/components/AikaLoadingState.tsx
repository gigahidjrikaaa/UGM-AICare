'use client';

import Image from 'next/image';

/**
 * Full-screen loading indicator for Aika Chat initialization & auth checks.
 */
export function AikaLoadingState() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-linear-to-br from-[#001d58]/95 via-[#0a2a6e]/95 to-[#173a7a]/95 text-white">
      <div className="text-center">
        <div className="inline-block w-16 h-16 relative">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#FFCA40]" />
          <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center">
            <Image src="/UGM_Lambang.png" alt="UGM" width={32} height={32} />
          </div>
        </div>
        <p className="mt-4 text-lg">Loading Aika...</p>
      </div>
    </div>
  );
}
