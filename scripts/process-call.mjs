#!/usr/bin/env node
import fs from "node:fs";
import { resolveOnlineMeetingId, getLatestTranscript } from "../src/graph/transcript.js";
import { vttToTranscriptText } from "../src/vttParser.js";
import { generateMeetingNotes } from "../src/claudeAgent.js";
import { loadAttendees, resolveAttendee } from "../src/attendees.js";
import { buildMentionsAndHtml, postChannelMessage } from "../src/graph/teams.js";
import { loadMeetings, saveMeetings, loadActionItems, saveActionItems } from "../src/store.js";

async function main() {
  const meetingSeriesId = process.env.MEETING_SERIES_ID;
  const joinUrl = process.env.MEETING_JOIN_URL || undefined;
  const onlineMeetingId = process.env.ONLINE_MEETING_ID || undefined;
  const nextCallDateInput = process.env.NEXT_CALL_DATE || undefined;

  if (!meetingSeriesId) throw new Error("MEETING_SERIES_ID is required.");

  const meetings = loadMeetings();
  const meeting = meetings.find((m) => m.id === meetingSeriesId);
  if (!meeting) {
    throw new Error(`Unknown meeting series "${meetingSeriesId}". Add it to config/meetings.json first.`);
  }

  const resolvedMeetingId = await resolveOnlineMeetingId({
    organizerUserId: meeting.organizerUserId,
    joinUrl,
    onlineMeetingId,
  });

  const { vtt, createdDateTime } = await getLatestTranscript({
    organizerUserId: meeting.organizerUserId,
    onlineMeetingId: resolvedMeetingId,
  });
  const transcriptText = vttToTranscriptText(vtt);
  const meetingDate = createdDateTime?.slice(0, 10) ?? new Date().toISOString().slice(0, 10);

  const notes = await generateMeetingNotes({
    transcriptText,
    meetingTitle: meeting.name,
    meetingDate,
  });

  const attendees = loadAttendees();

  const summaryHtml = `
    <h2>${notes.title || meeting.name} — ${meetingDate}</h2>
    <p>${notes.summary || ""}</p>
    <h3>Key Discussion Points</h3>
    <ul>${(notes.keyDiscussionPoints || []).map((p) => `<li>${p}</li>`).join("") || "<li>None</li>"}</ul>
    <h3>Decisions</h3>
    <ul>${(notes.decisions || []).map((d) => `<li>${d}</li>`).join("") || "<li>None</li>"}</ul>
  `;

  const { html, mentions } = buildMentionsAndHtml({
    summaryHtml,
    actionItems: notes.actionItems || [],
    attendees,
  });

  await postChannelMessage({ teamId: meeting.teamId, channelId: meeting.channelId, html, mentions });

  const actionItems = loadActionItems();
  const newItems = (notes.actionItems || []).map((item, idx) => {
    const owner = resolveAttendee(item.owner, attendees);
    return {
      id: `${meetingSeriesId}-${meetingDate}-${idx}`,
      meetingSeriesId,
      meetingDate,
      owner: item.owner,
      ownerId: owner?.id ?? null,
      task: item.task,
      dueDate: item.dueDate ?? null,
      status: "open",
      reminderSent: false,
    };
  });
  saveActionItems([...actionItems, ...newItems]);

  fs.mkdirSync("data/meeting-notes", { recursive: true });
  fs.writeFileSync(
    `data/meeting-notes/${meetingSeriesId}-${meetingDate}.json`,
    JSON.stringify(notes, null, 2) + "\n"
  );

  if (nextCallDateInput) {
    meeting.nextCallDate = nextCallDateInput;
    saveMeetings(meetings);
  }

  console.log(`Processed call for "${meeting.name}". Posted ${newItems.length} action item(s) to Teams.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
