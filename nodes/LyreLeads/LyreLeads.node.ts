import {
	NodeConnectionTypes,
	type INodeProperties,
	type INodePropertyOptions,
	type INodeType,
	type INodeTypeDescription,
} from 'n8n-workflow';
import { contactDescription } from './resources/contact';
import { leadDescription } from './resources/lead';
import { accountDescription, areaDescription, jobDescription } from './resources/other';
import { searchDescription } from './resources/search';
import { throwOnApiError } from './shared/transforms';

/**
 * Every operation's answer goes through throwOnApiError first, so a failed call
 * reports Lyre's own reason. Applied here to all of them at once, so a new operation
 * can't be added without it.
 */
function withApiErrors(properties: INodeProperties[]): INodeProperties[] {
	return properties.map((property) => {
		if (property.name !== 'operation' || !Array.isArray(property.options)) return property;
		const options = (property.options as INodePropertyOptions[]).map((option) => {
			const routing = option.routing ?? {};
			const output = routing.output ?? {};
			return {
				...option,
				routing: {
					...routing,
					output: { ...output, postReceive: [throwOnApiError, ...(output.postReceive ?? [])] },
				},
			};
		});
		return { ...property, options };
	});
}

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
			// Error answers reach throwOnApiError, which reports them in Lyre's words.
			ignoreHttpStatusErrors: true,
		},
		properties: withApiErrors([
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
		]),
	};
}
