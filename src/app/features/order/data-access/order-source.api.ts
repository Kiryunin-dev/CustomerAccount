import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { tap } from 'rxjs';
import type { OrderPayload } from './order.repository';

const orderNumber = '853933';
const orderPath = `/api/orders/${orderNumber}`;

@Injectable({ providedIn: 'root' })
export class OrderSource {
  readonly order$ = inject(HttpClient)
    .get<OrderPayload>(orderPath, { timeout: 20_000 })
    .pipe(
      tap(({ number, invoice }) => {
        if (number !== orderNumber || invoice.url !== `${orderPath}/invoice/pdf`) {
          throw new Error('Ответ не соответствует запрошенной заявке');
        }
      }),
    );
}
