import { Injectable } from '@angular/core';
import { of } from 'rxjs';
import source from './order.json';

// Ссылка относительно base href работает и в подпапке GitHub Pages.
@Injectable({ providedIn: 'root' })
export class OrderSource {
  readonly order$ = of({
    ...source,
    invoice: { ...source.invoice, url: `documents/${source.invoice.filename}` },
  });
}
