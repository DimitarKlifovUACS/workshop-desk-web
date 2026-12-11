import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { SignInResult, signInFailureMessage } from '../../core/auth/sign-in-result';

/** The only public page: a "Login with Google" button that starts the Auth0 sign-in. */
@Component({
  selector: 'app-login',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly oidc = inject(OidcSecurityService);
  private readonly signInResult = inject(SignInResult);

  /** Why the last sign-in failed (code + readable message), or null. */
  protected readonly failure = computed(() => {
    const code = this.signInResult.failure();
    return code ? { code, message: signInFailureMessage(code) } : null;
  });

  protected loginWithGoogle(): void {
    // "connection" tells Auth0 to go straight to Google instead of showing its own login page first
    this.oidc.authorize(undefined, { customParams: { connection: 'google-oauth2' } });
  }
}
