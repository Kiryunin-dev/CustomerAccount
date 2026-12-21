import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { LucideCheck, LucideCopy, LucideLoaderCircle, LucidePrinter } from '@lucide/angular';
import { OrderFacade } from './data-access/order.facade';
import { AccountHeader } from './ui/account-header';
import { OrderProgress } from './ui/order-progress';
import { InvoicePanel } from './ui/invoice-panel';
import { OrderItems } from './ui/order-items';
import { stages } from './ui/presentation';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AccountHeader,
    OrderProgress,
    InvoicePanel,
    OrderItems,
    LucideCopy,
    LucidePrinter,
    LucideCheck,
    LucideLoaderCircle,
  ],
  providers: [OrderFacade],
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
})
export class OrderPage {
  protected readonly facade = inject(OrderFacade);
  protected readonly status = computed(() => {
    const order = this.facade.view();
    if (typeof order === 'string') return '';
    return stages.find((stage) => stage.id === order.scenario)?.label;
  });
  protected readonly notice = signal('');
  private timer?: ReturnType<typeof setTimeout>;
  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }
  protected async copyNumber(number: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(number);
      this.notice.set('Номер скопирован');
    } catch {
      this.notice.set('Скопируйте номер вручную');
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.notice.set(''), 2400);
  }
  protected print(): void {
    window.print();
  }
}
