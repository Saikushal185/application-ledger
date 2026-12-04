# Sources and reuse decisions

The multi-channel workflow, referral distinction and preference for automatic capture come from the project owner's brief. Version one contains original code, styling and tests, with zero packaged third-party dependencies.

| Reference reviewed | Idea or constraint | Reuse decision |
| --- | --- | --- |
| [dumont94/gmail-job-tracker](https://github.com/dumont94/gmail-job-tracker/tree/bac6a55466d2d0eb3230824131564e7cea3ea4fe) | Turn receipts into rows and advance statuses from replies. Its company-only lookup can attach a reply to the wrong role. | MIT. If code is incorporated later, include its copyright and full permission notice with the copied portions. Keep this as an email reference. |
| [rutuu/ApplyTrail](https://github.com/rutuu/ApplyTrail/tree/d207b21e4cc6f080840f99ed83cf577faffde86a) | Group email-derived applications in a dashboard. | MIT. No imports. Inspect file-specific notices and dependency licenses before bringing any component into a later release. |
| [SarahEGood/gmail_job_tracker](https://github.com/SarahEGood/gmail_job_tracker/tree/0435ff2098a398de675420ba2a5b54b78d9b63f9) | Keep ambiguous updates for review. | No repository license identified at this revision. Use the general idea only. Obtain permission before copying implementation or documentation. |
| [Google Forms documentation](https://support.google.com/docs/answer/2839588) | Form owners can customize the confirmation text. | Behavioral reference for design. Browser page structure is an implementation detail and can change. |
| [LinkedIn Job Tracker documentation](https://www.linkedin.com/help/linkedin/answer/a8684146) | Native submissions and external redirects expose different evidence. | Roadmap reference. Review platform access terms and supported integration paths before implementing a connector. |

Public visibility alone does not supply a general software reuse license. See [GitHub's licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository). No public release license has been selected for this original repository.

## Implementation references

- Lever's posting IDs, site names and hosted application URLs informed the portal adapter. A read-only check on a public Zoox listing confirmed the form heading and confirmation wording. A direct visit to the confirmation URL also displayed success, so the adapter requires a preceding form submission. [Lever Postings API](https://github.com/lever/postings-api)
- LinkedIn documents the Job Applications fields in its member archive. The importer reads a user-supplied export. [LinkedIn data categories](https://www.linkedin.com/help/linkedin/answer/a1339364/down-your-account-data)
- The Gmail connector uses the documented message list, pagination and read-only OAuth scope. Chrome Identity manages access tokens. [Gmail message list](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list) · [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes) · [Chrome Identity](https://developer.chrome.com/docs/extensions/reference/api/identity)
- The mobile implementation follows the published multipart web share target contract. The service worker, preview, icons and local outbox were written for this project. [Chrome web share target guidance](https://developer.chrome.com/codelabs/project-fugu)
- Playwright Chromium is an optional development tool for the browser checks. The shipped extension and mobile capture files have no bundled third-party code, fonts or artwork. [Playwright](https://github.com/microsoft/playwright)
