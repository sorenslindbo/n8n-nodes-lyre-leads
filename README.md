# n8n-nodes-lyre-leads

This is an n8n community node. It lets you use [Lyre Leads](https://lyreleads.com) in your n8n workflows.

Lyre Leads finds local businesses on Google Maps and then reads each one's own website: the emails it publishes, the owner where the site names one, the software it runs, and whether it really is the kind of business you searched for. Emails can then be checked at the mailbox, and the people behind a business found and verified.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation)
[Credentials](#credentials)
[Operations](#operations)
[Trigger](#trigger)
[Usage](#usage)
[What it costs](#what-it-costs)
[Compatibility](#compatibility)
[Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-lyre-leads`.

## Credentials

You need a Lyre Leads account and an API key. Every plan has API access, the free one included.

1. Sign up at [lyreleads.com](https://lyreleads.com/register). A free account is 500 leads a month, no card needed.
2. Open your [account page](https://lyreleads.com/account), go to **API Keys** and create a key. It starts with `lyre_`.
3. In n8n, create a **Lyre Leads API** credential and paste the key. n8n checks it by reading your balance.

## Operations

**Search**

| Operation | What it does | Cost |
| --- | --- | --- |
| Search City | Searches one city from its centre and answers in the same request, up to 100 businesses (5 pages of 20). | 1 token per new business |
| Search Areas | Searches one or more whole areas as a background job. Choose **Grid** to search a big city from many overlapping points. | 1 token per new business |
| Estimate Areas | How big an area search would be before you run it. | Free |
| Get Status | Progress of an area search, and whether it has finished. | Free |
| Get Results | The businesses an area search added, with filters. | Free |
| Get City Results | The businesses a city search added to your account, by its search ID, optionally waiting until their websites have been read. Businesses you already held aren't in it. | Free |
| Cancel | Stops a running area search. | Free |

**Lead** (a business you hold)

| Operation | What it does | Cost |
| --- | --- | --- |
| Get | One lead, the full record. | Free |
| Get Many | Your leads, with filters such as Only Matches, Has Verified Email and Minimum Reviews. | Free |
| Verify Emails | Checks each lead's business email at the mailbox. | 3 tokens per address that comes back verified |
| Find Owner Emails | For leads that name their owner, guesses and checks the owner's own address. | 10 tokens per verified address |
| Find Contacts | Searches the open web for the people behind each business and verifies their addresses. Paid plans only. | 25 tokens per verified contact, 10 for the owner a lead already names |

**Contact** (a named person at a business you hold)

| Operation | What it does | Cost |
| --- | --- | --- |
| Get Many | The people found so far, each with their company. | Free |
| Verify Emails | Checks each contact's address at the mailbox. | 3 tokens per verified address |

**Job**: Get returns the progress of a Verify Emails, Find Contacts or Find Owner Emails job. Those three answer with a `jobId` at once and run in the background.

**Area**: Get Many finds the areas a search accepts in a country, biggest first, each with an ID. Use the ID when a name fits more than one place: there are 13 places called Springfield in the US, and a search never guesses which one you meant.

**Account**: Get Balance returns your plan and token balance.

The Lyre Leads node can also be used as a tool by n8n's AI Agent.

## Trigger

**Lyre Leads Trigger** starts a workflow on these events:

- **Business Changed**: a business you hold changed between two reads, such as a booking system added to its website or a jump in its Google reviews.
- **Job Completed** and **Job Failed**: an enrichment, contact discovery or email verification job ended.

When you activate the workflow, the trigger subscribes itself to Lyre Leads, and when you deactivate it, the subscription is removed. Every delivery is signed, and the trigger drops one whose signature doesn't match or that is more than five minutes old.

Lyre Leads only delivers to a public `https` address, so the trigger doesn't work on an n8n instance that runs on `localhost`.

## Usage

**New businesses in a city, straight into a sheet.** Lyre Leads → Search City (keyword `roofing contractor`, city `Austin, TX`, Output: One Item per Business) → Google Sheets → Append Row. Each item is one business with its name, address, phone, website, rating and Google Maps link.

The website of each new business is read after the search, which usually takes a couple of minutes for 20. To have the emails and owners in the same run, set **Wait for Websites** (up to 60 seconds), or add a Wait node and then Search → Get City Results with the `search_id` and its own wait.

**A whole city, with only the matches.**

1. Search → Search Areas, Method **Grid**. It answers with a `job_id` straight away.
2. Wait, then Search → Get Status with that `job_id`. Loop back to the Wait while `finished` is false.
3. Search → Get Results with the same ID, Return All on, filter **Only Matches**.

A grid search covers a big city far more fully than one search from its centre. In Houston it found 1,061 roofing contractors where paging from the centre found 255.

**Verified emails only.** Pass the IDs from a search into Lead → Verify Emails. An expression such as `{{ $json.result_ids }}` (with Search City's Output set to Whole Response) sends the whole search in one job. Poll Job → Get with the `jobId` until `status` is `completed`, then Lead → Get Many with **Has Verified Email**.

**React to a change.** Lyre Leads Trigger (Business Changed) → Slack or your CRM. Leads enrolled in the monthly re-read are read again about once a month, and a change between two reads fires the event.

## What it costs

Prices are in tokens, taken from your Lyre Leads balance.

- A new business is 1 token. A business you already hold is never charged again.
- **Listings Only** (an option on both searches) saves the Google Maps listing without reading the website, at 1 token per 5 new businesses.
- Verifying an email is 3 tokens, charged only when it comes back verified.
- The owner's own email is 10 tokens and a contact from Find Contacts is 25, both charged only when the address comes back verified.
- Every operation that only reads is free.
- On the free plan, a balance of 200 or more keeps 100 back for owners' emails and email checks, as the website does. Both searches have **Use Whole Balance** to spend those too.

Plans and prices are on [lyreleads.com/pricing](https://lyreleads.com/pricing).

## Compatibility

Built with the `n8n-node` tool (1.4.1) against `n8n-workflow` 3.4, and tested in n8n 2.50.6 against the live Lyre Leads API. It has no runtime dependencies.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Lyre Leads API documentation](https://lyreleads.com/developers)
- [The API's OpenAPI file](https://lyreleads.com/api/v1/openapi.json)
- Questions: support@lyreleads.com

## Version history

See [CHANGELOG.md](CHANGELOG.md).
