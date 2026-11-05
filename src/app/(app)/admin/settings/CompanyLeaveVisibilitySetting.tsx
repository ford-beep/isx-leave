"use client";

import { useActionState } from "react";

import {
  setCompanyLeaveVisibilityAction,
  type AdminFormState,
} from "@/actions/admin";
import { Card, CardHead } from "@/components/ui";
import { useActionToast } from "@/components/Toast";

export function CompanyLeaveVisibilitySetting({
  enabled,
}: {
  enabled: boolean;
}) {
  const [state, action, pending] = useActionState<
    AdminFormState,
    FormData
  >(
    setCompanyLeaveVisibilityAction,
    null,
  );

  useActionToast(state);

  return (
    <Card>
      <CardHead
        title="Calendar leave privacy"
        sub="Control whether employees can see coworkers' approved leave dates on shared calendars."
      />

      <div className="card-body">
        <div
          className="spread"
          style={{
            alignItems: "center",
            gap: 16,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 13.5,
                fontWeight: 600,
              }}
            >
              Coworker leave visibility
            </div>

            <p
              className="muted-sm"
              style={{
                marginTop: 4,
                maxWidth: 560,
              }}
            >
              {enabled
                ? "Employees can see coworkers' names and approved leave dates. Leave type, reason, and other private details remain hidden."
                : "Employees can see only their own approved leave dates. Coworkers' leave dates are hidden."}
            </p>
          </div>

          <form action={action}>
            <input
              type="hidden"
              name="enabled"
              value={enabled ? "false" : "true"}
            />

            <button
              type="submit"
              className={
                enabled
                  ? "btn"
                  : "btn btn-primary"
              }
              disabled={pending}
            >
              {pending
                ? "Updating..."
                : enabled
                  ? "Hide coworker leave"
                  : "Show coworker leave"}
            </button>
          </form>
        </div>

        <div style={{ marginTop: 12 }}>
          <span
            className={`badge ${
              enabled
                ? "badge-approved"
                : "badge-cancelled"
            }`}
          >
            {enabled
              ? "Visible to employees"
              : "Private"}
          </span>
        </div>
      </div>
    </Card>
  );
}
