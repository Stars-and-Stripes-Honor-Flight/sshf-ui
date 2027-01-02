// API client for interacting with the backend API
import { paths } from '@/paths';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import { friendlyForbiddenMessage } from '@/lib/auth/permissions';
import { notifyPermissionsStale } from '@/lib/auth/permissions-refresh';
import { peopleApiMethods } from '@/lib/api-people';
import { flightsApiMethods } from '@/lib/api-flights';
import { operationsApiMethods } from '@/lib/api-operations';
import { clearFlights } from '@/lib/flights';

class ApiClient {
  constructor() {
    // No fallback: a missing NEXT_PUBLIC_API_URL must fail loudly rather than
    // silently pointing a build at the wrong environment's API.
    // CI enforces this via scripts/check-build-env.mjs before deploying.
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL;
  }

  // Handle unauthorized errors by clearing tokens and redirecting to login
  handleUnauthorized() {
    try {
      void tokenManager.clearTokens();
      // Clear user and flights data
      if (typeof window !== 'undefined') {
        localStorage.removeItem('user-data');
        clearFlights();
        // Redirect to login page
        window.location.href = paths.auth.domain.signIn;
      }
    } catch (error) {
      console.error('Error handling unauthorized:', error);
    }
  }

  // Get the authentication token using token manager
  async getToken() {
    if (typeof window !== 'undefined') {
      return await tokenManager.getValidToken();
    }
    return null;
  }

  // Build headers with authentication
  async getHeaders() {
    const token = await this.getToken();
    const headers = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  // Generic request method with token refresh handling
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;

    try {
      // Get headers with valid token
      const headers = await this.getHeaders();

      const config = {
        ...options,
        headers: {
          ...headers,
          ...options.headers,
        },
      };

      const response = await fetch(url, config);

      let activeResponse = response;

      if (!activeResponse.ok) {
        // If unauthorized and we have a refresh token, try to refresh and retry
        if (activeResponse.status === 401) {
          const hasRefreshSession = tokenManager.hasRefreshSession();

          if (hasRefreshSession) {
            const newToken = await tokenManager.refreshToken();

            // If token refresh successful, retry the request
            if (newToken) {
              config.headers['Authorization'] = `Bearer ${newToken}`;
              activeResponse = await fetch(url, config);

              if (activeResponse.ok) {
                return activeResponse;
              }

              if (activeResponse.status === 401) {
                // Still unauthorized after refresh - handle as unauthorized
                this.handleUnauthorized();
              }
            } else {
              // Refresh failed - handle as unauthorized
              this.handleUnauthorized();
            }
          } else {
            // No refresh token - handle as unauthorized
            this.handleUnauthorized();
          }
        }

        const errorData = await activeResponse.json().catch(() => ({}));

        // Callers choose the surface. A 403 is a thrown error with a friendly
        // message, not a toast, so a page can show that message once.
        if (activeResponse.status === 403) {
          const message = friendlyForbiddenMessage(errorData);
          if (errorData.requiredPermission) {
            notifyPermissionsStale();
          }
          const forbidden = new Error(message);
          forbidden.status = 403;
          if (errorData.requiredPermission) {
            forbidden.requiredPermission = errorData.requiredPermission;
          }
          throw forbidden;
        }

        const error = new Error(
          errorData.error || errorData.message || `API request failed with status ${activeResponse.status}`
        );
        error.status = activeResponse.status;
        const retryAfterHeader = activeResponse.headers?.get?.('Retry-After');
        if (typeof retryAfterHeader === 'string' && /^\d+$/.test(retryAfterHeader.trim())) {
          const parsedRetryAfter = Number.parseInt(retryAfterHeader.trim(), 10);
          if (parsedRetryAfter > 0) {
            error.retryAfter = parsedRetryAfter;
          }
        }
        if (Array.isArray(errorData.dropped)) {
          error.dropped = errorData.dropped;
        }
        throw error;
      }

      return activeResponse;
    } catch (error) {
      const status = error?.status;
      console.error('API request error', typeof status === 'number' ? status : 'unknown');
      throw error;
    }
  }

  /**
   * Permission summary for the signed-in user.
   * Auth-only on the API so an account with no roles still gets 200.
   */
  async getPermissions() {
    const response = await this.request('/user/permissions', {
      method: 'GET',
    });
    return await response.json();
  }

  /**
   * Version from the public OpenAPI document this UI is calling.
   * Unauthenticated on purpose: do not use request(), which attaches a bearer
   * token and treats 401 as a signed-out session.
   * Returns null when the document cannot be read.
   */
  async getPublicApiVersion() {
    const baseUrl = (this.baseUrl || '').replace(/\/$/, '');
    if (!baseUrl) {
      return null;
    }

    try {
      const response = await fetch(`${baseUrl}/openapi.json`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        return null;
      }

      const spec = await response.json();
      const version = spec?.info?.version;
      if (typeof version !== 'string') {
        return null;
      }

      const trimmed = version.trim();
      return trimmed || null;
    } catch {
      return null;
    }
  }
}

Object.assign(ApiClient.prototype, peopleApiMethods, flightsApiMethods, operationsApiMethods);

export const api = new ApiClient();
