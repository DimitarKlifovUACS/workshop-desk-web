import { TestBed } from '@angular/core/testing';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { Login } from './login';

describe('Login', () => {
  it('starts the Auth0 sign-in straight with Google when the button is clicked', async () => {
    const authorize = vi.fn();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [{ provide: OidcSecurityService, useValue: { authorize } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button');
    expect(button?.textContent).toContain('Login with Google');

    button?.click();

    expect(authorize).toHaveBeenCalledWith(undefined, { customParams: { connection: 'google-oauth2' } });
  });
});
