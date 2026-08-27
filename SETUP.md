# Setup

This agent turns a Microsoft Teams call transcript into notes / Minutes of
Meeting (MoM) / action items, posts them to a Teams channel with @mentions,
and reminds owners of open action items the day before the series' next call.

## 1. Register an Azure AD app (for Microsoft Graph)

1. In the [Azure Portal](https://portal.azure.com) go to **Azure Active
   Directory → App registrations → New registration**. Any name is fine, no
   redirect URI needed.
2. Under **Certificates & secrets**, create a new client secret. Copy its
   value immediately (you can't view it again).
3. Under **API permissions → Add a permission → Microsoft Graph →
   Application permissions**, add:
   - `OnlineMeetings.Read.All`
   - `OnlineMeetingTranscript.Read.All`
   - `ChannelMessage.Send`
   - `User.Read.All`
4. Click **Grant admin consent** (requires a tenant admin).
5. Note down, from the app's **Overview** page: **Application (client) ID**
   and **Directory (tenant) ID**.

## 2. Get an Anthropic API key

Create/copy a key at https://console.anthropic.com.

## 3. Add GitHub repository secrets

In this repo, go to **Settings → Secrets and variables → Actions** and add:

| Secret               | Value                                  |
|-----------------------|-----------------------------------------|
| `AZURE_TENANT_ID`     | Directory (tenant) ID from step 1       |
| `AZURE_CLIENT_ID`     | Application (client) ID from step 1     |
| `AZURE_CLIENT_SECRET` | Client secret value from step 1         |
| `ANTHROPIC_API_KEY`   | API key from step 2                     |

## 4. Configure your meeting series

Edit `config/meetings.json`. One entry per recurring call:

```json
{
  "id": "weekly-sync",
  "name": "Weekly Team Sync",
  "organizerUserId": "<AAD object id of the person who owns/organizes the Teams meeting>",
  "teamId": "<Teams team id>",
  "channelId": "<Teams channel id>",
  "nextCallDate": "2026-09-03"
}
```

- Find `organizerUserId` via `GET https://graph.microsoft.com/v1.0/users/{email}` (the `id` field).
- Find `teamId`/`channelId` in the channel's "Get link to channel" URL, or via
  `GET /teams` and `GET /teams/{team-id}/channels`.
- Keep `nextCallDate` up to date (the workflow updates it automatically if you
  pass `next_call_date` when triggering "Process Call Notes" — see below).

## 5. Configure attendees (for @mentions and reminders)

Edit `config/attendees.json`, one entry per person whose name might appear as
a transcript speaker or action-item owner:

```json
{
  "Jane Doe": {
    "id": "<AAD object id>",
    "email": "jane.doe@example.com",
    "displayName": "Jane Doe",
    "aliases": ["Jane"]
  }
}
```

## 6. Run it after a call

Go to **Actions → Process Call Notes → Run workflow** and fill in:

- `meeting_series_id`: e.g. `weekly-sync`
- `join_url` (or `online_meeting_id` if you already have it)
- `next_call_date`: the date of the next occurrence, so the reminder job
  knows when to fire

This fetches the Teams transcript, generates notes/MoM/action items with
Claude, posts them to the configured Teams channel with owners @mentioned,
and commits the action items + notes into `data/`.

> Teams typically needs a few minutes after a call ends to finish generating
> the transcript — if the workflow fails with "no transcripts found yet",
> wait a bit and re-run it.

## 7. Reminders

`Send Action Item Reminders` runs daily via cron (`.github/workflows/send-reminders.yml`).
For each meeting series whose `nextCallDate` is tomorrow, it posts a Teams
message @mentioning everyone with open, not-yet-reminded action items, then
marks them as reminded. You can also trigger it manually from the Actions tab.

## Notes on design

- State (action items, next call dates, per-meeting notes) is stored as JSON
  in this repo and committed by the workflows — no external database.
- `config/meetings.json` and `config/attendees.json` contain internal Teams
  IDs and employee names/emails; treat this repo's visibility accordingly.
- Reminders and MoM posts both go to the same Teams channel (not 1:1 chats),
  keeping everything in one place and the Graph permission set minimal.
