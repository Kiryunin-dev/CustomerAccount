import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap, type Observable } from 'rxjs';
import type { OrderPayload } from '../domain/order.mapper';

const orderNumber = '853933';
const orderPath = `/api/orders/${orderNumber}`;

export function loadOrder(): Observable<OrderPayload> {
  return inject(HttpClient)
    .get<OrderPayload>(orderPath, { timeout: 20_000 })
    .pipe(
      tap(({ number, invoice }) => {
        if (number !== orderNumber || invoice.url !== `${orderPath}/invoice/pdf`) {
          throw new Error('Ответ не соответствует запрошенной заявке');
        }
      }),
    );
}
