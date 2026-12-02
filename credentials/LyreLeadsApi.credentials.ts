import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class LyreLeadsApi implements ICredentialType {
	name = 'lyreLeadsApi';

	displayName = 'Lyre Leads API';

	icon: Icon = { light: 'file:../icons/lyreLeads.svg', dark: 'file:../icons/lyreLeads.dark.svg' };

	documentationUrl = 'https://github.com/sorenslindbo/n8n-nodes-lyre-leads#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description:
				'Create a key on your Lyre Leads account page, under API Keys. It starts with lyre_. Every plan has API access, the free one included.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://lyreleads.com',
			url: '/api/v1/balance',
			method: 'GET',
		},
	};
}
