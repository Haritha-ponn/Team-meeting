import { graphFetch } from "./client.js";

export async function resolveOnlineMeetingId({ organizerUserId, joinUrl, onlineMeetingId }) {
  if (onlineMeetingId) return onlineMeetingId;
  if (!joinUrl) throw new Error("Provide either onlineMeetingId or joinUrl.");

  const filter = encodeURIComponent(`JoinWebUrl eq '${joinUrl}'`);
  const result = await graphFetch(`/users/${organizerUserId}/onlineMeetings?$filter=${filter}`);
  const meeting = result?.value?.[0];
  if (!meeting) {
    throw new Error(`No online meeting found for the given joinUrl on organizer ${organizerUserId}.`);
  }
  return meeting.id;
}

export async function getLatestTranscript({ organizerUserId, onlineMeetingId }) {
  const list = await graphFetch(`/users/${organizerUserId}/onlineMeetings/${onlineMeetingId}/transcripts`);
  const transcripts = list?.value ?? [];
  if (!transcripts.length) {
    throw new Error(
      "No transcripts found for this meeting yet. Teams usually generates the transcript a few minutes after the call ends - try again shortly."
    );
  }

  const latest = transcripts.sort(
    (a, b) => new Date(b.createdDateTime) - new Date(a.createdDateTime)
  )[0];

  const res = await graphFetch(
    `/users/${organizerUserId}/onlineMeetings/${onlineMeetingId}/transcripts/${latest.id}/content?$format=text/vtt`,
    { raw: true }
  );
  const vtt = await res.text();

  return { id: latest.id, createdDateTime: latest.createdDateTime, vtt };
}
