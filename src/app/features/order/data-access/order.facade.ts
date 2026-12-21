import { Location } from '@angular/common';
import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { resolveScenario, toOrderView, type OrderView, type ScenarioId } from '../domain/order';
import { OrderRepository } from './order.repository';

@Injectable()
export class OrderFacade {
  private readonly repository = inject(OrderRepository);
  private readonly location = inject(Location);
  private readonly document = inject(DOCUMENT);
  private readonly scenario = signal(this.readScenario());

  readonly view = computed<OrderView>(() => {
    const scenario = this.scenario();
    return toOrderView(this.repository.get(scenario), scenario);
  });

  constructor() {
    const unsubscribe = this.location.onUrlChange(() => this.scenario.set(this.readScenario()));
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  selectScenario(id: ScenarioId): void {
    if (this.scenario() === id) {
      return;
    }
    const params = new URLSearchParams(this.document.location.search);
    params.set('scenario', id);
    this.location.go('/', params.toString());
  }

  private readScenario(): ScenarioId {
    return resolveScenario(new URLSearchParams(this.document.location.search).get('scenario'));
  }
}
