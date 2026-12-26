# Project email notifications

Project notifications use a verified, explicitly owner-selected private Gmail
connection. The actual sender address, connection ID, recipient identities,
message IDs, and provider credentials belong only in the private coordinator
and D1; never commit those values to this repository.

`console/scripts/project_mail.py` renders static branded HTML with the public
Pidailey logo, mobile-safe tables, inline styling, yellow action button and
text equivalent. It does not send. Use only the matching verified recipient
and whitelisted event fields. The template supports:
- access onboarding (an exact recipient's verified Drive workspace/key setup);
- verified replacement of that profile's private access key;
- significant production stage milestones and currently blocked steps;
- current owner-review pending notices (informational for read-only profiles);
- a digest template, which stays disabled unless the owner expressly authorizes it.

Never email the raw access key, passwords, OAuth credentials, private file
links, other account identities or inventories, or analytics. The console
link is public but authentication is account-specific. Every email is
addressed separately, without copying other connected accounts.

`project_mail_events.py` selects current active-generation events only after
the owner's recorded authorization time. It verifies current active private
roster and matching Drive registration, prioritizes security, deduplicates
previous welcomes including reconnects, and caps production attempts to
three per recipient each sync. Stale, deleted, superseded or reset run events
are not mailed. Approval notices do not grant any agent or recipient
authority to approve or publish. No actual user run is created by email.

`project_mail_delivery.py` checks the exact sender profile, recipient,
owner-authorized event kind and D1 delivery journal before calling
GMAIL_SEND_EMAIL (HTML mode, no appended signature). Migration 0010 adds
the idempotent private journal. It retains only event reference, profile,
recipient, template version, status, timestamps and provider message ID, not
body or credentials. An ambiguous send is retained as uncertain: never
automatically resend it. Check the selected sender's Sent mailbox using only
the exact reference if manual investigation is required. Do not switch sender
or broaden the audience. The user may disable notifications at any time.

Run the template, delivery and event tests with Python. Synthetic fixtures are
not real notifications. The recipient's original connection and profile
ownership must be verified by the coordinator immediately before actual sends.


The owner-only Reliability & providers panel shows the last 30 UTC dates of
journal counts and accepted messages by template, plus all unresolved pending,
sending or uncertain events regardless of age. These are Gmail acceptance
records, not delivery or read receipts. Missing/unavailable journal data never
appears as zero. The panel has no recipient addresses, provider message IDs,
raw event references, keys, content or retry/send control. No extra provider
requests are made by viewing the journal.
