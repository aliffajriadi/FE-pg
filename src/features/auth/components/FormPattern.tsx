/** Motif sisi form: cahaya lembut dan grid tipis, mengikuti warna tema (terang/gelap). */
export function FormPattern() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Cahaya latar */}
      <div className="absolute -bottom-48 -left-48 size-[32rem] rounded-full bg-primary/10 blur-3xl" />

      {/* Grid tipis, memudar dari pojok kanan atas */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          maskImage: 'radial-gradient(ellipse at 100% 0%, black 5%, transparent 55%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 100% 0%, black 5%, transparent 55%)',
        }}
      />
    </div>
  );
}
