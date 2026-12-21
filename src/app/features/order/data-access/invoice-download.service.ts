import { HttpClient } from '@angular/common/http';
import { DOCUMENT, inject, Injectable } from '@angular/core';
import { switchMap, tap, type Observable } from 'rxjs';
import type { Invoice } from '../domain/order';
import { validateInvoicePdf } from './invoice-pdf';

@Injectable({ providedIn: 'root' })
export class InvoiceDownloadService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);

  download(invoice: Invoice): Observable<Blob> {
    return this.http.get(invoice.url, { responseType: 'blob', timeout: 20_000 }).pipe(
      switchMap(validateInvoicePdf),
      tap((file) => this.save(file, `${invoice.number}.pdf`)),
    );
  }

  private save(file: Blob, filename: string): void {
    const link = this.document.createElement('a');
    const url = URL.createObjectURL(file);

    try {
      link.href = url;
      link.download = filename;
      link.hidden = true;
      this.document.body.append(link);
      link.click();
    } finally {
      link.remove();

      // Даём браузеру начать скачивание до освобождения URL.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
}
