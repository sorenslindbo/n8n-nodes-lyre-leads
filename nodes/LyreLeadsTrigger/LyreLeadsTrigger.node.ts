import { createHmac, timingSafeEqual } from 'crypto';
import {
	NodeConnectionTypes,
	type IDataObject,
	type IHookFunctions,
	type IHttpRequestMethods,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookFunctions,
	type IWebhookResponseData,
} from 'n8n-workflow';

const BASE_URL = 'https://lyreleads.com';

// A delivery older than this is refused, so a captured request can't be replayed later.
const MAX_AGE_SECONDS = 300;

async function lyreRequest(
	this: IHookFunctions,
	method: IHttpRequestMethods,
	path: string,
	body?: IDataObject,
): Promise<IDataObject> {
	return (await this.helpers.httpRequestWithAuthentication.call(this, 'lyreLeadsApi', {
		method,
		url: `${BASE_URL}${path}`,
		body,
		json: true,
	})) as IDataObject;
}

/**
 * Lyre signs each delivery with HMAC-SHA256 over "<X-Lyre-Timestamp>.<raw body>" and
 * sends the hex digest as X-Lyre-Signature: sha256=<digest>.
 */
export function signatureIsValid(
	secret: string,
	timestamp: string | undefined,
	signature: string | undefined,
	rawBody: string,
	nowSeconds: number,
): boolean {
	if (!timestamp || !signature) return false;
	const sent = Number(timestamp);
	if (!Number.isFinite(sent) || Math.abs(nowSeconds - sent) > MAX_AGE_SECONDS) return false;
	const expected =
		'sha256=' + createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
	const a = Buffer.from(expected);
	const b = Buffer.from(signature);
	return a.length === b.length && timingSafeEqual(a, b);
}

export class LyreLeadsTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Lyre Leads Trigger',
		name: 'lyreLeadsTrigger',
		icon: { light: 'file:../../icons/lyreLeads.svg', dark: 'file:../../icons/lyreLeads.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description:
			'Starts the workflow when a business you hold changes, or when a Lyre Leads job ends',
		defaults: {
			name: 'Lyre Leads Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'lyreLeadsApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				required: true,
				default: ['signal.detected'],
				description: 'The events that start the workflow',
				options: [
					{
						name: 'Business Changed',
						value: 'signal.detected',
						description:
							'A business you hold changed between two reads of its website or listing, such as a new booking system or a jump in reviews',
					},
					{
						name: 'Job Completed',
						value: 'job.completed',
						description: 'An enrichment, contact discovery or email verification job finished',
					},
					{
						name: 'Job Failed',
						value: 'job.failed',
						description: 'An enrichment, contact discovery or email verification job failed',
					},
				],
			},
			{
				displayName:
					'Lyre Leads only delivers to a public https address, so a workflow running on localhost won’t receive events',
				name: 'notice',
				type: 'notice',
				default: '',
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const data = this.getWorkflowStaticData('node');
				const answer = await lyreRequest.call(this, 'GET', '/api/v1/webhooks');
				const hooks = (Array.isArray(answer.webhooks) ? answer.webhooks : []) as IDataObject[];
				for (const hook of hooks) {
					if (hook.url !== webhookUrl) continue;
					if (
						data.webhookId !== undefined &&
						String(hook.id) === String(data.webhookId) &&
						data.webhookSecret
					) {
						return true;
					}
					// A subscription to this address whose signing secret this node doesn't
					// hold can't be checked, so it is replaced with a fresh one.
					await lyreRequest.call(
						this,
						'DELETE',
						`/api/v1/webhooks/${encodeURIComponent(String(hook.id))}`,
					);
				}
				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const events = this.getNodeParameter('events') as string[];
				const created = await lyreRequest.call(this, 'POST', '/api/v1/webhooks', {
					url: webhookUrl,
					events,
					description: 'n8n workflow',
				});
				if (created.id === undefined || !created.secret) return false;
				const data = this.getWorkflowStaticData('node');
				data.webhookId = created.id;
				data.webhookSecret = created.secret;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node');
				if (data.webhookId !== undefined) {
					try {
						await lyreRequest.call(
							this,
							'DELETE',
							`/api/v1/webhooks/${encodeURIComponent(String(data.webhookId))}`,
						);
					} catch (error) {
						this.logger.warn(
							`Lyre Leads Trigger: could not remove webhook ${String(data.webhookId)}: ${(error as Error).message}`,
						);
						return false;
					}
					delete data.webhookId;
					delete data.webhookSecret;
				}
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const data = this.getWorkflowStaticData('node');
		const secret = data.webhookSecret as string | undefined;
		if (secret) {
			const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body);
			const valid = signatureIsValid(
				secret,
				req.header('x-lyre-timestamp'),
				req.header('x-lyre-signature'),
				raw,
				Math.floor(Date.now() / 1000),
			);
			if (!valid) {
				const res = this.getResponseObject();
				res.status(401).send('Signature check failed').end();
				return { noWebhookResponse: true };
			}
		}

		const body = this.getBodyData();
		const events = this.getNodeParameter('events') as string[];
		if (typeof body.event === 'string' && !events.includes(body.event)) {
			return {};
		}
		return {
			workflowData: [this.helpers.returnJsonArray(body)],
		};
	}
}
