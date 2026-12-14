import Link from "next/link";
import { getAutomaticWorkMode } from "@/lib/workSchedule";
import { WorkModeToggle } from "./WorkModeToggle";
import {
  companyToday,
  monthGrid,
  monthLabel,
  parseISO,
  WEEKDAY_SHORT,
} from "@/lib/date";
import type { Holiday, LeaveRequest, WorkScheduleDay } from "@/lib/types";
import type {
  CalendarActivity,
  CalendarBirthday,
  CompanyCalendarLeave,
} from "@/lib/queries";
import { IconChevronLeft, IconChevronRight } from "./icons";
import { ExpandableCalendarEntries } from "./ExpandableCalendarEntries";
import { CalendarActivityCell } from "./CalendarActivityCell";

export interface CalendarProps {
  year: number;
  /** 1-12 */
  month: number;
  officeWeekdays: number[];
  workSchedule: WorkScheduleDay[];
  holidays: Holiday[];
  maxYear?: number;

  /**
   * Normal leave requests.
   *
   * Used by Admin Calendar and other existing calendar views.
   */
  requests: LeaveRequest[];

  /**
   * Privacy-safe company-wide approved leave.
   *
   * Used by the employee Dashboard so everyone can see who is
   * on approved leave without exposing the full leave request.
   */
  companyLeaves?: CompanyCalendarLeave[];

  activities?: CalendarActivity[];
  canManageActivities?: boolean;

  birthdays: CalendarBirthday[];

  /** Admin shows employee names. Employee mode is the personal/company dashboard. */
  mode: "employee" | "admin";

  /** Route the month arrows point at. */
  basePath: string;

  /** Extra query params preserved when changing month. */
  extraQuery?: Record<string, string>;
}

function qs(
  base: string,
  y: number,
  m: number,
  extra?: Record<string, string>,
) {
  const p = new URLSearchParams({
    y: String(y),
    m: String(m),
    ...(extra ?? {}),
  });

  return `${base}?${p.toString()}`;
}

export function MonthCalendar({
  year,
  month,
  officeWeekdays,
  workSchedule,
  holidays,
  requests,
  companyLeaves = [],
  activities = [],
  canManageActivities = false,
  birthdays,
  mode,
  basePath,
  extraQuery,
  maxYear,
}: CalendarProps) {
  const today = companyToday();

  const officeSet = new Set(officeWeekdays);

  const workModeByDate = new Map(
    workSchedule.map((d) => [d.date, d.mode]),
  );

  const holidayByDate = new Map(
  holidays
    .filter((h) => h.active)
    .map((h) => [h.date, h]),
  );

  const holidayDates = new Set(
  holidays
    .filter((h) => h.active)
    .map((h) => h.date),
);

  function shouldShowLeave(date: string) {
  const dt = parseISO(date);
  const day = dt.getUTCDay();

  const isWeekend =
    day === 0 || day === 6;

  const isHoliday =
    holidayByDate.has(date);

  return !isWeekend && !isHoliday;
}

  const birthdaysByMonthDay =
    new Map<string, CalendarBirthday[]>();

  for (const person of birthdays) {
    const list =
      birthdaysByMonthDay.get(
        person.monthDay,
      ) ?? [];

    list.push(person);

    birthdaysByMonthDay.set(
      person.monthDay,
      list,
    );
  }

  const activitiesByDate =
    new Map<string, CalendarActivity[]>();

  for (const activity of activities) {
    const list =
      activitiesByDate.get(activity.date) ?? [];

    list.push(activity);

    activitiesByDate.set(
      activity.date,
      list,
    );
  }

  /*
   * Calendar entries.
   *
   * Admin Calendar:
   *   uses normal LeaveRequest data.
   *
   * Employee Dashboard:
   *   uses companyLeaves so employees can see approved leave
   *   across the company without receiving private request data.
   */
  const entriesByDate = new Map<
    string,
    Array<{ label: string; status: string; title: string }>
  >();

  // ----------------------------------------------------------
  // Existing request data
  // ----------------------------------------------------------

 for (const r of requests) {
  for (let d = r.startDate; d <= r.endDate; ) {
    if (shouldShowLeave(d)) {
      const list = entriesByDate.get(d) ?? [];

      list.push({
        label:
          mode === "admin"
            ? (r.employeeName ?? "Employee")
            : "My leave",

        status: r.status,

        title:
          mode === "admin"
            ? `${r.employeeName ?? "Employee"} — ${r.leaveTypeLabel} — ${r.status}`
            : `${r.leaveTypeLabel} — ${r.status}`,
      });

      entriesByDate.set(d, list);
    }

    const nd = parseISO(d);
    nd.setUTCDate(nd.getUTCDate() + 1);
    d = nd.toISOString().slice(0, 10);
  }
}

  // ----------------------------------------------------------
  // Company-wide approved leave
  // ----------------------------------------------------------

for (const r of companyLeaves) {
  for (let d = r.startDate; d <= r.endDate; ) {
    if (shouldShowLeave(d)) {
      const list = entriesByDate.get(d) ?? [];

      list.push({
        label: r.isMyLeave
          ? "My leave"
          : r.employeeName,

        status: "approved",

        title: r.isMyLeave
          ? "My leave"
          : `${r.employeeName} — On leave`,
      });

      entriesByDate.set(d, list);
    }

    const nd = parseISO(d);
    nd.setUTCDate(nd.getUTCDate() + 1);
    d = nd.toISOString().slice(0, 10);
  }
}

  const prev =
  month === 1
    ? { y: year - 1, m: 12 }
    : { y: year, m: month - 1 };

const next =
  month === 12
    ? { y: year + 1, m: 1 }
    : { y: year, m: month + 1 };

const canGoNext =
  maxYear === undefined ||
  next.y <= maxYear;

const cells = monthGrid(year, month - 1);

  return (
    <div>
      <div className="cal-head">
        <div className="cal-title">
          {monthLabel(year, month - 1)}
        </div>

        <div
          className="row"
          style={{ marginLeft: "auto", gap: 6 }}
        >
          <Link
            className="btn btn-sm"
            href={qs(basePath, prev.y, prev.m, extraQuery)}
            aria-label="Previous month"
          >
            <IconChevronLeft size={15} />
          </Link>

          <Link
            className="btn btn-sm"
            href={qs(
              basePath,
              Number(today.slice(0, 4)),
              Number(today.slice(5, 7)),
              extraQuery,
            )}
          >
            Today
          </Link>

{canGoNext ? (
  <Link
    className="btn btn-sm"
    href={qs(
      basePath,
      next.y,
      next.m,
      extraQuery,
    )}
    aria-label="Next month"
  >
    <IconChevronRight size={15} />
  </Link>
) : (
  <button
    type="button"
    className="btn btn-sm"
    disabled
    aria-label="Next year is not open yet"
    title="Next year is not open yet"
  >
    <IconChevronRight size={15} />
  </button>
)}
        </div>
      </div>

      <div className="cal">
        <div className="cal-dow">
          {WEEKDAY_SHORT.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="cal-grid">
          {cells.map((date) => {
            const dt = parseISO(date);
            const inMonth = dt.getUTCMonth() === month - 1;

            const isWorkingDay = officeSet.has(dt.getUTCDay());

const explicitWorkMode =
  workModeByDate.get(date);

// Automatic schedule:
// 2 Office days per week.
// Holidays shift the Office day forward.
// Explicit Admin override always wins.
const automaticWorkMode =
  getAutomaticWorkMode(
    date,
    holidayDates,
  );

const workMode =
  explicitWorkMode ?? automaticWorkMode;

            const isOffice =
              isWorkingDay && workMode === "office";

            const isWFH =
              isWorkingDay && workMode === "wfh";

            const hol = holidayByDate.get(date);

            const entries =
              entriesByDate.get(date) ?? [];

            const dayActivities =
              activitiesByDate.get(date) ?? [];

            const dayBirthdays =
              birthdaysByMonthDay.get(
                date.slice(5, 10),
              ) ?? [];

            const cls = [
              "cal-cell",
              inMonth ? "" : "out",
              hol
                ? "holiday"
                : isOffice
                  ? "office"
                  : isWFH
                    ? "wfh"
                    : "",
              date === today ? "today" : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <div
                key={date}
                className={cls}
              >
                <div className="cal-num">
                  {dt.getUTCDate()}
                </div>

                <CalendarActivityCell
                  date={date}
                  activities={dayActivities}
                  canManage={canManageActivities}
                  inMonth={inMonth}
                />

                {!hol &&
                  isWorkingDay &&
                  (mode === "admin" ? (
                    <WorkModeToggle
                      date={date}
                      mode={
                        isOffice
                          ? "office"
                          : "wfh"
                      }
                    />
                  ) : (
                    <>
                      {isOffice && (
                        <span
                          className="cal-office-dot"
                          title="Office"
                        />
                      )}

                      {isWFH && (
                        <div
                          className="cal-tag wfh"
                          title="Work from home"
                        >
                          WFH
                        </div>
                      )}
                    </>
                  ))}

   <ExpandableCalendarEntries
  date={date}
  entries={entries}
  initialLimit={3}
/>

                {inMonth &&
  dayBirthdays
    .slice(0, 2)
    .map((person) => (
                    <div
                      key={`birthday-${person.id}`}
                      className="cal-tag birthday"
                      title={`${person.name}'s birthday`}
                    >
                      🎂 {person.name}
                    </div>
                  ))}

                {inMonth && dayBirthdays.length > 2 && (
                  <div
                    className="cal-tag more"
                    title={dayBirthdays
                      .slice(2)
                      .map(
                        (person) =>
                          person.name,
                      )
                      .join(", ")}
                  >
                    +
                    {dayBirthdays.length - 2}{" "}
                    birthday
                    {dayBirthdays.length - 2 ===
                    1
                      ? ""
                      : "s"}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <CalendarLegend />
    </div>
  );
}

export function CalendarLegend() {
  const items: Array<[string, string]> = [
    ["var(--cal-office)", "Office"],
    ["var(--c-surface)", "WFH"],
    [
      "var(--cal-approved)",
      "Approved leave",
    ],
    [
      "var(--cal-pending)",
      "Pending leave",
    ],
    [
      "var(--cal-holiday)",
      "Public holiday",
    ],
    [
      "var(--c-surface-sunk)",
      "Weekend",
    ],
  ];

  return (
    <div className="legend">
      {items.map(([c, label]) => (
        <span
          className="legend-item"
          key={label}
        >
          <span
            className="legend-swatch"
            style={{ background: c }}
          />
          {label}
        </span>
      ))}

      <span className="legend-item">
        <span
          style={{
            fontSize: 14,
            lineHeight: 1,
          }}
        >
          🎂
        </span>
        Birthday
      </span>
    </div>
  );
}