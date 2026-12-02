import type { INodeProperties } from 'n8n-workflow';
import { leadFilters, pagedLeads } from '../shared/descriptions';
import { sendAreas, splitCitySearch } from '../shared/transforms';

const forSearch = { resource: ['search'] };
const only = (...operation: string[]) => ({ show: { resource: ['search'], operation } });

const detailOption: INodeProperties = {
	displayName: 'Detail',
	name: 'detail',
	type: 'options',
	default: 'full',
	description: 'How much to read about each new business',
	options: [
		{
			name: 'Full Leads',
			value: 'full',
			description:
				'One token per new business. Its website is read for emails, owner, software and whether it is the kind of business searched for.',
		},
		{
			name: 'Listings Only',
			value: 'listing',
			description:
				'One token per 5 new businesses. The Google Maps listing only: no website read, no emails, no match verdict.',
		},
	],
	routing: { send: { type: 'body', property: 'detail' } },
};

const spendAllOption: INodeProperties = {
	displayName: 'Use Whole Balance',
	name: 'spend_all',
	type: 'boolean',
	default: false,
	description:
		'Whether a free account may spend its whole balance. A free account with 200 tokens or more keeps 100 back for owners’ emails and email checks, as the website does.',
	routing: { send: { type: 'body', property: 'spend_all' } },
};

export const searchDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: forSearch },
		options: [
			{
				name: 'Cancel',
				value: 'cancel',
				action: 'Cancel a running area search',
				description: 'Stop an area search that is still running',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/api/v1/searches/{{ encodeURIComponent($parameter.searchId) }}',
					},
				},
			},
			{
				name: 'Estimate Areas',
				value: 'estimateAreas',
				action: 'Estimate an area search',
				description: 'Free. How big an area search would be before you run it.',
				routing: {
					request: { method: 'POST', url: '/api/v1/searches/estimate' },
				},
			},
			{
				name: 'Get City Results',
				value: 'getCityResults',
				action: 'Get the businesses a city search added',
				description:
					'Free. The businesses a city search added to your account, by its search ID, optionally waiting until their websites have been read. Businesses you already held are not in it.',
				routing: {
					request: { method: 'GET', url: '/api/v1/results' },
					output: {
						postReceive: [{ type: 'rootProperty', properties: { property: 'results' } }],
					},
				},
			},
			{
				name: 'Get Results',
				value: 'getResults',
				action: 'Get the businesses an area search added',
				description: 'Free. The businesses an area search added, with filters.',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/v1/searches/{{ encodeURIComponent($parameter.searchId) }}/results',
					},
					output: {
						postReceive: [{ type: 'rootProperty', properties: { property: 'results' } }],
					},
				},
			},
			{
				name: 'Get Status',
				value: 'getStatus',
				action: 'Get the status of an area search',
				description: 'Free. Progress of an area search, and whether it has finished.',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/v1/searches/{{ encodeURIComponent($parameter.searchId) }}',
					},
				},
			},
			{
				name: 'Search Areas',
				value: 'searchAreas',
				action: 'Search whole areas',
				description:
					'Search one or more whole areas as a background job. Spends tokens. Returns a search ID at once.',
				routing: {
					request: { method: 'POST', url: '/api/v1/searches' },
				},
			},
			{
				name: 'Search City',
				value: 'searchCity',
				action: 'Search one city',
				description:
					'Search one city from its centre, up to 100 businesses, answered in the same request. Spends tokens.',
				routing: {
					request: { method: 'POST', url: '/api/v1/search' },
					output: { postReceive: [splitCitySearch] },
				},
			},
		],
		default: 'searchCity',
	},

	// ── Search City ──────────────────────────────────────────────────────────
	{
		displayName: 'Keyword',
		name: 'query',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. roofing contractor',
		description: 'The kind of business, as you would type it into Google Maps',
		displayOptions: {
			show: { ...forSearch, operation: ['searchCity', 'searchAreas', 'estimateAreas'] },
		},
		routing: { send: { type: 'body', property: 'query' } },
	},
	{
		displayName: 'City',
		name: 'city',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Austin, TX',
		displayOptions: only('searchCity'),
		routing: { send: { type: 'body', property: 'city' } },
	},
	{
		displayName: 'Country',
		name: 'country',
		type: 'string',
		required: true,
		default: 'United States',
		description: 'The country’s name in English, such as United States, Canada or Denmark',
		displayOptions: {
			show: { ...forSearch, operation: ['searchCity', 'searchAreas', 'estimateAreas'] },
		},
		routing: { send: { type: 'body', property: 'country' } },
	},
	{
		displayName: 'Output',
		name: 'output',
		type: 'options',
		default: 'items',
		displayOptions: only('searchCity'),
		options: [
			{
				name: 'One Item per Business',
				value: 'items',
				description: 'Each business is its own item and carries the search_id',
			},
			{
				name: 'Whole Response',
				value: 'response',
				description:
					'One item: the businesses plus the tokens used, the search ID and how far reading their websites has got',
			},
		],
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: only('searchCity'),
		options: [
			detailOption,
			{
				displayName: 'Pages',
				name: 'pages',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 5 },
				default: 1,
				description: 'Pages of 20 businesses to fetch, up to 5. Each new business costs one token.',
				routing: { send: { type: 'body', property: 'pages' } },
			},
			{
				displayName: 'Start Page',
				name: 'page',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 5 },
				default: 1,
				description: 'The page to start at. Start Page plus Pages minus one is at most 5.',
				routing: { send: { type: 'body', property: 'page' } },
			},
			spendAllOption,
			{
				displayName: 'Wait for Websites (Seconds)',
				name: 'wait_seconds',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 60 },
				default: 0,
				description:
					'Hold the answer up to this many seconds while the new businesses’ websites are read, so emails, owners and the match verdict come back in it. Twenty businesses usually take under three minutes; use Get City Results to read them later.',
				routing: { send: { type: 'body', property: 'wait_seconds' } },
			},
		],
	},

	// ── Search Areas / Estimate Areas ────────────────────────────────────────
	{
		displayName: 'Areas',
		name: 'areas',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		placeholder: 'Houston, Texas\nAustin, Texas',
		description:
			'One area per line, as "City, State" or an area ID from Area → Get Many. A name that fits more than one place is never guessed: the search stops and lists the candidates.',
		displayOptions: only('searchAreas', 'estimateAreas'),
		routing: { send: { preSend: [sendAreas] } },
	},
	{
		displayName: 'Options',
		name: 'areaOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: only('searchAreas', 'estimateAreas'),
		options: [
			detailOption,
			{
				displayName: 'Method',
				name: 'mode',
				type: 'options',
				default: 'city',
				options: [
					{
						name: 'City Centre',
						value: 'city',
						description: 'Pages from each area’s centre. Cheaper, and enough for a small town.',
					},
					{
						name: 'Grid',
						value: 'grid',
						description:
							'Searches the area from many overlapping points and keeps going where it finds new businesses. Finds far more in a big city.',
					},
				],
				routing: { send: { type: 'body', property: 'mode' } },
			},
			spendAllOption,
		],
	},

	// ── Get Status / Get Results / Cancel ────────────────────────────────────
	{
		displayName: 'Search ID',
		name: 'searchId',
		type: 'string',
		required: true,
		default: '',
		description: 'The job_id Search Areas returned',
		displayOptions: only('getStatus', 'getResults', 'cancel'),
	},
	...pagedLeads({ resource: ['search'], operation: ['getResults'] }),
	leadFilters({ resource: ['search'], operation: ['getResults'] }),

	// ── Get City Results ─────────────────────────────────────────────────────
	{
		displayName: 'Search ID',
		name: 'citySearchId',
		type: 'string',
		required: true,
		default: '',
		description: 'The search_id Search City returned',
		displayOptions: only('getCityResults'),
		routing: { send: { type: 'query', property: 'search_id' } },
	},
	{
		displayName: 'Limit',
		name: 'cityLimit',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 100 },
		default: 100,
		description: 'Max number of results to return',
		displayOptions: only('getCityResults'),
		routing: { send: { type: 'query', property: 'limit' } },
	},
	{
		displayName: 'Wait for Websites (Seconds)',
		name: 'cityWait',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 60 },
		default: 0,
		description:
			'Hold the answer up to this many seconds until the search’s websites have all been read',
		displayOptions: only('getCityResults'),
		routing: { send: { type: 'query', property: 'wait_seconds' } },
	},
];
