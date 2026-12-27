import dayjs from "dayjs";
import leftPad from "left-pad";
import ms from "ms";

export function formatEntry(number, entry) {
  const label = leftPad(number, 3, "0");
  const date = dayjs(entry.date).format("YYYY-MM-DD");
  return `#${label}  ${date}  ${entry.title} (${ms(entry.durationMs, { long: true })})`;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\", "/"))) {
  console.log(
    formatEntry(7, { date: "2026-03-04", title: "Ship release notes", durationMs: ms("2h") }),
  );
}
