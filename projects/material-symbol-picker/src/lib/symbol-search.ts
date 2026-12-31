import { SYMBOL_KEYWORDS } from './symbol-keywords';

const KEYWORDS = Object.entries(SYMBOL_KEYWORDS).map(
  ([phrase, symbols]) => [phrase, symbols.split(' ')] as const,
);

/**
 * Ranks symbols for a query: exact name, exact keyword, name prefix, whole-word prefix,
 * partial keyword, then any substring. Every typed word has to match.
 */
export function searchSymbols(names: readonly string[], query: string): string[] {
  const phrase = query
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .join(' ');
  if (!phrase) return [...names];

  const known = new Set(names);
  const words = phrase.split(' ');
  const snake = words.join('_');
  const tiers: string[][] = [[], [], [], [], [], []];

  for (const [keyword, symbols] of KEYWORDS) {
    if (keyword === phrase) tiers[1].push(...symbols);
    else if (phrase.length > 1 && keyword.startsWith(phrase)) tiers[4].push(...symbols);
  }
  for (const name of names) {
    if (name === snake) tiers[0].push(name);
    else if (name.startsWith(snake)) tiers[2].push(name);
    else if (words.every((w) => `_${name}`.includes(`_${w}`))) tiers[3].push(name);
    else if (words.every((w) => name.includes(w))) tiers[5].push(name);
  }
  return [...new Set(tiers.flat())].filter((name) => known.has(name));
}
