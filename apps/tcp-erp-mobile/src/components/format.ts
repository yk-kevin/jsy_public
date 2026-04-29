export const blank = '—';

export const numberFormatter = new Intl.NumberFormat('ja-JP');

export const yenFormatter = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  maximumFractionDigits: 0
});

export function display(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') {
    return blank;
  }
  return String(value);
}

export function dateOnly(value?: string) {
  return value?.slice(0, 10) || blank;
}
