import { Location } from '@angular/common';
import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { resolveScenario, type ScenarioId } from '../domain/order';
import { applyScenario } from '../domain/order-scenarios';
import { mapOrder } from '../domain/order.mapper';
import { loadOrder } from './load-order';

@Injectable()
export class OrderService {
  private readonly location = inject(Location);
  private readonly document = inject(DOCUMENT);

  private readonly scenario = signal(this.readScenario());
  private readonly retry = new Subject<void>();

  private readonly load$ = loadOrder().pipe(
    map(mapOrder),
    startWith('loading' as const),
    // Ошибка завершает одну попытку. Следующий клик «Повторить» запустит новый запрос.
    catchError(() => of('error' as const)),
  );

  private readonly order = toSignal(
    this.retry.pipe(
      startWith(undefined),
      switchMap(() => this.load$),
    ),
    { requireSync: true },
  );

  // Все демо-сценарии строим из одной заявки, без повторного запроса к API.
  readonly view = computed(() => {
    const order = this.order();
    if (order === 'loading' || order === 'error') return order;

    return applyScenario(order, this.scenario());
  });

  constructor() {
    const unsubscribe = this.location.onUrlChange(() => this.scenario.set(this.readScenario()));
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  retryLoad(): void {
    this.retry.next();
  }

  selectScenario(id: ScenarioId): void {
    if (this.scenario() === id) return;

    const params = new URLSearchParams(this.document.location.search);
    params.set('scenario', id);
    this.location.go('/', params.toString());
  }

  private readScenario(): ScenarioId {
    return resolveScenario(new URLSearchParams(this.document.location.search).get('scenario'));
  }
}
