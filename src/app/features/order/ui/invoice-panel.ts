import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideDownload, LucideFileText } from '@lucide/angular';
import type { OrderView } from '../domain/order';
import { rubles, positions } from './presentation';

@Component({
  selector: 'app-invoice-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDownload, LucideFileText],
  templateUrl: './invoice-panel.html',
  styleUrl: './invoice-panel.css',
})
export class InvoicePanel {
  readonly order = input.required<OrderView>();
  protected readonly rubles = rubles;
  protected readonly positions = positions;
}
