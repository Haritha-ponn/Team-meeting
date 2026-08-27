#!/usr/bin/env node
import { loadMeetings, loadActionItems, saveActionItems } from "../src/store.js";
import { buildMentionsAndHtml, postChannelMessage } from "../src/graph/teams.js";
import { loadAttendees } from "../src/attendees.js";

function isTomorrow(dateStr, today) {
  const target = new Date(dateStr);
  const tomorrow = new Date(today);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return (
    target.getUTCFullYear() === tomorrow.getUTCFullYear() &&
    target.getUTCMonth() === tomorrow.getUTCMonth() &&
    target.getUTCDate() === tomorrow.getUTCDate()
  );
}

async function main() {
  const today = new Date();
  const meetings = loadMeetings();
  const actionItems = loadActionItems();
  const attendees = loadAttendees();

  let updated = false;

  for (const meeting of meetings) {
    if (!meeting.nextCallDate || !isTomorrow(meeting.nextCallDate, today)) continue;

    const pending = actionItems.filter(
      (item) => item.meetingSeriesId === meeting.id && item.status === "open" && !item.reminderSent
    );
    if (!pending.length) continue;

    const summaryHtml = `<p>Reminder: "${meeting.name}" is tomorrow (${meeting.nextCallDate}). Please close out these open action items before the call:</p>`;
    const actionItemsForHtml = pending.map((item) => ({
      owner: item.owner,
      task: item.task,
      dueDate: item.dueDate,
    }));
    const { html, mentions } = buildMentionsAndHtml({ summaryHtml, actionItems: actionItemsForHtml, attendees });

    await postChannelMessage({ teamId: meeting.teamId, channelId: meeting.channelId, html, mentions });

    for (const item of pending) item.reminderSent = true;
    updated = true;
    console.log(`Sent reminder for "${meeting.name}" covering ${pending.length} open action item(s).`);
  }

  if (updated) {
    saveActionItems(actionItems);
  } else {
    console.log("No reminders due today.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
