import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  viewChild,
} from '@angular/core';
import { LucideBuilding2, LucideX } from '@lucide/angular';
import type { Payer } from '../../../domain/order';

@Component({
  selector: 'app-payer-details-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideBuilding2, LucideX],
  templateUrl: './payer-details-dialog.html',
  styleUrl: './payer-details-dialog.css',
})
export class PayerDetailsDialog {
  readonly payer = input.required<Payer>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    // Браузер сам удержит фокус в диалоге и вернёт его на кнопку при закрытии.
    this.dialog().nativeElement.showModal();
  }
}
