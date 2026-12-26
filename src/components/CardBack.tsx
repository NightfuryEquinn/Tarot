import { monogram } from "@/lib/monogram";

const inks = { ember: "var(--color-ember)", parchment: "var(--color-parchment)", gap: "var(--color-panel)" };

export function CardBack() {
  return (
    <span aria-hidden="true" className="ink-card">
      <svg className="ink-monogram" viewBox="20 28 63 44" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {monogram.map(([path, ink, width], i) => <path key={i} d={path} stroke={inks[ink]} strokeWidth={width} />)}
      </svg>
    </span>
  );
}
