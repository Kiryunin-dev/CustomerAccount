import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideBuilding2, LucideChevronDown } from '@lucide/angular';
import type { Payer, ScenarioId } from '../../domain/order';
import { PayerDetailsDialog } from './payer-details-dialog/payer-details-dialog';
import { ScenarioSwitcher } from './scenario-switcher/scenario-switcher';

@Component({
  selector: 'app-account-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideBuilding2, LucideChevronDown, PayerDetailsDialog, ScenarioSwitcher],
  templateUrl: './account-header.html',
  styleUrl: './account-header.css',
})
export class AccountHeader {
  readonly payer = input.required<Payer>();
  readonly scenario = input.required<ScenarioId>();
  readonly selected = output<ScenarioId>();
}
