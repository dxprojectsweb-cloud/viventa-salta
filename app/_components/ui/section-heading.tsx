type Props = { number?: string; eyebrow?: string; title: string; description?: string; light?: boolean; className?: string };

export function SectionHeading({ number, eyebrow, title, description, light = true, className = "" }: Props) {
  const foreground = light ? "text-[var(--altora-ivory)]" : "text-[var(--altora-bordeaux)]";
  const muted = light ? "text-[var(--altora-muted)]" : "text-[var(--altora-bordeaux-deep)]/75";
  return (
    <header className={`max-w-3xl ${className}`}>
      <div className="mb-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[.2em] text-[var(--altora-champagne)]">
        {number && <span>{number}</span>}
        <span className="h-px w-10 bg-[var(--altora-champagne)]" />
        {eyebrow && <span>{eyebrow}</span>}
      </div>
      <h2 className={`font-[var(--font-montserrat)] text-3xl font-normal leading-tight tracking-[-.035em] sm:text-4xl ${foreground}`}>{title}</h2>
      {description && <p className={`mt-4 max-w-2xl text-base leading-7 ${muted}`}>{description}</p>}
    </header>
  );
}
