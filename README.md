# Application Ledger

Application Ledger keeps a local record of job applications, referrals and dated responses. Install the desktop extension once and apply normally on supported sites. Open the ledger to search, edit details or resolve uncertain matches.

## Install on desktop

1. Open Chrome's extensions manager, enable Developer mode, and choose **Load unpacked**.
2. Select the **extension** directory in this repository. Use the same directory and Chrome profile when updating.
3. Click **Application Ledger** in Chrome's extensions menu. The Google Forms and Lever detectors are active immediately. Reload job tabs opened before installation.

## Channel coverage

| Channel | What gets captured | Interaction |
| --- | --- | --- |
| Google Forms | Recognized English hiring or referral titles followed by a confirmation panel. An explicit title such as “Hiring: Data Engineer at Acme” supplies both fields. | Automatic on supported forms. An otherwise generic form can inherit job details from a direct link on an enabled company site. |
| Lever | Company site name, posting ID, role, submission time and job board referrer when available. The hosted apply form must submit before its matching confirmation page appears. | Automatic on global and EU Lever hosts. Custom domains and embedded frames need separate coverage. |
| Other company sites | A page with JobPosting structured data supplies company and role. A same-tab application form submission and a recognized English confirmation heading generate the record. | Under **Connect or import**, enable the employer's HTTPS origin once, then reload the page. |
| LinkedIn | Import the Job Applications CSV from your own data download. Each posting has a repeatable ID. External applications are recorded by supported destination sites. | Batch import. Native LinkedIn applications appear after import, and an incoming Gmail receipt can also supply evidence. |
| Gmail | Sent applications, referral requests, incoming receipts and candidate replies using English message patterns. Matching uses posting links and conversation IDs. | One-time OAuth setup. Subsequent sync runs every 30 minutes while Chrome is available. |
| Private messages and mobile | Preview a message or screenshot, check suggested fields, and optionally supply a date. Text inference recognizes explicit role/company phrases. Screenshots are visual references for transcription. | Open **Add a shared update** on desktop or use the mobile share target. Mobile updates can be transferred in one batch. |

### Matching and review

A confirmed submission supplies the applied date. A receipt supplies a received date; the applied date stays unknown until supporting evidence arrives. Referrals keep their own date when converted. Same-company applications can remain separate. A posting ID can match an email to the browser record, while ambiguous updates appear under **Needs review**. Select an existing opportunity, create a separate record or ignore the update. Reimporting an identical source event is safe. Existing records from version 0.1 remain editable.

### Gmail setup for personal use

1. Read this unpacked extension's ID in Chrome's extensions manager.
2. In your own Google Cloud project, enable Gmail API, configure the OAuth consent screen and add your Google account as a test user if the project is in testing. Create a **Chrome Extension** OAuth client for that extension ID.
3. In the repository, run `node tools/configure-gmail.cjs YOUR_CLIENT_ID.apps.googleusercontent.com`. This updates the local manifest. Reload the extension from the same path.
4. Select **Connect or sync Gmail** and authorize read-only access. First sync covers the preceding 30 days. Later syncs use a saved per-account checkpoint with an overlap for retries. Choose **Pause automatic sync** to pause scheduling. Access can be revoked in the Google account.

The connector sends requests directly to Gmail. Chrome manages the access token. The ledger stores extracted fields, message and thread identifiers, and relevant subject lines. Public distribution of a Gmail-connected extension requires a separate assessment of Google's restricted-scope and verification requirements. [Gmail authorization scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)

### LinkedIn import

Request the **Job Applications** category in LinkedIn's data download, unzip the archive and choose its CSV in **Connect or import**. The importer expects company name, job title, application date and posting URL. An incompatible file reports an error. [LinkedIn data downloads](https://www.linkedin.com/help/linkedin/answer/a1339364/down-your-account-data)

### Mobile share target

Serve **only the extension/mobile directory** on an HTTPS static origin you control and install it from a browser that supports installed web share targets. Localhost works for desktop development. No hosted deployment is configured. On a compatible device, share text or an image into **Ledger Capture**, check the preview and save. The page also accepts pasted text and image selection.

**Export saved updates** downloads a batch. Transfer that file to the desktop and import it once. The phone retains its local outbox, and later batch exports may include already imported records. The desktop deduplicates them. Message text and confirmed fields are included; screenshots stay in the preview. Clearing site data removes the phone's outbox. Removing the desktop extension can erase the local ledger.

## Verification

Run `node --test` with Node 22 or newer. The optional browser checks run the real extension and mobile service worker against controlled pages. Install `playwright-chromium` in a development environment, or set `LEDGER_PLAYWRIGHT` to an external installation, then run:

```sh
node tools/browser-check.cjs
node tools/mobile-check.cjs
```

The checks cover successful and abandoned paths, failed validation, reload and import replay, same-company ambiguity, retry after Gmail API failure, listing context carried into a generic Google Form, dated responses, mobile share preview and batch export. The read-only live Lever markup check confirmed the heading and success text. End-to-end verification used controlled submissions and Gmail fixtures. Accuracy on real employer forms, live OAuth and OS-level phone share-sheet installation still need field validation. Capture rate requires a known set of actual applications as the denominator.

[Original delivery plan](PLAN.md) · [Idea sources and license decisions](SOURCES.md)
