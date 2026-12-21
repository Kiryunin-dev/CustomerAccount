const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const plural = new Intl.PluralRules('ru');

export function rubles(kopecks: number): string {
  return currency.format(kopecks / 100);
}

export function positions(count: number): string {
  switch (plural.select(count)) {
    case 'one':
      return 'позицию';
    case 'few':
      return 'позиции';
    default:
      return 'позиций';
  }
}
