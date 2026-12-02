import type { INodeProperties } from 'n8n-workflow';
import { returnAllOption } from '../shared/descriptions';
import { sendContactIds } from '../shared/transforms';

const forContact = { resource: ['contact'] };
const only = (...operation: string[]) => ({ show: { resource: ['contact'], operation } });

export const contactDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: forContact },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many contacts',
				description:
					'Free. The named people found at the businesses you hold, each with its company.',
				routing: {
					request: { method: 'GET', url: '/api/v1/people' },
					output: {
						postReceive: [{ type: 'rootProperty', properties: { property: 'people' } }],
					},
				},
			},
			{
				name: 'Verify Emails',
				value: 'verifyEmails',
				action: 'Verify the emails of contacts',
				description:
					'Check each contact’s address at the mailbox. 3 tokens per address that comes back verified, nothing for any other answer. Runs as a job.',
				routing: {
					request: { method: 'POST', url: '/api/v1/people/verify' },
				},
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Contact IDs',
		name: 'contactIds',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 501, 502',
		description: 'Comma-separated contact IDs, or an expression that returns a list of them',
		displayOptions: only('verifyEmails'),
		routing: { send: { preSend: [sendContactIds] } },
	},
	returnAllOption({ resource: ['contact'], operation: ['getAll'] }),
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		displayOptions: { show: { ...forContact, operation: ['getAll'], returnAll: [false] } },
		typeOptions: { minValue: 1, maxValue: 500 },
		default: 50,
		description: 'Max number of results to return',
		routing: {
			send: { type: 'query', property: 'limit' },
			output: { maxResults: '={{ $value }}' },
		},
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: only('getAll'),
		default: {},
		options: [
			{
				displayName: 'Has Email',
				name: 'hasEmail',
				type: 'boolean',
				default: true,
				description: 'Whether to return only contacts with an email address',
				routing: { send: { type: 'query', property: 'hasEmail' } },
			},
			{
				displayName: 'Email Status',
				name: 'emailStatus',
				type: 'multiOptions',
				default: ['verified'],
				description:
					'Return only contacts whose address is in one of these states. Verified is the only state worth sending to.',
				options: [
					{
						name: 'Catch-All',
						value: 'catch_all',
						description: 'The domain accepts every address',
					},
					{ name: 'Invalid', value: 'invalid' },
					{ name: 'Not Checked', value: 'unchecked' },
					{
						name: 'Published',
						value: 'published',
						description: 'Printed on the business’s own site, not checked at the mailbox',
					},
					{ name: 'Unknown', value: 'unknown', description: 'The mail server would not say' },
					{ name: 'Verified', value: 'verified' },
				],
				routing: {
					send: { type: 'query', property: 'emailStatus', value: '={{ $value.join(",") }}' },
				},
			},
			{
				displayName: 'Title Contains',
				name: 'keyword',
				type: 'string',
				default: '',
				placeholder: 'e.g. owner',
				description: 'Return only contacts whose job title contains these words',
				routing: { send: { type: 'query', property: 'keyword' } },
			},
		],
	},
];
