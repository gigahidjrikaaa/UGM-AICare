const audioCache: { [key: string]: HTMLAudioElement } = {};
if (typeof window !== 'undefined') {
  audioCache.user = new Audio('/sounds/message_bubble_user.mp3');
  audioCache.aika = new Audio('/sounds/message_bubble_aika.mp3');
  audioCache.user.load();
  audioCache.aika.load();
}

export function playMessageSound(role: 'user' | 'assistant' | 'system' | 'event'): void {
  const cachedAudio = role === 'user' ? audioCache.user : audioCache.aika;
  if (!cachedAudio) return;

  const audio = cachedAudio.cloneNode() as HTMLAudioElement;
  audio.volume = 0.5;
  audio.play().catch((error) => {
    if (error.name !== 'NotAllowedError') {
      console.error('Audio play failed:', error);
    }
  });
}

export async function copyMessageContent(content: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(content);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = content;
      el.setAttribute('readonly', '');
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      return true;
    } catch {
      return false;
    }
  }
}
