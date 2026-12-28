/**
 * Pure-CSS atmospheric backdrop strictly scoped to the landing Hero section.
 * Zero JavaScript, zero motion loops, and no fixed-position leak into
 * sections below the fold.
 */
export default function HeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {/* Layered cobalt zenith glow + calibrated UGM-gold highlight behind the right workspace column */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-5%,rgba(80,140,245,0.20),transparent_70%),radial-gradient(ellipse_45%_40%_at_76%_46%,rgba(255,202,64,0.11),transparent_72%)]" />

      {/* Whisper-thin 64px architectural grid masked to dissolve cleanly at edges */}
      <div
        className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_30%,#000_15%,transparent_78%)] [-webkit-mask-image:radial-gradient(ellipse_75%_65%_at_50%_30%,#000_15%,transparent_78%)]"
      />
    </div>
  );
}
