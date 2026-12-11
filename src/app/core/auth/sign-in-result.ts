import { Injectable, signal } from '@angular/core';
import {
  AuthStateResult,
  EventTypes,
  PublicEventsService,
  ValidationResult,
} from 'angular-auth-oidc-client';
import { filter } from 'rxjs';

/**
 * Remembers why the last sign-in failed, so the login page can say so instead of silently
 * showing the button again.
 *
 * The OIDC library checks the returning sign-in (?code=) during app start-up, before the login page
 * exists, and only reports the result as an event. `start()` therefore runs as an app initializer,
 * registered before provideAuth, so it is listening when that event fires.
 */
@Injectable({ providedIn: 'root' })
export class SignInResult {
  private readonly failureCode = signal<ValidationResult | null>(null);

  /** The library's reason code for the last failed sign-in, e.g. "MaxOffsetExpired", or null. */
  readonly failure = this.failureCode.asReadonly();

  start(events: PublicEventsService): void {
    events
      .registerForEvents()
      .pipe(filter((event) => event.type === EventTypes.NewAuthenticationResult))
      .subscribe((event) => {
        const result = event.value as AuthStateResult;
        const failed =
          !result.isAuthenticated &&
          !result.isRenewProcess &&
          result.validationResult !== ValidationResult.Ok &&
          result.validationResult !== ValidationResult.NotSet;
        this.failureCode.set(failed ? result.validationResult : null);
      });
  }
}

/** A message a user can act on, for a reason code from SignInResult. */
export function signInFailureMessage(code: ValidationResult): string {
  switch (code) {
    case ValidationResult.MaxOffsetExpired:
    case ValidationResult.TokenExpired:
      return "Sign-in failed because this device's clock looks wrong. Set the date and time to automatic and try again.";
    case ValidationResult.StatesDoNotMatch:
    case ValidationResult.IncorrectNonce:
      return 'The sign-in was interrupted. Please try again in a single browser tab.';
    default:
      return 'Sign-in did not complete. Please try again.';
  }
}
