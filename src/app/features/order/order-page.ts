import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { LucideCheck, LucideCopy, LucideLoaderCircle, LucidePrinter } from '@lucide/angular';
import { OrderService } from './data-access/order.service';
import { AccountHeader } from './ui/account-header/account-header';
import { OrderProgress } from './ui/order-progress/order-progress';
import { InvoicePanel } from './ui/invoice-panel/invoice-panel';
import { OrderItems } from './ui/order-items/order-items';
import { stages } from './ui/presentation/order-stages';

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
  providers: [OrderService],
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
})
export class OrderPage {
  protected readonly orderService = inject(OrderService);
  protected readonly notice = signal('');

  protected readonly status = computed(() => {
    const order = this.orderService.view();
    if (typeof order === 'string') return '';
    return stages.find((stage) => stage.id === order.scenario)?.label;
  });

  private noticeTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.noticeTimer));
  }

  protected async copyNumber(number: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(number);
      this.notice.set('Номер скопирован');
    } catch {
      this.notice.set('Скопируйте номер вручную');
    }

    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice.set(''), 2400);
  }

  protected print(): void {
    window.print();
  }
}
