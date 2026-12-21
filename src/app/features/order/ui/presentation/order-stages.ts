import type { ScenarioId } from '../../domain/order';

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
