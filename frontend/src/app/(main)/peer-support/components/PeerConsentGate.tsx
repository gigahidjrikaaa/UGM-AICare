'use client';

export function PeerConsentGate({ onEnable }: { onEnable: () => void }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold text-foreground">Aktifkan pesan interpersonal</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Aktifkan untuk chat dengan peer supporter terlatih atau konselor. Percakapan disaring
        otomatis untuk bahasa krisis; peer support diawasi konselor pembimbing.
      </p>
      <button
        type="button"
        onClick={onEnable}
        className="mt-5 rounded-full bg-[#FFCA40] px-6 py-3 text-sm font-semibold text-[#00153a] transition-opacity hover:opacity-90"
      >
        Aktifkan
      </button>
    </section>
  );
}
