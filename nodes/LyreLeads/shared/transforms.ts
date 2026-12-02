import {
	NodeApiError,
	NodeOperationError,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IHttpRequestOptions,
	type IN8nHttpFullResponse,
	type INodeExecutionData,
	type JsonObject,
} from 'n8n-workflow';

/** The areas a search couldn't place, in words, from the API's unknown[] and ambiguous[]. */
export function describeAreaProblems(body: IDataObject): string | undefined {
	const lines: string[] = [];
	const label = (c: IDataObject) => `${String(c.label ?? c.name)} (${String(c.id)})`;
	for (const a of (Array.isArray(body.ambiguous) ? body.ambiguous : []) as IDataObject[]) {
		const candidates = (Array.isArray(a.candidates) ? a.candidates : []) as IDataObject[];
		lines.push(
			`"${String(a.input)}" fits ${String(a.total ?? candidates.length)} places, such as ${candidates
				.slice(0, 5)
				.map(label)
				.join(', ')}. Add the state, or use the ID in brackets.`,
		);
	}
	for (const u of (Array.isArray(body.unknown) ? body.unknown : []) as IDataObject[]) {
		const suggestions = (Array.isArray(u.suggestions) ? u.suggestions : []) as IDataObject[];
		lines.push(
			suggestions.length
				? `"${String(u.input)}" isn't known. Did you mean ${suggestions.map(label).join(', ')}?`
				: `"${String(u.input)}" isn't known. Area → Get Many lists the names a search accepts.`,
		);
	}
	return lines.length ? lines.join('\n') : undefined;
}

/**
 * Lyre's answers carry their reason in "error" ("Insufficient leads.", "1 area is not
 * known for United States."). n8n would replace it with a stock line such as "Bad
 * request - please check your parameters", and with Continue On Fail or in an AI
 * agent that stock line is all anyone sees. Every operation runs this first, on
 * responses that requestDefaults lets through with ignoreHttpStatusErrors.
 */
export async function throwOnApiError(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (response.statusCode < 400) return items;
	const body = (
		response.body && typeof response.body === 'object'
			? response.body
			: { error: String(response.body ?? '') }
	) as IDataObject;
	const reason =
		(typeof body.error === 'string' && body.error) ||
		(typeof body.message === 'string' && body.message) ||
		`Lyre Leads answered with status ${response.statusCode}`;
	const extras: string[] = [];
	const areas = describeAreaProblems(body);
	if (areas) extras.push(areas);
	if (body.leads_needed !== undefined) {
		extras.push(
			`Needs ${String(body.leads_needed)} tokens; the balance is ${String(body.leads_balance)}.`,
		);
	}
	if (typeof body.code === 'string') extras.push(`Code: ${body.code}`);
	throw new NodeApiError(this.getNode(), body as JsonObject, {
		message: reason,
		description: extras.length ? extras.join('\n') : undefined,
		httpCode: String(response.statusCode),
	});
}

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
