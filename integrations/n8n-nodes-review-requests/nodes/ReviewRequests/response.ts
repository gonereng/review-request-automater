import {
	NodeApiError,
	type IExecuteSingleFunctions,
	type IN8nHttpFullResponse,
	type INodeExecutionData,
	type JsonObject,
} from 'n8n-workflow';

type ApiBody = { error?: string; errors?: string[]; status?: string } & JsonObject;

/**
 * Turns the API's error responses into clear n8n errors (the API explains what's wrong, e.g.
 * "phone: phone or email is required"), and passes successful responses through as the item.
 */
export async function handleResponse(
	this: IExecuteSingleFunctions,
	_items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	const body = (typeof response.body === 'object' && response.body !== null ? response.body : {}) as ApiBody;
	if (response.statusCode < 400) return [{ json: body }];

	const reason = Array.isArray(body.errors) && body.errors.length > 0 ? body.errors.join('; ') : body.error;
	const messages: Record<number, string> = {
		401: 'The API key was rejected. Check the Review Requests credential (app URL and API key).',
		422: `Review Requests could not use this customer: ${reason ?? 'invalid data'}`,
		429: `Too many requests to Review Requests. ${reason ?? 'Please slow down.'}`,
	};
	throw new NodeApiError(this.getNode(), body, {
		message: messages[response.statusCode] ?? `Review Requests answered ${response.statusCode}: ${reason ?? 'unknown error'}`,
		description: reason,
		httpCode: String(response.statusCode),
	});
}
