import { graphFetch } from "./client.js";

/**
 * Builds HTML for a Teams channel message plus the accompanying `mentions`
 * array, turning each action item's owner into an @mention when a matching
 * entry exists in config/attendees.json.
 */
export function buildMentionsAndHtml({ summaryHtml, actionItems, attendees }) {
  const mentions = [];
  let mentionCounter = 0;

  const ownerMentionHtml = (owner) => {
    const person = attendees[owner];
    if (!person) return owner;
    const id = mentionCounter++;
    mentions.push({
      id,
      mentionText: person.displayName || owner,
      mentioned: {
        user: {
          id: person.id,
          displayName: person.displayName || owner,
          userIdentityType: "aadUser",
        },
      },
    });
    return `<at id="${id}">${person.displayName || owner}</at>`;
  };

  const actionListHtml = (actionItems || [])
    .map(
      (item) =>
        `<li>${ownerMentionHtml(item.owner)} — ${item.task}${
          item.dueDate ? ` (due ${item.dueDate})` : ""
        }</li>`
    )
    .join("");

  const html = `${summaryHtml}<h3>Action Items</h3><ul>${actionListHtml || "<li>None</li>"}</ul>`;
  return { html, mentions };
}

export async function postChannelMessage({ teamId, channelId, html, mentions }) {
  return graphFetch(`/teams/${teamId}/channels/${channelId}/messages`, {
    method: "POST",
    body: {
      body: { contentType: "html", content: html },
      mentions,
    },
  });
}
