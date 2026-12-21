import { Location } from '@angular/common';
import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { resolveScenario, toOrderView, type ScenarioId } from '../domain/order';
import { OrderRepository } from './order.repository';
import { OrderSource } from './order-source';

@Injectable()
export class OrderFacade {
  private readonly location = inject(Location);
  private readonly document = inject(DOCUMENT);
  private readonly scenario = signal(this.readScenario());
  private readonly retry = new Subject<void>();

  // Переключение демо-этапов меняет только представление уже полученной заявки.
  private readonly load$ = inject(OrderSource).order$.pipe(
    map((payload) => new OrderRepository(payload)),
    startWith('loading' as const),
    catchError(() => of('error' as const)),
  );
  private readonly repository = toSignal(
    this.retry.pipe(
      startWith(undefined),
      switchMap(() => this.load$),
    ),
    { requireSync: true },
  );

  readonly view = computed(() => {
    const repository = this.repository();
    if (repository === 'loading' || repository === 'error') return repository;
    const scenario = this.scenario();
    return toOrderView(repository.get(scenario), scenario);
  });

  constructor() {
    const unsubscribe = this.location.onUrlChange(() => this.scenario.set(this.readScenario()));
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  retryLoad(): void {
    this.retry.next();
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
