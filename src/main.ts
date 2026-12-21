import { provideHttpClient, withXhr } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { OrderPage } from './app/features/order/order-page';

bootstrapApplication(OrderPage, {
  providers: [provideBrowserGlobalErrorListeners(), provideHttpClient(withXhr())],
}).catch((error: unknown) => console.error(error));
