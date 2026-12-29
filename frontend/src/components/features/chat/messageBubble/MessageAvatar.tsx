import React from 'react';
import Image from 'next/image';

interface MessageAvatarProps {
  isUser: boolean;
  senderName: string;
  normalizedUserImageUrl: string | null;
  userAvatarFailed: boolean;
  onUserAvatarError: () => void;
}

export const MessageAvatar = React.memo(function MessageAvatar({
  isUser,
  senderName,
  normalizedUserImageUrl,
  userAvatarFailed,
  onUserAvatarError,
}: MessageAvatarProps) {
  if (isUser) {
    if (normalizedUserImageUrl && !userAvatarFailed) {
      return (
        <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#021029]">
          <Image
            src={normalizedUserImageUrl}
            alt={senderName}
            width={32}
            height={32}
            className="h-full w-full object-cover"
            onError={onUserAvatarError}
          />
        </div>
      );
    }

    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#071A42] text-[11px] font-semibold text-[#F8FAFC]">
        {senderName
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((s) => s[0]?.toUpperCase())
          .join('') || 'K'}
      </div>
    );
  }

  return (
    <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#6EC4A7]/30 bg-[#021029]">
      <Image
        src="/aika-human.webp"
        alt="Aika"
        width={32}
        height={32}
        className="h-full w-full object-cover"
      />
    </div>
  );
});
