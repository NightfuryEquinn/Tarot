export function CardBack({ compact = false }: { compact?: boolean }) {
  return (
    <span aria-hidden="true" className="ink-card" data-compact={compact}>
      <span className="ink-circle" />
      <span className="ink-mark" />
    </span>
  );
}
