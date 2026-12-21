import type { ElementRef } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  LucideSlidersHorizontal,
  LucideBuilding2,
  LucideChevronDown,
  LucideX,
  LucideCheck,
} from '@lucide/angular';
import type { OrderView, ScenarioId } from '../domain/order';
import { stages } from './presentation';

@Component({
  selector: 'app-account-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideSlidersHorizontal, LucideBuilding2, LucideChevronDown, LucideX, LucideCheck],
  templateUrl: './account-header.html',
  styleUrl: './account-header.css',
  host: {
    '(document:click)': 'onOutside($event)',
    '(document:focusin)': 'onOutside($event)',
    '(keydown.escape)': 'dismiss()',
  },
})
export class AccountHeader {
  readonly order = input.required<OrderView>();
  readonly selected = output<ScenarioId>();
  protected readonly stages = stages;
  protected readonly expanded = signal(false);
  private readonly switcher = viewChild.required<ElementRef<HTMLElement>>('switcher');
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  protected onOutside(event: Event): void {
    if (this.expanded() && !event.composedPath().includes(this.switcher().nativeElement))
      this.expanded.set(false);
  }
  protected dismiss(): void {
    if (!this.expanded()) return;
    this.expanded.set(false);
    this.trigger().nativeElement.focus();
  }
  protected choose(id: ScenarioId): void {
    this.dismiss();
    this.selected.emit(id);
  }
}
