import Anthropic from "@anthropic-ai/sdk";

const SYSTEM_PROMPT = `You are a meeting-notes assistant. Given a raw call transcript, produce Minutes of Meeting.
Return ONLY valid JSON matching this schema, with no prose outside the JSON:
{
  "title": string,
  "summary": string,
  "keyDiscussionPoints": string[],
  "decisions": string[],
  "actionItems": [
    { "owner": string, "task": string, "dueDate": string | null }
  ]
}
Rules:
- "summary" is a 3-6 sentence overview of the call.
- "owner" must be the person's name exactly as it appears in the transcript's speaker labels.
- If an action item has no clear single owner, set "owner" to "Unassigned".
- "dueDate" is an ISO 8601 date (YYYY-MM-DD) only if a due date was actually mentioned, otherwise null.`;

export async function generateMeetingNotes({ transcriptText, meetingTitle, meetingDate }) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("Missing ANTHROPIC_API_KEY environment variable.");

  const client = new Anthropic({ apiKey });
  const message = await client.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Meeting: ${meetingTitle}\nDate: ${meetingDate}\n\nTranscript:\n${transcriptText}`,
      },
    ],
  });

  const text = message.content.find((block) => block.type === "text")?.text ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Claude did not return parseable JSON for the meeting notes.");
  }
  return JSON.parse(jsonMatch[0]);
}
