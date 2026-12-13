import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';

interface GraphqlErrorItem {
  message?: string;
}

interface GraphqlResponse<T> {
  data?: T;
  errors?: GraphqlErrorItem[];
}

export class GraphqlRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GraphqlRequestError';
  }
}

@Injectable({
  providedIn: 'root',
})
export class GraphqlService {
  private readonly http = inject(HttpClient);

  query<T>(query: string, variables?: Record<string, unknown>): Observable<T> {
    return this.execute<T>(query, variables);
  }

  mutate<T>(mutation: string, variables?: Record<string, unknown>): Observable<T> {
    return this.execute<T>(mutation, variables);
  }

  private execute<T>(document: string, variables?: Record<string, unknown>): Observable<T> {
    return this.http
      .post<GraphqlResponse<T>>(API_CONFIG.graphqlEndpoint, {
        query: document,
        variables: variables ?? {},
      })
      .pipe(
        map((response) => {
          if (response.errors?.length) {
            const message = response.errors
              .map((error) => error.message)
              .filter((item): item is string => !!item)
              .join(' ');
            throw new GraphqlRequestError(message || 'No se pudo completar la operación.');
          }
          if (!response.data) {
            throw new GraphqlRequestError('La respuesta del servidor llegó vacía.');
          }
          return response.data;
        }),
      );
  }
}
