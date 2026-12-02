# Changelog

## 0.1.1

- A failed call reports Lyre Leads' own reason ("1 area is not known for United States.", "Insufficient leads."), with any areas it couldn't place and the tokens a search needed, instead of n8n's generic "Bad request" line. That generic line was all an AI agent or Continue On Fail saw.
- Search City has Use Whole Balance, like Search Areas: the API's city search now keeps a free account's 100 tokens back unless it's set.
- First version published from GitHub Actions with a provenance statement.

## 0.1.0

First version.

- Lyre Leads node: Search (Search City, Search Areas, Estimate Areas, Get Status, Get Results, Get City Results, Cancel), Lead (Get, Get Many, Verify Emails, Find Contacts, Find Owner Emails), Contact (Get Many, Verify Emails), Job (Get), Area (Get Many), Account (Get Balance).
- Lyre Leads Trigger: Business Changed, Job Completed and Job Failed, each delivery checked against its signature.
