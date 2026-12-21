import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LucideCheck, LucideChevronDown, LucideSlidersHorizontal } from '@lucide/angular';
import type { ScenarioId } from '../../../domain/order';
import { stages } from '../../presentation/order-stages';

@Component({
  selector: 'app-scenario-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideSlidersHorizontal, LucideChevronDown, LucideCheck],
  templateUrl: './scenario-switcher.html',
  styleUrl: './scenario-switcher.css',
  host: {
    '(document:click)': 'closeIfOutside($event)',
    '(document:focusin)': 'closeIfOutside($event)',
    '(keydown.escape)': 'dismiss()',
  },
})
export class ScenarioSwitcher {
  readonly scenario = input.required<ScenarioId>();
  readonly selected = output<ScenarioId>();

  protected readonly stages = stages;
  protected readonly expanded = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  protected closeIfOutside(event: Event): void {
    if (this.expanded() && !event.composedPath().includes(this.host.nativeElement)) {
      // При переходе по Tab или клике снаружи фокус уже на новом элементе.
      this.expanded.set(false);
    }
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
