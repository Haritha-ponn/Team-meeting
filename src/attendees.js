import fs from "node:fs";

export function loadAttendees(path = "config/attendees.json") {
  if (!fs.existsSync(path)) return {};
  return JSON.parse(fs.readFileSync(path, "utf8"));
}

export function resolveAttendee(name, attendees) {
  const key = Object.keys(attendees).find(
    (k) =>
      k.toLowerCase() === name.toLowerCase() ||
      attendees[k].aliases?.some((alias) => alias.toLowerCase() === name.toLowerCase())
  );
  return key ? attendees[key] : null;
}
