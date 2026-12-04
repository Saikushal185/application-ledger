# Application Ledger delivery plan

Keep one opportunity with company, position, applied date and dated responses across channels. Measure the fraction of completed applications captured without typing, duplicates and incorrect matches separately for each channel.

## First milestone

1. Initialize a local repository and commit this plan before implementation.
2. Record pinned idea sources, licenses, reuse decisions and known upstream limitations.
3. Build an unpacked desktop Chromium extension for Google Forms. Identify hiring or referral context from the title, recognize a completed form, and persist one record per submission attempt. A failed or abandoned attempt should produce zero records. Keep uncertain employer and role editable. Collect no field answers.
4. Add a local review screen, dated response editing, setup instructions and regression checks. Record the verification boundary before release.

## Subsequent milestones

| Channel | Delivery criterion |
| --- | --- |
| Company portals | Start with the most frequently used ATS. Carry the job ID from the listing to the success page. Test successful, abandoned and failed submissions against that portal. |
| Job boards | Verify native submitted status. Follow redirects to the destination portal. Treat the original listing as discovery metadata. |
| Gmail | Read-only authorized intake of sent applications, receipts and replies. Match using requisition or thread plus role. Two open roles at one company must survive ambiguous replies intact. |
| Private messages and mobile | Share a message or screenshot voluntarily. Preview inferred fields and preserve uncertain dates. A referral request keeps its own date. |
| Cross-channel reconciliation | Attach a receipt to an existing browser event using strong identifiers. Retain ambiguous events for review. Test a referral followed by an application and two similar roles at one company. |

Each independently verifiable stage receives a Git commit. Evaluate the first milestone against representative employer forms before expanding detection.
