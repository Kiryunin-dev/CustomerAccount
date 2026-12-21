import type { ScenarioId } from '../domain/order';

export const stages = [
  {
    id: 'received',
    label: 'Получена',
    description: 'Заявку приняли. Далее начнём подбор товаров у поставщиков.',
  },
  {
    id: 'matching',
    label: 'Подбор товаров',
    description: 'Уточняем цены и сроки у поставщиков. Затем подготовим первый счёт.',
  },
  {
    id: 'partial',
    label: 'Частично готова',
    description: 'Подбираем тройник DN160/110. Сумма может измениться.',
  },
  {
    id: 'ready',
    label: 'Готова',
    description: 'Сверьте товары и реквизиты. Готовим итоговый счёт.',
  },
] as const satisfies readonly { id: ScenarioId; label: string; description: string }[];

const format = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export function rubles(kopecks: number): string {
  return format.format(kopecks / 100);
}

const plural = new Intl.PluralRules('ru');
export function positions(n: number): string {
  switch (plural.select(n)) {
    case 'one':
      return 'позицию';
    case 'few':
      return 'позиции';
    default:
      return 'позиций';
  }
}
