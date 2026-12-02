import {
	NodeOperationError,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IHttpRequestOptions,
	type IN8nHttpFullResponse,
	type INodeExecutionData,
} from 'n8n-workflow';

/**
 * Lead and contact ids arrive as a comma-separated string ("101, 102"), a single
 * number, or an array from an expression ({{ $json.result_ids }}). The API wants an
 * array of integers.
 */
export function parseIds(value: unknown): number[] {
	const parts: unknown[] = Array.isArray(value)
		? value
		: typeof value === 'number'
			? [value]
			: String(value ?? '').split(/[\s,;]+/);
	const ids: number[] = [];
	for (const part of parts) {
		const text = String(part).trim();
		if (text === '') continue;
		const id = Number(text);
		if (!Number.isInteger(id) || id <= 0) {
			throw new Error(`"${text}" is not a lead or contact ID. IDs are whole numbers.`);
		}
		if (!ids.includes(id)) ids.push(id);
	}
	return ids;
}

/**
 * Areas arrive one per line ("Houston, Texas"), separated by semicolons, or as an
 * array from an expression. A name can hold a comma, so a comma never separates.
 */
export function parseAreas(value: unknown): string[] {
	const parts: unknown[] = Array.isArray(value) ? value : String(value ?? '').split(/[\n;]+/);
	return parts.map((part) => String(part).trim()).filter((part) => part !== '');
}

function withBody(requestOptions: IHttpRequestOptions, extra: IDataObject): IHttpRequestOptions {
	requestOptions.body = { ...((requestOptions.body as IDataObject | undefined) ?? {}), ...extra };
	return requestOptions;
}

export async function sendLeadIds(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	let ids: number[];
	try {
		ids = parseIds(this.getNodeParameter('leadIds'));
	} catch (error) {
		throw new NodeOperationError(this.getNode(), (error as Error).message);
	}
	if (ids.length === 0) {
		throw new NodeOperationError(this.getNode(), 'Add at least one lead ID');
	}
	return withBody(requestOptions, { resultIds: ids });
}

export async function sendContactIds(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	let ids: number[];
	try {
		ids = parseIds(this.getNodeParameter('contactIds'));
	} catch (error) {
		throw new NodeOperationError(this.getNode(), (error as Error).message);
	}
	if (ids.length === 0) {
		throw new NodeOperationError(this.getNode(), 'Add at least one contact ID');
	}
	return withBody(requestOptions, { personIds: ids });
}

export async function sendAreas(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const areas = parseAreas(this.getNodeParameter('areas'));
	if (areas.length === 0) {
		throw new NodeOperationError(this.getNode(), 'Add at least one area, one per line');
	}
	return withBody(requestOptions, { areas });
}

/**
 * A city search answers with the businesses and, beside them, the search's own
 * facts. One item per business is what the next node wants; each keeps the
 * search_id, so a later step can read the same search again once its websites
 * have been read. "Whole Response" keeps the answer as it came.
 */
export async function splitCitySearch(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (this.getNodeParameter('output', 'items') !== 'items') return items;
	const body = response.body as IDataObject;
	const results = Array.isArray(body?.results) ? (body.results as IDataObject[]) : [];
	return results.map((result) => ({
		json: { ...result, search_id: body.search_id ?? null },
	}));
}
