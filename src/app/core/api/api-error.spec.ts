import { HttpErrorResponse } from '@angular/common/http';
import { toApiError } from './api-error';

function httpError(status: number, error: unknown = null): HttpErrorResponse {
  return new HttpErrorResponse({ status, error });
}

describe('toApiError', () => {
  it('uses the API detail for business-rule conflicts (409)', () => {
    const result = toApiError(
      httpError(409, {
        title: 'Conflict',
        status: 409,
        detail: 'Cannot complete order while work items are not done',
      }),
    );

    expect(result).toEqual({
      status: 409,
      message: 'Cannot complete order while work items are not done',
      fieldErrors: {},
    });
  });

  it('keeps the field errors of a validation error (400)', () => {
    const result = toApiError(
      httpError(400, {
        status: 400,
        detail: 'Validation failed',
        fieldErrors: { licensePlate: 'must not be blank' },
      }),
    );

    expect(result.message).toBe('Please correct the highlighted fields.');
    expect(result.fieldErrors).toEqual({ licensePlate: 'must not be blank' });
  });

  it('explains a network failure (status 0)', () => {
    expect(toApiError(httpError(0)).message).toContain('Cannot reach the server');
  });

  it('asks to sign in again on 401', () => {
    expect(toApiError(httpError(401, { status: 401, detail: 'Missing or invalid access token' })).message).toContain(
      'sign in again',
    );
  });

  it('hides server details on 500', () => {
    const result = toApiError(httpError(500, { status: 500, detail: 'An unexpected error occurred' }));
    expect(result.message).toBe('Something went wrong on the server. Please try again in a moment.');
  });

  it('falls back to a default message when the body is not problem details', () => {
    expect(toApiError(httpError(404, 'Not Found')).message).toBe('This item was not found.');
  });

  it('handles errors that are not HTTP errors', () => {
    expect(toApiError(new Error('boom'))).toEqual({
      status: 0,
      message: 'Something went wrong. Please try again.',
      fieldErrors: {},
    });
  });
});
