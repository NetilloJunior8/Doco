export const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
export type StandardSize = (typeof STANDARD_SIZES)[number];

export const PANTS_SIZES = ['28', '30', '32', '34', '36', '38', '40'] as const;
export const ACCESSORY_SIZES = ['UNITALLA'] as const;

export interface ParsedSizeOptions {
  allSizes: string[];
  availableSizes: string[];
}

export function normalizeSizeToken(raw: string): string {
  return (raw || '')
    .toUpperCase()
    .replace(/[|,:<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
}

function uniqueNormalized(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const clean = normalizeSizeToken(item);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function isNonClothingToken(token: string): boolean {
  if (!token) return false;
  if (token === 'UNITALLA' || token === 'OS' || token === 'ONE SIZE' || token === 'UNICA' || token === 'ÚNICA') {
    return true;
  }
  if (/^\d{2,3}(X\d{2,3})?$/.test(token)) return true;
  if (/\d/.test(token)) return true;
  return false;
}

/**
 * Parses `sizeLabel` into `{ allSizes, availableSizes }`.
 * Supports:
 * - New flexible format: `CUSTOM:28,30,32,34|AVAIL:30,32`
 * - Existing clothing format: `SIZES:S,M,L` or `SIZES:`
 * - Legacy single labels: `"M"`, `"32"`, `"32X30"`, `"UNITALLA"`
 */
export function parseSizeOptions(sizeLabel?: string | null, stock = 1): ParsedSizeOptions {
  const raw = (sizeLabel || '').trim().toUpperCase();

  if (raw.startsWith('CUSTOM:')) {
    const body = raw.slice('CUSTOM:'.length);
    const [allPart, availPart] = body.split('|AVAIL:');
    const allSizes = uniqueNormalized((allPart || '').split(','));
    const availTokens = new Set(uniqueNormalized((availPart || '').split(',')));
    const safeAll = allSizes.length > 0 ? allSizes : [...STANDARD_SIZES];
    if (stock <= 0) {
      return { allSizes: safeAll, availableSizes: [] };
    }
    const availableSizes = safeAll.filter((s) => availTokens.has(s));
    return { allSizes: safeAll, availableSizes };
  }

  if (raw.startsWith('SIZES:')) {
    const body = raw.slice('SIZES:'.length).trim();
    const tokens = uniqueNormalized(body ? body.split(',') : []);
    const mergedAll = [...STANDARD_SIZES];
    for (const t of tokens) {
      if (!mergedAll.includes(t as StandardSize)) {
        mergedAll.push(t as StandardSize);
      }
    }
    if (stock <= 0 || !body) {
      return { allSizes: mergedAll, availableSizes: [] };
    }
    const availableSizes = mergedAll.filter((s) => tokens.includes(s));
    return { allSizes: mergedAll, availableSizes };
  }

  if (raw && isNonClothingToken(raw)) {
    const clean = normalizeSizeToken(raw);
    if (clean) {
      return { allSizes: [clean], availableSizes: stock > 0 ? [clean] : [] };
    }
  }

  return {
    allSizes: [...STANDARD_SIZES],
    availableSizes: stock > 0 ? [...STANDARD_SIZES] : []
  };
}

/**
 * Encodes both the full size option list and the currently available subset.
 * Keeps `SIZES:` output for standard `XS-XXL` sets for 100% backwards compatibility.
 */
export function encodeSizeOptions(
  allSizes: readonly string[],
  availableSizes: readonly string[]
): string {
  const cleanAll = uniqueNormalized(allSizes);
  const availSet = new Set(uniqueNormalized(availableSizes));
  const cleanAvail = cleanAll.filter((s) => availSet.has(s));

  const isExactStandard =
    cleanAll.length === STANDARD_SIZES.length &&
    STANDARD_SIZES.every((s, idx) => cleanAll[idx] === s);

  if (isExactStandard) {
    return `SIZES:${cleanAvail.join(',')}`;
  }

  return `CUSTOM:${cleanAll.join(',')}|AVAIL:${cleanAvail.join(',')}`;
}

export function parseAvailableSizes(sizeLabel?: string | null, stock = 1): string[] {
  return parseSizeOptions(sizeLabel, stock).availableSizes;
}

export function encodeAvailableSizes(sizes: readonly string[]): string {
  const clean = uniqueNormalized(sizes);
  const allAreStandard = clean.every((s) => (STANDARD_SIZES as readonly string[]).includes(s));
  if (allAreStandard) {
    const ordered = STANDARD_SIZES.filter((s) => clean.includes(s));
    return `SIZES:${ordered.join(',')}`;
  }
  return encodeSizeOptions(clean, clean);
}

export function formatSizesSummary(sizeLabel?: string | null, stock = 1): string {
  const avail = parseAvailableSizes(sizeLabel, stock);
  if (avail.length === 0) return 'AGOTADO';
  return avail.join(' / ');
}
