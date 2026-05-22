const thousandsGroupedPattern = /^\d{1,3}([,，]\d{3})+$/;
const quantityDelimiterPattern = /[,，、;；\s]+/;

function parseQuantityToken(value: unknown) {
  const token = String(value ?? '').trim();
  if (!token) {
    return [];
  }
  if (thousandsGroupedPattern.test(token)) {
    return [Number(token.replace(/[,，]/g, ''))];
  }
  return token
    .split(quantityDelimiterPattern)
    .map((segment) => Number(segment.replace(/[,，]/g, '').trim()))
    .filter((quantity) => Number.isFinite(quantity) && quantity > 0)
    .map((quantity) => Math.trunc(quantity));
}

export function normalizeQuantityCandidates(value: unknown, fallback?: number) {
  const rawValues = Array.isArray(value) ? value : value === undefined || value === null || value === '' ? [] : [value];
  const quantities = rawValues.flatMap(parseQuantityToken);
  if (!quantities.length && fallback && fallback > 0) {
    quantities.push(Math.trunc(fallback));
  }
  return [...new Set(quantities)].sort((left, right) => left - right);
}
