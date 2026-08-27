# Team-meeting

An agent that:

1. Pulls the transcript of a Microsoft Teams call (via Microsoft Graph).
2. Uses Claude to generate notes, Minutes of Meeting (MoM), and action items
   with assigned owners.
3. Posts them to a Teams channel, @mentioning each action item's owner.
4. The day before the series' next call, automatically reminds everyone with
   open action items in that same Teams channel.

Runs entirely on GitHub Actions — no server to host. See [SETUP.md](SETUP.md)
for one-time configuration (Azure AD app, secrets, meeting/attendee config),
and workflow usage.

## Layout

- `src/graph/` — Microsoft Graph auth, transcript fetch, channel messaging.
- `src/claudeAgent.js` — Claude prompt/call that produces structured notes.
- `src/vttParser.js` — parses Teams' WebVTT transcript export.
- `src/store.js` / `src/attendees.js` — JSON-file state and name resolution.
- `scripts/process-call.mjs` — run after a call finishes.
- `scripts/send-reminders.mjs` — run daily via cron.
- `config/meetings.json` — your recurring meeting series.
- `config/attendees.json` — name → Teams user directory for @mentions.
- `data/` — generated notes, action items, and reminder state (committed by
  the workflows).
