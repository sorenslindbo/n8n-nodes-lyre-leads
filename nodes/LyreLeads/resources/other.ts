import type { INodeProperties } from 'n8n-workflow';

export const accountDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['account'] } },
		options: [
			{
				name: 'Get Balance',
				value: 'getBalance',
				action: 'Get the token balance',
				description: 'Free. Your plan, your token balance and when it next refills.',
				routing: { request: { method: 'GET', url: '/api/v1/balance' } },
			},
		],
		default: 'getBalance',
	},
];

export const areaDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['area'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many areas',
				description:
					'Free. The areas a search accepts in one country, biggest first, each with an ID.',
				routing: {
					request: { method: 'GET', url: '/api/v1/areas' },
					output: {
						postReceive: [{ type: 'rootProperty', properties: { property: 'areas' } }],
					},
				},
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Country',
		name: 'areaCountry',
		type: 'string',
		required: true,
		default: 'United States',
		description: 'The country’s name in English, such as United States, Canada or Denmark',
		displayOptions: { show: { resource: ['area'], operation: ['getAll'] } },
		routing: { send: { type: 'query', property: 'country' } },
	},
	{
		displayName: 'Name Contains',
		name: 'areaName',
		type: 'string',
		default: '',
		placeholder: 'e.g. Springfield',
		displayOptions: { show: { resource: ['area'], operation: ['getAll'] } },
		routing: { send: { type: 'query', property: 'q' } },
	},
	{
		displayName: 'Limit',
		name: 'areaLimit',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 100 },
		default: 20,
		description: 'Max number of results to return',
		displayOptions: { show: { resource: ['area'], operation: ['getAll'] } },
		routing: { send: { type: 'query', property: 'limit' } },
	},
];

export const jobDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['job'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get a job s status',
				description:
					'Free. Progress of a Verify Emails, Find Contacts or Find Owner Emails job. Poll it until status is completed.',
				routing: {
					request: {
						method: 'GET',
						url: '={{ $parameter.jobType === "verification" ? "/api/verification/job/" : "/api/enrich/contacts/job/" }}{{ encodeURIComponent($parameter.jobId) }}',
					},
				},
			},
		],
		default: 'get',
	},
	{
		displayName: 'Job Type',
		name: 'jobType',
		type: 'options',
		default: 'verification',
		displayOptions: { show: { resource: ['job'], operation: ['get'] } },
		options: [
			{
				name: 'Contacts',
				value: 'contacts',
				description: 'A Find Contacts or Find Owner Emails job',
			},
			{
				name: 'Verification',
				value: 'verification',
				description: 'A Verify Emails job, for leads or contacts',
			},
		],
	},
	{
		displayName: 'Job ID',
		name: 'jobId',
		type: 'string',
		required: true,
		default: '',
		description: 'The jobId the step returned',
		displayOptions: { show: { resource: ['job'], operation: ['get'] } },
	},
];
