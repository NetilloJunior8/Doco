export const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
export type StandardSize = (typeof STANDARD_SIZES)[number];

/**
 * Parses `sizeLabel` (either legacy single size like "M"/"XL" or encoded "SIZES:S,L" / "SIZES:")
 * into the list of currently available standard sizes (XS, S, M, L, XL, XXL).
 */
export function parseAvailableSizes(sizeLabel?: string | null, stock = 1): StandardSize[] {
  if (stock <= 0) return [];
  const raw = (sizeLabel || '').trim().toUpperCase();
  if (raw.startsWith('SIZES:')) {
    const body = raw.slice('SIZES:'.length).trim();
    if (!body) return [];
    const tokens = body
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return STANDARD_SIZES.filter((s) => tokens.includes(s));
  }
  return [...STANDARD_SIZES];
}

export function encodeAvailableSizes(sizes: readonly StandardSize[]): string {
  const ordered = STANDARD_SIZES.filter((s) => sizes.includes(s));
  return `SIZES:${ordered.join(',')}`;
}

export function formatSizesSummary(sizeLabel?: string | null, stock = 1): string {
  const avail = parseAvailableSizes(sizeLabel, stock);
  if (avail.length === 0) return 'AGOTADO';
  return avail.join(' / ');
}
