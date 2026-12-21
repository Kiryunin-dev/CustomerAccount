import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  LucideCheck,
  LucideClock3,
  LucideFlag,
  LucideInfo,
  LucideArrowDown,
} from '@lucide/angular';
import type { OrderView } from '../../domain/order';
import { stages } from '../presentation/order-stages';

@Component({
  selector: 'app-order-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCheck, LucideClock3, LucideFlag, LucideInfo, LucideArrowDown],
  templateUrl: './order-progress.html',
  styleUrl: './order-progress.css',
})
export class OrderProgress {
  readonly order = input.required<OrderView>();
  readonly showPending = output<void>();

  protected readonly stages = stages;

  protected readonly current = computed(() =>
    stages.findIndex((stage) => stage.id === this.order().scenario),
  );

  protected readonly description = computed(() => stages[this.current()]?.description);
}
