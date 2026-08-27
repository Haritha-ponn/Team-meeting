import fs from "node:fs";
import path from "node:path";

export const MEETINGS_PATH = "config/meetings.json";
export const ATTENDEES_PATH = "config/attendees.json";
export const ACTION_ITEMS_PATH = "data/action-items.json";

function readJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n");
}

export function loadMeetings() {
  return readJson(MEETINGS_PATH, []);
}

export function saveMeetings(meetings) {
  writeJson(MEETINGS_PATH, meetings);
}

export function loadActionItems() {
  return readJson(ACTION_ITEMS_PATH, []);
}

export function saveActionItems(items) {
  writeJson(ACTION_ITEMS_PATH, items);
}
