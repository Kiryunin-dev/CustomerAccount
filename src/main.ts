import { provideHttpClient } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { OrderPage } from './app/features/order/order-page';

bootstrapApplication(OrderPage, {
  providers: [provideBrowserGlobalErrorListeners(), provideHttpClient()],
}).catch((error: unknown) => console.error(error));
