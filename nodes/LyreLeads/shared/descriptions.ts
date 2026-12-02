import type { INodeProperties } from 'n8n-workflow';

type Show = { [key: string]: string[] };

/**
 * Return All and Limit for the routes paged with page and limit, whose answer
 * carries pagination { page, totalPages } (GET /api/v1/leads and the rows of one
 * area search).
 */
export function pagedLeads(show: Show): INodeProperties[] {
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: { show },
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			routing: {
				send: {
					paginate: '={{ $value }}',
					type: 'query',
					property: 'limit',
					value: '500',
				},
				operations: {
					pagination: {
						type: 'generic',
						properties: {
							continue:
								'={{ ($response.body.pagination?.page ?? 1) < ($response.body.pagination?.totalPages ?? 0) }}',
							request: {
								qs: {
									page: '={{ ($response.body.pagination?.page ?? 1) + 1 }}',
								},
							},
						},
					},
				},
			},
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			displayOptions: { show: { ...show, returnAll: [false] } },
			typeOptions: { minValue: 1, maxValue: 500 },
			default: 50,
			description: 'Max number of results to return',
			routing: {
				send: { type: 'query', property: 'limit' },
				output: { maxResults: '={{ $value }}' },
			},
		},
	];
}

/** The lead filters both Lead → Get Many and Search → Get Results take. */
export function leadFilters(show: Show): INodeProperties {
	return {
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show },
		default: {},
		options: [
			{
				displayName: 'Enrichment Status',
				name: 'enrichmentStatus',
				type: 'options',
				default: 'enriched',
				description: 'Where reading the business website stands',
				options: [
					{ name: 'Enriched', value: 'enriched', description: 'The website was read' },
					{ name: 'Failed', value: 'failed', description: 'The website could not be read' },
					{
						name: 'Listing Only',
						value: 'listing_only',
						description: 'Saved without reading the website',
					},
					{ name: 'No Website', value: 'no_website' },
					{ name: 'Pending', value: 'pending', description: 'Not read yet' },
					{
						name: 'Unverifiable',
						value: 'unverifiable',
						description: 'The website answered with a bot check, an empty page or a timeout',
					},
				],
				routing: { send: { type: 'query', property: 'enrichmentStatus' } },
			},
			{
				displayName: 'Enrolled in Monthly Re-Read',
				name: 'enrolled',
				type: 'boolean',
				default: true,
				description:
					'Whether to return only leads enrolled in automatic enrichment (true) or only leads that are not (false)',
				routing: { send: { type: 'query', property: 'enrolled' } },
			},
			{
				displayName: 'Has Contact Email',
				name: 'hasContactEmail',
				type: 'boolean',
				default: true,
				description: 'Whether to return only leads with a named contact’s email on file',
				routing: { send: { type: 'query', property: 'hasContactEmail' } },
			},
			{
				displayName: 'Has Email',
				name: 'hasEmail',
				type: 'boolean',
				default: true,
				description: 'Whether to return only leads with a business email',
				routing: { send: { type: 'query', property: 'hasEmail' } },
			},
			{
				displayName: 'Has Verified Email',
				name: 'hasVerifiedEmail',
				type: 'boolean',
				default: true,
				description: 'Whether to return only leads whose business email came back verified',
				routing: { send: { type: 'query', property: 'hasVerifiedEmail' } },
			},
			{
				displayName: 'Minimum Rating',
				name: 'minRating',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 5, numberPrecision: 1 },
				default: 4,
				description: 'Lowest Google star rating to return',
				routing: { send: { type: 'query', property: 'minRating' } },
			},
			{
				displayName: 'Minimum Reviews',
				name: 'minReviews',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 10,
				description: 'Fewest Google reviews to return',
				routing: { send: { type: 'query', property: 'minReviews' } },
			},
			{
				displayName: 'Only Matches',
				name: 'relevanceYes',
				type: 'boolean',
				default: true,
				description:
					'Whether to return only businesses judged to be the kind of business that was searched for',
				routing: { send: { type: 'query', property: 'relevanceYes' } },
			},
		],
	};
}
