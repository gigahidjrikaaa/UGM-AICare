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
        <div className="shrink-0 w-8 h-8 rounded-full overflow-hidden border border-white/20 bg-black/20 shadow-sm backdrop-blur-sm">
          <Image
            src={normalizedUserImageUrl}
            alt={senderName}
            width={32}
            height={32}
            className="object-cover w-full h-full"
            onError={onUserAvatarError}
          />
        </div>
      );
    }

    return (
      <div className="shrink-0 w-8 h-8 rounded-full border border-white/20 bg-white/10 text-white/85 backdrop-blur-sm flex items-center justify-center font-semibold text-[11px] shadow-sm">
        {senderName
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((s) => s[0]?.toUpperCase())
          .join('') || 'U'}
      </div>
    );
  }

  return (
    <div className="shrink-0 w-8 h-8 rounded-full overflow-hidden border border-white/20 bg-black/20 shadow-sm backdrop-blur-sm">
      <Image
        src="/aika-human.webp"
        alt="Aika"
        width={28}
        height={28}
        className="object-cover w-full h-full"
      />
    </div>
  );
});
