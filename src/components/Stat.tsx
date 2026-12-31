import type { Stat } from "../content/site";

/** What a finding says: the finding, our gloss on it in a quieter grey, and its source. */
export function StatText({ stat, className = "" }: { stat: Stat; className?: string }) {
  const { text, aside, source } = stat;
  return (
    <div className={className}>
      <p className="card-text text-bone">
        {text} <span className="text-frost/75">{aside}</span>
      </p>
      <p className="mt-3 text-[0.8125rem] leading-snug text-fog">
        Source:{" "}
        {source.href ? (
          <a href={source.href} target="_blank" rel="noopener noreferrer" className="underline decoration-fog/40 underline-offset-2 transition-colors hover:text-gold">
            {source.name}
          </a>
        ) : (
          source.name
        )}
      </p>
    </div>
  );
}

/** The figure itself, set large in gold. */
export function StatFigure({ children }: { children: string }) {
  return <p className="font-display text-[clamp(3.6rem,6vw,6rem)] font-[800] leading-[0.9] text-gold">{children}</p>;
}
