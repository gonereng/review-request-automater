'use strict';

const { baseUrl } = require('./utils');

// Checks the key and returns the business, so the connection can be labeled with its name.
const test = async (z, bundle) => {
  const response = await z.request({ url: `${baseUrl(bundle)}/api/v1/me` });
  return response.data;
};

module.exports = {
  type: 'custom',
  fields: [
    {
      key: 'baseUrl',
      label: 'App URL',
      required: true,
      type: 'string',
      helpText: 'The address of your Review Requests app, for example `https://app.example.com`.',
    },
    {
      key: 'apiKey',
      label: 'API Key',
      required: true,
      type: 'password',
      helpText: 'In Review Requests, open **Webhook API → API keys** and create a key. It starts with `rra_live_`.',
    },
  ],
  test,
  connectionLabel: (z, bundle) => (bundle.inputData.business && bundle.inputData.business.name) || 'Review Requests',
};
