import { requireUser } from "@/lib/auth";
import {
  companyToday,
  formatDate,
  monthGrid,
  WEEKDAY_NAMES,
} from "@/lib/date";
import {
  canManageCalendarActivities,
  getCalendarActivities,
  getCalendarBirthdays,
  getCompanyLeaveCalendarRange,
  getHolidaysInRange,
  getOfficeDays,
  getWorkSchedule,
  getAllowNextYearLeave,
  getSetting,
} from "@/lib/queries";
import { Card, CardHead } from "@/components/ui";
import { MonthCalendar } from "@/components/MonthCalendar";

export const dynamic = "force-dynamic";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ y?: string; m?: string }>;
}) {
  const me = await requireUser();
  const today = companyToday();
  const sp = await searchParams;
const currentYear = Number(
  today.slice(0, 4),
);

const allowNextYearLeave =
  await getAllowNextYearLeave(me.id);

const maxYear = allowNextYearLeave
  ? currentYear + 1
  : currentYear;

const requestedYear =
  Number(sp.y) || currentYear;

const year = Math.min(
  requestedYear,
  maxYear,
);

const month =
  Number(sp.m) ||
  Number(today.slice(5, 7));

  const visibleDates =
  monthGrid(year, month - 1);

const visibleStart =
  visibleDates[0]!;

const visibleEnd =
  visibleDates[
    visibleDates.length - 1
  ]!;

  const [
    office,
    holidays,
    companyLeaves,
    workSchedule,
    activities,
    canManageActivities,
    birthdays,
    showCompanyLeaveToEmployees,
  ] = await Promise.all([
    getOfficeDays(me.id),
    getHolidaysInRange(
  me.id,
  visibleStart,
  visibleEnd,
),
getCompanyLeaveCalendarRange(
  me.id,
  visibleStart,
  visibleEnd,
),
    getWorkSchedule(me.id, year, month),
    getCalendarActivities(me.id, year, month),
    canManageCalendarActivities(me.id),
    getCalendarBirthdays(me.id),
    getSetting(me.id, "show_company_leave_to_employees"),
  ]);

const monthPrefix =
  `${year}-${String(month).padStart(2, "0")}-`;

const monthHolidays =
  holidays.filter(
    (h) =>
      h.active &&
      h.date.startsWith(monthPrefix),
  );

  return (
    <>
      <div className="page-head">
        <div className="grow">
          <h1>Calendar</h1>
          <p className="muted">
            Office days are{" "}
            <b>{office.weekdays.map((d) => WEEKDAY_NAMES[d]).join(" + ")}</b>.
            Public holidays come from the Bank of Thailand calendar.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <Card>
          <div className="card-body">
          <MonthCalendar
  year={year}
  maxYear={maxYear}
  month={month}
  officeWeekdays={office.weekdays}
  holidays={holidays}
  requests={[]}
  companyLeaves={companyLeaves}
  activities={activities}
  canManageActivities={canManageActivities}
  birthdays={birthdays}
  mode="employee"
  basePath="/calendar"
  workSchedule={workSchedule}
/>
          </div>
        </Card>

        <div className="stack">
          <Card>
            <CardHead title="Holidays this month" />
            <div className="card-body">
              {monthHolidays.length === 0 ? (
                <p className="muted-sm">No public holidays this month.</p>
              ) : (
                <div className="stack" style={{ gap: 12 }}>
                  {monthHolidays.map((h) => (
                    <div key={h.id}>
                      <div className="row" style={{ gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 650 }}>
                          {formatDate(h.date)}
                        </span>
                        <span
                          className={`badge plain ${h.type === "public" ? "badge-info" : "badge-brand"}`}
                        >
                          {h.type === "public" ? h.source : "Company"}
                        </span>
                      </div>
                      <div className="tiny">{h.name}</div>
                      {h.nameTh && (
                        <div className="tiny" style={{ opacity: 0.8 }}>
                          {h.nameTh}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

<Card>
  <CardHead
    title={
      showCompanyLeaveToEmployees === true
        ? "Company leave"
        : "Your leave"
    }
  />
  <div className="card-body">
    <p className="muted-sm">
      {showCompanyLeaveToEmployees === true
        ? "Approved leave is visible to employees by name and date only. Leave type, reason and other private details remain hidden."
        : "Only your own approved leave is shown on this calendar. Coworkers' leave dates remain private."}
    </p>
  </div>
</Card>
        </div>
      </div>
    </>
  );
}
