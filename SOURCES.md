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
