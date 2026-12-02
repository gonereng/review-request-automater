import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { handleResponse } from './response';

/**
 * Reports a completed service to Review Requests. The app then sends the customer a Google review
 * request by SMS or email after the configured delay. Each input item becomes one request to
 * POST /api/v1/events; the response (scheduled / skipped / duplicate) is the output item.
 */
export class ReviewRequests implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Review Requests',
		name: 'reviewRequests',
		icon: { light: 'file:../../icons/reviewRequests.svg', dark: 'file:../../icons/reviewRequests.dark.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{"Report completed service"}}',
		description: 'Ask customers for a Google review after a completed service',
		defaults: {
			name: 'Review Requests',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'reviewRequestsApi', required: true }],
		requestDefaults: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [{ name: 'Completed Service', value: 'service' }],
				default: 'service',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['service'] } },
				options: [
					{
						name: 'Report',
						value: 'report',
						action: 'Report a completed service',
						description:
							'Schedule a Google review request for a customer whose service is done',
						routing: {
							request: {
								method: 'POST',
								url: '/api/v1/events',
								// Read error bodies ourselves so the API's explanation reaches the user.
								returnFullResponse: true,
								ignoreHttpStatusErrors: true,
							},
							output: { postReceive: [handleResponse] },
						},
					},
				],
				default: 'report',
			},
			{
				displayName: 'Customer Name',
				name: 'customerName',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'Ann Lee',
				displayOptions: { show: { resource: ['service'], operation: ['report'] } },
				routing: { send: { type: 'body', property: 'customerName' } },
			},
			{
				displayName: 'Mobile Phone',
				name: 'phone',
				type: 'string',
				default: '',
				placeholder: '+12125550142',
				description:
					'Phone or email is required. Numbers without a country code are read using the country set in Review Requests.',
				displayOptions: { show: { resource: ['service'], operation: ['report'] } },
				routing: { send: { type: 'body', property: 'phone' } },
			},
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
				description: 'Phone or email is required',
				displayOptions: { show: { resource: ['service'], operation: ['report'] } },
				routing: { send: { type: 'body', property: 'email' } },
			},
			{
				displayName: 'SMS Consent',
				name: 'smsConsent',
				type: 'boolean',
				default: false,
				description:
					'Whether the customer agreed to receive text messages. Without consent, Review Requests sends an email instead.',
				displayOptions: { show: { resource: ['service'], operation: ['report'] } },
				routing: { send: { type: 'body', property: 'smsConsent' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['service'], operation: ['report'] } },
				options: [
					{
						displayName: 'Completed At',
						name: 'completedAt',
						type: 'dateTime',
						default: '',
						description:
							'When the service was finished. Defaults to now. Times without a time zone use the business time zone.',
						routing: { send: { type: 'body', property: 'completedAt' } },
					},
					{
						displayName: 'External ID',
						name: 'externalId',
						type: 'string',
						default: '',
						placeholder: 'INV-1042',
						description:
							'Your job or invoice number. Sending the same ID again is safe: it is reported as a duplicate instead of asking twice.',
						routing: { send: { type: 'body', property: 'externalId' } },
					},
					{
						displayName: 'Service Type',
						name: 'serviceType',
						type: 'string',
						default: '',
						placeholder: 'Water heater repair',
						routing: { send: { type: 'body', property: 'serviceType' } },
					},
					{
						displayName: 'Staff Name',
						name: 'staffName',
						type: 'string',
						default: '',
						placeholder: 'Mia Torres',
						description: 'Who did the job; used for the per-staff statistics',
						routing: { send: { type: 'body', property: 'staffName' } },
					},
				],
			},
		],
	};
}
