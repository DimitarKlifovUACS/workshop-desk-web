import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetail } from '../models';

/** What the UI needs to know about a failed request. */
export interface ApiError {
  status: number; // HTTP status, or 0 when the server could not be reached
  message: string; // a sentence that can be shown to the user
  fieldErrors: Record<string, string>; // validation messages per form field (may be empty)
}

/**
 * Turns any error from an API call into an ApiError, so every page shows errors the same way.
 * The API sends "problem details" JSON; network failures and unexpected errors get a friendly message.
 */
export function toApiError(error: unknown): ApiError {
  if (!(error instanceof HttpErrorResponse)) {
    return { status: 0, message: 'Something went wrong. Please try again.', fieldErrors: {} };
  }

  const problem = isProblemDetail(error.error) ? error.error : undefined;
  const fieldErrors = problem?.fieldErrors ?? {};

  return { status: error.status, message: messageFor(error.status, problem), fieldErrors };
}

function messageFor(status: number, problem: ProblemDetail | undefined): string {
  if (status === 0) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  if (status === 401) {
    return 'Your session has expired. Please sign in again.';
  }
  if (status >= 500) {
    // The server hides internal details, so a general message is clearer than its text
    return 'Something went wrong on the server. Please try again in a moment.';
  }
  if (status === 400 && problem?.fieldErrors && Object.keys(problem.fieldErrors).length > 0) {
    return 'Please correct the highlighted fields.';
  }
  // 404, 409 and other 4xx: the API's own sentence explains the problem (e.g. the completion rule)
  return problem?.detail ?? problem?.title ?? defaultMessage(status);
}

function defaultMessage(status: number): string {
  return status === 404 ? 'This item was not found.' : 'The request could not be completed.';
}

function isProblemDetail(body: unknown): body is ProblemDetail {
  return typeof body === 'object' && body !== null && 'status' in body;
}
