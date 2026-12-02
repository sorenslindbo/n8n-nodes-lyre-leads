import type { INodeProperties } from 'n8n-workflow';
import { leadFilters, pagedLeads } from '../shared/descriptions';
import { sendLeadIds } from '../shared/transforms';

const forLead = { resource: ['lead'] };
const only = (...operation: string[]) => ({ show: { resource: ['lead'], operation } });

export const leadDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: forLead },
		options: [
			{
				name: 'Find Contacts',
				value: 'findContacts',
				action: 'Find named contacts for leads',
				description:
					'Search the open web for the people behind each business and verify their addresses. Paid plans. 25 tokens per contact whose address comes back verified, 10 for the owner a lead already names. Runs as a job.',
				routing: {
					request: { method: 'POST', url: '/api/enrich/find-contacts' },
				},
			},
			{
				name: 'Find Owner Emails',
				value: 'findOwnerEmails',
				action: 'Find the owner s email for leads',
				description:
					'For leads that name their owner, guess and check the owner’s own address. 10 tokens per address that comes back verified. Runs as a job.',
				routing: {
					request: { method: 'POST', url: '/api/enrich/find-owner-emails' },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a lead',
				description: 'Free. One lead, the full record.',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/v1/leads/{{ encodeURIComponent($parameter.leadId) }}',
					},
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many leads',
				description: 'Free. The leads you hold, with filters.',
				routing: {
					request: { method: 'GET', url: '/api/v1/leads' },
					output: {
						postReceive: [{ type: 'rootProperty', properties: { property: 'results' } }],
					},
				},
			},
			{
				name: 'Verify Emails',
				value: 'verifyEmails',
				action: 'Verify the business emails of leads',
				description:
					'Check each lead’s business email at the mailbox. 3 tokens per address that comes back verified, nothing for any other answer. Runs as a job.',
				routing: {
					request: { method: 'POST', url: '/api/verification/verify-batch' },
				},
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Lead ID',
		name: 'leadId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 123456',
		displayOptions: only('get'),
	},
	{
		displayName: 'Lead IDs',
		name: 'leadIds',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 101, 102, 103',
		description:
			'Comma-separated lead IDs, or an expression that returns a list of them, such as the result_ids of a city search',
		displayOptions: only('findContacts', 'findOwnerEmails', 'verifyEmails'),
		routing: { send: { preSend: [sendLeadIds] } },
	},
	{
		displayName: 'Owner Only',
		name: 'ownerOnly',
		type: 'boolean',
		default: false,
		description:
			'Whether to look only for the owner’s email, at 10 tokens per verified address. This also works on the free plan.',
		displayOptions: only('findContacts'),
		routing: { send: { type: 'body', property: 'ownerOnly' } },
	},
	...pagedLeads({ resource: ['lead'], operation: ['getAll'] }),
	{
		...leadFilters({ resource: ['lead'], operation: ['getAll'] }),
		options: [
			...(leadFilters({ resource: ['lead'], operation: ['getAll'] }).options as INodeProperties[]),
			{
				displayName: 'City',
				name: 'city',
				type: 'string',
				default: '',
				description: 'The city the lead was found in',
				routing: { send: { type: 'query', property: 'city' } },
			},
			{
				displayName: 'Keyword',
				name: 'query',
				type: 'string',
				default: '',
				description: 'The search keyword the lead was found under',
				routing: { send: { type: 'query', property: 'query' } },
			},
		],
	},
];
