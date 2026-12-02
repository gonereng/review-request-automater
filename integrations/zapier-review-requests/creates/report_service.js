'use strict';

const { baseUrl, compact, toBoolean } = require('../utils');

const perform = async (z, bundle) => {
  const d = bundle.inputData;
  const response = await z.request({
    method: 'POST',
    url: `${baseUrl(bundle)}/api/v1/events`,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: compact({
      customerName: d.customerName,
      phone: d.phone,
      email: d.email,
      smsConsent: toBoolean(d.smsConsent),
      completedAt: d.completedAt,
      externalId: d.externalId,
      serviceType: d.serviceType,
      staffName: d.staffName,
    }),
  });
  return response.data;
};

module.exports = {
  key: 'report_service',
  noun: 'Completed Service',
  display: {
    label: 'Report Completed Service',
    description:
      'Schedules a Google review request for a customer whose service is done. It goes out by SMS or email after your configured delay.',
  },
  operation: {
    inputFields: [
      { key: 'customerName', label: 'Customer Name', required: true, type: 'string' },
      {
        key: 'phone',
        label: 'Mobile Phone',
        type: 'string',
        helpText: 'Phone or email is required. Numbers without a country code use the country set in Review Requests.',
      },
      { key: 'email', label: 'Email', type: 'string', helpText: 'Phone or email is required.' },
      {
        key: 'smsConsent',
        label: 'SMS Consent',
        type: 'boolean',
        default: 'no',
        helpText: 'Did the customer agree to receive text messages? Without consent, Review Requests sends an email instead.',
      },
      {
        key: 'completedAt',
        label: 'Completed At',
        type: 'datetime',
        helpText: 'When the service was finished. Leave empty for "now".',
      },
      {
        key: 'externalId',
        label: 'External ID',
        type: 'string',
        helpText: 'Your job or invoice number. Sending the same ID again is safe: it is reported as a duplicate instead of asking twice.',
      },
      { key: 'serviceType', label: 'Service Type', type: 'string', helpText: 'Shown in the per-service statistics.' },
      { key: 'staffName', label: 'Staff Name', type: 'string', helpText: 'Who did the job; shown in the per-staff statistics.' },
    ],
    perform,
    sample: {
      status: 'scheduled',
      id: '6b1024a8000041f73be3',
      channel: 'sms',
      sendAt: '2026-12-03T14:00:00.000Z',
    },
    outputFields: [
      { key: 'status', label: 'Status (scheduled, skipped or duplicate)' },
      { key: 'id', label: 'Request ID' },
      { key: 'channel', label: 'Channel' },
      { key: 'sendAt', label: 'Send At', type: 'datetime' },
      { key: 'reason', label: 'Skip Reason' },
      { key: 'message', label: 'Skip Message' },
    ],
  },
};
