export const scenarioIds = ['received', 'matching', 'partial', 'ready'] as const;
export type ScenarioId = (typeof scenarioIds)[number];

export function resolveScenario(value: string | null): ScenarioId {
  return scenarioIds.find((id) => id === value) ?? 'partial';
}

export interface RequestedItem {
  readonly id: number;
  readonly clientName: string;
  readonly quantity: number;
  readonly unit: string;
}

export interface MatchedItem extends RequestedItem {
  readonly status: 'matched';
  readonly supplierName: string;
  readonly supplierSku: string;
  readonly unitPriceKopecks: number;
  readonly lineTotalKopecks: number;
  readonly shippingEta: string | null;
}

export interface PendingItem extends RequestedItem {
  readonly status: 'pending';
  readonly supplierName: null;
  readonly supplierSku: null;
  readonly unitPriceKopecks: null;
  readonly lineTotalKopecks: null;
  readonly shippingEta: null;
}

export type OrderItem = MatchedItem | PendingItem;

export interface Payer {
  readonly name: string;
  readonly inn: string;
  readonly kpp: string;
  readonly address: string;
  readonly email: string;
  readonly isFictional: boolean;
  readonly note: string;
}

export interface Invoice {
  readonly number: string;
  readonly url: string;
  readonly paymentStatus: 'unpaid' | 'paid';
}

export interface Order {
  readonly number: string;
  readonly payer: Payer;
  readonly items: readonly OrderItem[];
  readonly invoice: Invoice | null;
}

export interface OrderView extends Order {
  readonly scenario: ScenarioId;
  readonly matchedCount: number;
  readonly totalKopecks: number | null;
}

export function asPending(item: RequestedItem): PendingItem {
  return {
    id: item.id,
    clientName: item.clientName,
    quantity: item.quantity,
    unit: item.unit,
    status: 'pending',
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
  };
}

export function summarizeItems(items: readonly OrderItem[]) {
  const matched = items.filter((item) => item.status === 'matched');

  // Пока нет ни одной цены, показываем «Уточняется». Ноль остаётся допустимой ценой.
  const totalKopecks = matched.length
    ? matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0)
    : null;

  return { matchedCount: matched.length, totalKopecks };
}
