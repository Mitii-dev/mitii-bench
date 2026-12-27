import dayjs from "dayjs";
import ms from "ms";
import { v4 as uuidv4, validate as validateUuid } from "uuid";

export function createEntry(title, duration, date) {
  return {
    id: uuidv4(),
    title,
    durationMs: ms(duration),
    date: dayjs(date).format("YYYY-MM-DD"),
  };
}

export function isEntryId(value) {
  return validateUuid(value);
}

export function formatEntry(entry) {
  return `${entry.date}  ${entry.title} (${ms(entry.durationMs, { long: true })})`;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\", "/"))) {
  console.log(formatEntry(createEntry("Ship release notes", "2h", "2026-03-04")));
}
