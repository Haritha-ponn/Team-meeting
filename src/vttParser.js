/**
 * Converts Teams' WebVTT transcript export into plain "Speaker: text" lines.
 * Teams tags each cue with a <v Speaker Name>...</v> voice tag; this strips
 * cue indexes/timestamps and keeps the speaker attribution.
 */
export function vttToTranscriptText(vtt) {
  const lines = vtt.split(/\r?\n/);
  const cues = [];
  let current = null;

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed === "" || trimmed === "WEBVTT") {
      if (current) {
        cues.push(current);
        current = null;
      }
      continue;
    }
    if (/^\d+$/.test(trimmed)) continue; // cue index
    if (trimmed.includes("-->")) {
      current = { text: "" };
      continue;
    }
    if (current) {
      current.text += (current.text ? " " : "") + trimmed;
    }
  }
  if (current) cues.push(current);

  return cues
    .map((c) => {
      const match = c.text.match(/^<v ([^>]+)>(.*)<\/v>$/);
      return match ? `${match[1]}: ${match[2]}` : c.text;
    })
    .filter(Boolean)
    .join("\n");
}
