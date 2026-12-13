import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { API_CONFIG } from '../../config/api.config';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const esPublica =
    req.url === API_CONFIG.authLoginEndpoint || req.url === API_CONFIG.healthEndpoint;

  if (!esPublica) {
    const token = inject(AuthService).getToken();
    if (token) {
      req = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  }

  return next(req);
};
