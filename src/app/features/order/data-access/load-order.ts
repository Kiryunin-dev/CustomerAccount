import { of, type Observable } from 'rxjs';
import type { OrderPayload } from '../domain/order.mapper';
import source from './order.json';

export function loadOrder(): Observable<OrderPayload> {
  // Относительный путь учитывает подпапку проекта на GitHub Pages.
  return of({
    ...source,
    invoice: { ...source.invoice, url: `documents/${source.invoice.filename}` },
  });
}
