import { LogLevel, OpenIdConfiguration } from 'angular-auth-oidc-client';
import { environment } from '../../../environments/environment';

/**
 * "Login with Google" through Auth0 (OpenID Connect).
 *
 * - Authorization Code flow with PKCE: the browser never holds a client secret.
 * - The `audience` asks Auth0 for an access token meant for our API (without it the API rejects the token).
 * - Refresh tokens (offline_access) renew the access token in the background, so users stay signed in.
 * - secureRoutes: the access token is only attached to requests to our own API, never to other sites.
 */
export const authConfig: OpenIdConfiguration = {
  authority: environment.auth.authority,
  clientId: environment.auth.clientId,
  redirectUrl: window.location.origin,
  postLogoutRedirectUri: window.location.origin,
  scope: 'openid profile email offline_access',
  responseType: 'code',
  customParamsAuthRequest: { audience: environment.auth.audience },
  silentRenew: true,
  useRefreshToken: true,
  renewTimeBeforeTokenExpiresInSeconds: 30,
  secureRoutes: [environment.apiUrl],
  logLevel: LogLevel.Warn,
};
