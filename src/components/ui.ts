/** Shared Tailwind class recipes. */
export const eyebrow =
  "text-sm font-semibold uppercase tracking-[0.12em] text-gold";
/** Three levels of button: filled, outlined, text. */
const button =
  "group inline-flex min-h-13 items-center justify-center rounded-md text-base transition-colors disabled:cursor-not-allowed";
export const primary =
  `${button} gap-3 border border-parchment bg-parchment px-7 py-3 font-semibold text-ink hover:border-white hover:bg-white [&>svg]:transition-transform hover:[&>svg]:translate-x-1`;
export const secondary =
  `${button} gap-3 border border-control px-6 py-3 text-parchment hover:border-parchment hover:bg-parchment/8`;
export const textButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md text-sm text-muted underline decoration-control underline-offset-[.4em] transition-colors hover:text-parchment disabled:no-underline";
/** Filters and either-or switches. Pair with aria-pressed. */
export const chip =
  "inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-4 text-sm text-muted transition-colors hover:border-control hover:text-parchment aria-pressed:border-parchment aria-pressed:bg-parchment/12 aria-pressed:text-parchment";
export const iconButton =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-control text-parchment transition-colors hover:border-parchment hover:bg-parchment/8";
export const dialogStyle =
  "fixed max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-lg border border-gold/30 bg-panel p-7 text-parchment shadow-2xl backdrop:bg-ink/85 backdrop:backdrop-blur-sm sm:p-10 [&>h2]:my-5 [&>h2]:font-display [&>h2]:text-3xl [&>p]:mb-5 [&>p]:text-sm [&>p]:leading-7 [&>p]:text-muted";
export const sectionWidth = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-14";
export const keywords =
  "my-5 flex flex-wrap gap-2 [&>span]:rounded-full [&>span]:border [&>span]:border-line [&>span]:px-3 [&>span]:py-1.5 [&>span]:text-sm [&>span]:text-gold";
export const practicalNote =
  "my-6 flex items-start gap-3 border-l border-gold/50 bg-gold/[0.035] p-5 text-gold [&>svg]:mt-1 [&>svg]:shrink-0 [&_p]:text-sm [&_p]:leading-7 [&_p]:text-muted [&_strong]:mb-1 [&_strong]:block [&_strong]:text-sm [&_strong]:font-medium [&_strong]:text-parchment";
