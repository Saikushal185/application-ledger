# Application Ledger

A local desktop Chromium extension for automatically recording supported Google Forms applications and referral requests. The repository includes a [multi-channel implementation plan](PLAN.md) and a [source and license audit](SOURCES.md).

## Try the first milestone

1. Open the desktop browser's extensions manager and enable Developer mode.
2. Choose **Load unpacked** and select the repository's **extension** directory.
3. Complete a hiring or referral Google Form in that browser. The extension recognizes a limited set of English title phrases, including “Job application”, “Hiring” and “Referral”. It watches for the response page and confirmation panel.
4. Click the extension icon to open the ledger. Each entry shows its original title, stage and local submission time. You can edit company and position or append a dated response. Reopen or refresh the ledger to see newly recorded forms.

An explicit title such as “Hiring: Data Engineer at Acme” supplies the company and role automatically. Other recognized titles are retained for review. Generic forms and custom employer portal URLs are currently outside detection. An unrelated form using a hiring keyword could be misclassified. A browser session that begins on the confirmation page alone has insufficient evidence.

Data lives in this browser profile's extension storage. Removing the extension can remove its records. The extension reads the form title and checks page structure. It does not collect answers, access Gmail or send records to a server.

## Verification

Run `node --test` from the repository root with Node 22 or later. The tests exercise the packaged capture scripts with simulated browser state. For a live check, use a disposable Google Form you control, submit once, refresh the confirmation and check for one entry. Repeat with a referral and an abandoned form. Live Google markup and employer-specific behavior still need validation.

## Roadmap

Company portals, board-native applications, Gmail, message sharing and cross-channel merging are planned in [PLAN.md](PLAN.md). The extension currently runs independently of those integrations.
