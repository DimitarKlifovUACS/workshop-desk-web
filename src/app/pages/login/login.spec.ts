import { TestBed } from '@angular/core/testing';
import {
  EventTypes,
  OidcSecurityService,
  PublicEventsService,
  ValidationResult,
} from 'angular-auth-oidc-client';
import { Subject } from 'rxjs';
import { SignInResult } from '../../core/auth/sign-in-result';
import { Login } from './login';

describe('Login', () => {
  const events = new Subject<{ type: EventTypes; value?: unknown }>();

  async function setup() {
    const authorize = vi.fn();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [{ provide: OidcSecurityService, useValue: { authorize } }],
    }).compileComponents();
    TestBed.inject(SignInResult).start({
      registerForEvents: () => events.asObservable(),
    } as unknown as PublicEventsService);

    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    return { fixture, authorize, element: fixture.nativeElement as HTMLElement };
  }

  it('starts the Auth0 sign-in straight with Google when the button is clicked', async () => {
    const { authorize, element } = await setup();
    const button = element.querySelector('button');
    expect(button?.textContent).toContain('Login with Google');
    expect(element.querySelector('[role="alert"]')).toBeNull();

    button?.click();

    expect(authorize).toHaveBeenCalledWith(undefined, { customParams: { connection: 'google-oauth2' } });
  });

  it('explains a failed sign-in, e.g. a wrong device clock', async () => {
    const { fixture, element } = await setup();

    events.next({
      type: EventTypes.NewAuthenticationResult,
      value: { isAuthenticated: false, isRenewProcess: false, validationResult: ValidationResult.MaxOffsetExpired },
    });
    await fixture.whenStable();

    const alert = element.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('clock');
    expect(alert?.textContent).toContain('MaxOffsetExpired');
  });

  it('shows nothing after a successful sign-in', async () => {
    const { fixture, element } = await setup();

    events.next({
      type: EventTypes.NewAuthenticationResult,
      value: { isAuthenticated: true, isRenewProcess: false, validationResult: ValidationResult.Ok },
    });
    await fixture.whenStable();

    expect(element.querySelector('[role="alert"]')).toBeNull();
  });
});
