import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { contactDescription } from './resources/contact';
import { leadDescription } from './resources/lead';
import { accountDescription, areaDescription, jobDescription } from './resources/other';
import { searchDescription } from './resources/search';

export class LyreLeads implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Lyre Leads',
		name: 'lyreLeads',
		icon: { light: 'file:../../icons/lyreLeads.svg', dark: 'file:../../icons/lyreLeads.dark.svg' },
		group: ['input'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Find local businesses on Google Maps, read from their own websites, with verified emails and named owners',
		defaults: {
			name: 'Lyre Leads',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'lyreLeadsApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: 'https://lyreleads.com',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Account', value: 'account' },
					{ name: 'Area', value: 'area' },
					{ name: 'Contact', value: 'contact' },
					{ name: 'Job', value: 'job' },
					{ name: 'Lead', value: 'lead' },
					{ name: 'Search', value: 'search' },
				],
				default: 'search',
			},
			...searchDescription,
			...leadDescription,
			...contactDescription,
			...jobDescription,
			...areaDescription,
			...accountDescription,
		],
	};
}
