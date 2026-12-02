import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class ReviewRequestsApi implements ICredentialType {
	name = 'reviewRequestsApi';

	displayName = 'Review Requests API';

	icon: Icon = { light: 'file:../icons/reviewRequests.svg', dark: 'file:../icons/reviewRequests.dark.svg' };

	documentationUrl =
		'https://github.com/gonereng/review-request-automater/tree/main/integrations/n8n-nodes-review-requests#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'App URL',
			name: 'baseUrl',
			type: 'string',
			default: '',
			required: true,
			placeholder: 'https://app.example.com',
			description: 'The address of your Review Requests app, without a trailing slash',
		},
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Create one in Review Requests under Webhook API → API keys. It starts with rra_live_.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}',
			url: '/api/v1/me',
			method: 'GET',
		},
	};
}
