import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
  type OnChanges,
  type OnDestroy,
} from '@angular/core';
import {
  LucideCircleAlert,
  LucideDownload,
  LucideFileText,
  LucideLoaderCircle,
  LucideRotateCcw,
} from '@lucide/angular';
import { finalize, type Subscription } from 'rxjs';
import { InvoiceDownloadService } from '../../data-access/invoice-download.service';
import { InvalidInvoicePdf } from '../../data-access/invoice-pdf';
import type { Invoice, OrderView } from '../../domain/order';
import { rubles, positions } from '../presentation/formatters';

function downloadErrorMessage(error: unknown): string {
  if (error instanceof InvalidInvoicePdf) {
    return 'Получен пустой или неполный PDF. Запросите файл ещё раз.';
  }

  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Нет ответа от сервера. Проверьте подключение к интернету.';
    if (error.status === 404) return 'Файл счёта не найден. Повторите попытку позже.';
  }

  return 'Не удалось скачать счёт. Попробуйте ещё раз.';
}

@Component({
  selector: 'app-invoice-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDownload, LucideFileText, LucideLoaderCircle, LucideRotateCcw, LucideCircleAlert],
  templateUrl: './invoice-panel.html',
  styleUrl: './invoice-panel.css',
})
export class InvoicePanel implements OnChanges, OnDestroy {
  readonly order = input.required<OrderView>();

  protected readonly rubles = rubles;
  protected readonly positions = positions;

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  private readonly downloads = inject(InvoiceDownloadService);
  private request?: Subscription;

  ngOnChanges(): void {
    // При смене сценария старый счёт уже не соответствует товарам на экране.
    this.request?.unsubscribe();
    this.error.set(null);
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }

  protected download(invoice: Invoice): void {
    if (this.loading()) return;

    this.error.set(null);
    this.loading.set(true);
    this.request = this.downloads
      .download(invoice)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({ error: (error: unknown) => this.error.set(downloadErrorMessage(error)) });
  }
}
