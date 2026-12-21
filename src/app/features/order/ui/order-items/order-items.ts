import type { ElementRef } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import {
  LucideSearch,
  LucideX,
  LucideClock3,
  LucidePackageSearch,
  LucideTruck,
} from '@lucide/angular';
import type { OrderView, OrderItem } from '../../domain/order';
import { rubles } from '../presentation/formatters';

type Filter = 'all' | OrderItem['status'];

function normalize(value: string): string {
  return value.trim().toLowerCase().replaceAll('ё', 'е').replace(/\s+/gu, ' ');
}

@Component({
  selector: 'app-order-items',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideSearch, LucideX, LucideClock3, LucidePackageSearch, LucideTruck],
  templateUrl: './order-items.html',
  styleUrl: './order-items.css',
})
export class OrderItems {
  readonly order = input.required<OrderView>();

  protected readonly rubles = rubles;

  protected readonly search = linkedSignal({ source: this.order, computation: () => '' });
  protected readonly filter = linkedSignal<OrderView, Filter>({
    source: this.order,
    computation: () => 'all',
  });

  protected readonly filters = computed(() => {
    const { items, matchedCount } = this.order();
    return [
      { id: 'all', label: 'Все', count: items.length },
      { id: 'matched', label: 'Подобраны', count: matchedCount },
      { id: 'pending', label: 'В подборе', count: items.length - matchedCount },
    ] as const;
  });

  // При печати нужны все позиции, поэтому фильтр только скрывает строки на экране.
  protected readonly rows = computed(() => {
    const term = normalize(this.search());
    const filter = this.filter();

    return this.order().items.map((item) => {
      const matchesFilter = filter === 'all' || item.status === filter;
      const searchText = [item.clientName, item.supplierName, item.supplierSku].join(' ');
      const matchesSearch = !term || normalize(searchText).includes(term);
      const [eta, condition] =
        item.shippingEta?.replace(/(\d)-(\d)/, '$1–$2').split(' после ') ?? [];

      return { item, visible: matchesFilter && matchesSearch, eta, condition };
    });
  });

  protected readonly visibleCount = computed(() => this.rows().filter((row) => row.visible).length);

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected reset(): void {
    this.filter.set('all');
    this.search.set('');
    this.heading().nativeElement.focus({ preventScroll: true });
  }

  showPending(): void {
    this.search.set('');
    this.filter.set('pending');

    const title = this.heading().nativeElement;
    title.focus({ preventScroll: true });
    title.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
}
