const minorWords = new Set([
  "a", "an", "and", "as", "at", "but", "by", "for", "from", "in",
  "nor", "of", "on", "or", "per", "the", "to", "via", "with",
]);

export function titleCase(value: string) {
  const words = [...value.matchAll(/[a-z]+(?:[’'][a-z]+)*/gi)];
  let index = 0;
  return value.replace(/[a-z]+(?:[’'][a-z]+)*/gi, (word, offset: number) => {
    const first = index === 0 || /[.!?:]\s*$/.test(value.slice(0, offset));
    const last = ++index === words.length;
    const lower = word.toLowerCase();
    if (!first && !last && minorWords.has(lower)) return lower;
    return word.charAt(0).toUpperCase() + word.slice(1);
  });
}
