import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { LucideCheck, LucideCopy, LucidePrinter } from '@lucide/angular';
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
  ],
  providers: [OrderFacade],
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
})
export class OrderPage {
  protected readonly facade = inject(OrderFacade);
  protected readonly order = this.facade.view;
  protected readonly status = computed(
    () => stages.find((stage) => stage.id === this.order().scenario)?.label,
  );
  protected readonly notice = signal('');
  private timer?: ReturnType<typeof setTimeout>;
  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }
  protected async copyNumber(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.order().number);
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
