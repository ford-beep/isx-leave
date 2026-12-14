import { addDays, parseISO, type ISODate } from "@/lib/date";

export type WorkMode = "office" | "wfh";

/**
 * Automatic weekly Office/WFH schedule.
 *
 * Rule:
 * - 2 Office days per Monday-Friday week
 * - Normally Monday + Tuesday
 * - Active holidays are skipped
 * - Missing Office days shift forward to the next available weekday
 */
export function getAutomaticOfficeDates(
  date: ISODate,
  holidayDates: Set<string>,
): Set<string> {
  const dt = parseISO(date);
  const dow = dt.getUTCDay();

  // Move to Monday of this week.
  const daysFromMonday =
    dow === 0 ? 6 : dow - 1;

  const monday = addDays(date, -daysFromMonday);

  const officeDates = new Set<string>();

  for (let offset = 0; offset < 5; offset++) {
    const candidate = addDays(monday, offset);

    if (holidayDates.has(candidate)) {
      continue;
    }

    officeDates.add(candidate);

    if (officeDates.size === 2) {
      break;
    }
  }

  return officeDates;
}

export function getAutomaticWorkMode(
  date: ISODate,
  holidayDates: Set<string>,
): WorkMode {
  const day = parseISO(date).getUTCDay();

  // Weekend is not a work-mode day.
  if (day === 0 || day === 6) {
    return "wfh";
  }

  const officeDates =
    getAutomaticOfficeDates(date, holidayDates);

  return officeDates.has(date)
    ? "office"
    : "wfh";
}