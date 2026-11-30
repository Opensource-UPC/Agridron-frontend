import {HttpInterceptorFn} from '@angular/common/http';
import {inject} from '@angular/core';
import {IamStore} from '../application/iam.store';
import {environment} from '../../../environments/environment';

/**
 * Adds IAM bearer credentials to outgoing HTTP requests when available.
 *
 * Only requests sent to the AgriDron backend carry the token, so third-party APIs
 * (weather, geocoding) and the fake API never receive it.
 * It runs after the hybrid interceptor, because it needs the final backend URL.
 */
export const iamInterceptor: HttpInterceptorFn = (request, next) => {
  const isBackendRequest = request.url.startsWith(environment.realBackendApiUrl);

  if (!isBackendRequest) {
    return next(request);
  }

  const store = inject(IamStore);
  const token = store.currentToken();

  const handledRequest = token
    ? request.clone({headers: request.headers.set('Authorization', `Bearer ${token}`)})
    : request;

  return next(handledRequest);
};
