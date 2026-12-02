'use strict';

/** The customer's app address without trailing slashes, e.g. https://app.example.com */
const baseUrl = (bundle) => String(bundle.authData.baseUrl || '').trim().replace(/\/+$/, '');

/** Zapier may pass booleans as true/false or as text ("yes", "true") when a value is mapped. */
const toBoolean = (value) => {
  if (typeof value === 'boolean') return value;
  return ['true', 'yes', 'y', '1'].includes(String(value || '').trim().toLowerCase());
};

/** Drops empty optional values so the API applies its defaults (e.g. completedAt = now). */
const compact = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''));

module.exports = { baseUrl, toBoolean, compact };
