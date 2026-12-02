'use strict';

/** Adds the API key to every request. */
const includeApiKey = (request, z, bundle) => {
  if (bundle.authData && bundle.authData.apiKey) {
    request.headers = request.headers || {};
    request.headers.Authorization = `Bearer ${bundle.authData.apiKey}`;
  }
  return request;
};

/**
 * Turns API errors into messages Zapier shows to the user. The API explains what's wrong
 * (e.g. "phone: phone or email is required"), so pass that on instead of a bare status code.
 * Rate limits (429) never get here: zapier-platform-core already turns them into a ThrottledError
 * that retries the step after the API's Retry-After.
 */
const handleErrors = (response, z) => {
  if (response.status < 400) return response;

  let body = {};
  try {
    body = typeof response.data === 'object' && response.data !== null ? response.data : JSON.parse(response.content || '{}');
  } catch (e) {
    body = {};
  }
  const reason = Array.isArray(body.errors) && body.errors.length ? body.errors.join('; ') : body.error;

  if (response.status === 401) {
    throw new z.errors.Error(
      'The API key was rejected. Reconnect Review Requests with a valid key from Webhook API → API keys.',
      'AuthenticationError',
      401,
    );
  }
  if (response.status === 422) {
    throw new z.errors.Error(`Review Requests could not use this customer: ${reason || 'invalid data'}`, 'InvalidData', 422);
  }
  throw new z.errors.Error(`Review Requests answered ${response.status}: ${reason || 'unexpected error'}`, 'ApiError', response.status);
};

module.exports = { befores: [includeApiKey], afters: [handleErrors] };
