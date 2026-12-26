# Project email notifications

Project notifications use a verified, explicitly owner-selected private Gmail
connection. The actual sender address, connection ID, recipient identities,
message IDs, and provider credentials belong only in the private coordinator
and D1; never commit those values to this repository.

`console/scripts/project_mail.py` renders static branded HTML with the public
Pidailey logo (Console icon for sign-in security), mobile-safe boxed tables, inline styling, yellow action button and
text equivalent. It does not send. Use only the matching verified recipient
and whitelisted event fields. The template supports:
- access onboarding (an exact recipient's verified Drive workspace and private `auth.subhajitkey` setup);
- verified replacement of that profile's private `auth.subhajitkey` access key;
- successful explicit Drive-key sign-in (verified account, UTC sign-in time, authentication status, and security guidance);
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

The `drive_login` event uses the existing journal and a separate explicit
owner authorization timestamp and exact authorized sender. The guarded
Drive session transaction enqueues it only after verified session issuance;
a current-client retry of the same attempt is deduplicated. No owner-key,
failed sign-in, automatic session restore, refresh or unrelated event is
mailed. The coordinator requires the fresh active private account and exact
matching registered recipient. It attempts at most three pending login
notices per recipient per ordinary half-hour sync, cancels only pending
preauthorization or over-48-hour login events in a bounded sweep, and never
automatically resends uncertain or interrupted sends. This is scheduled
notification delivery, not a real-time guarantee.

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
sending or uncertain events regardless of age. **Login security notices**
separately show queued (pending), in-flight and uncertain Drive sign-in
notices, including older unresolved entries, and the count and last time
Gmail accepted a login notice during the displayed period. These are
journal aggregates, not individual sign-in or inbox records. Pending means
not yet accepted. Gmail acceptance is not delivery or a read receipt. Missing/unavailable journal data and older backends without login-specific
fields never appear as zero or a false last-login time. The panel has no recipient addresses, provider message IDs,
raw event references, keys, content or retry/send control. No extra provider
requests are made by viewing the journal.
