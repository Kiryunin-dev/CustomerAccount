import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { LucideBuilding2, LucideChevronDown, LucideMoon, LucideSun } from '@lucide/angular';
import type { Payer, ScenarioId } from '../../domain/order';
import { PayerDetailsDialog } from './payer-details-dialog/payer-details-dialog';
import { ScenarioSwitcher } from './scenario-switcher/scenario-switcher';

@Component({
  selector: 'app-account-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LucideBuilding2,
    LucideChevronDown,
    LucideMoon,
    LucideSun,
    PayerDetailsDialog,
    ScenarioSwitcher,
  ],
  templateUrl: './account-header.html',
  styleUrl: './account-header.css',
})
export class AccountHeader {
  readonly payer = input.required<Payer>();
  readonly scenario = input.required<ScenarioId>();
  readonly selected = output<ScenarioId>();

  private readonly root = inject(DOCUMENT).documentElement;
  protected readonly dark = signal(this.root.classList.contains('dark'));

  protected toggleTheme(): void {
    const dark = this.root.classList.toggle('dark');
    this.dark.set(dark);

    try {
      localStorage.setItem('customer-account.theme', dark ? 'dark' : 'light');
    } catch {
      // В приватном режиме переключатель работает и без сохранения.
    }
  }
}
