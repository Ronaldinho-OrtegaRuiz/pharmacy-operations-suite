"use client";

import type {
  EmployeeDayExtreme,
  EmployeeExtreme,
  EmployeeKpi,
  EmployeeMonthExtreme,
  StatsResponse,
} from "@/lib/stats";
import {
  formatExtremeDay,
  formatExtremeMonth,
  formatYmdShort,
  moneyFromApi,
  MONTH_NAMES_ES,
} from "./stats-format";

function formatEmpExtreme(ex: EmployeeExtreme): string {
  if (!ex) return "—";
  return `${ex.employee} · ${moneyFromApi(ex.value)}`;
}

function formatEmpDayExtreme(ex: EmployeeDayExtreme): string {
  if (!ex) return "—";
  return `${ex.employee} · ${formatYmdShort(ex.date)} · ${moneyFromApi(ex.value)}`;
}

function formatEmpMonthExtreme(ex: EmployeeMonthExtreme): string {
  if (!ex) return "—";
  const name = MONTH_NAMES_ES[ex.month - 1] ?? `Mes ${ex.month}`;
  return `${ex.employee} · ${name} · ${moneyFromApi(ex.value)}`;
}

function MetricList({
  items,
}: {
  items: { label: string; value: string | number }[];
}) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-0.5">
          <dt
            className="text-xs font-semibold"
            style={{ color: "var(--primary-700)" }}
          >
            {item.label}
          </dt>
          <dd
            className="text-sm font-bold"
            style={{ color: "var(--foreground)" }}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function employeeExtremes(e: EmployeeKpi, isMonth: boolean): string {
  if (isMonth) {
    const best = e.best_day ? `Mejor ${formatExtremeDay(e.best_day)}` : null;
    const worst = e.worst_day ? `Peor ${formatExtremeDay(e.worst_day)}` : null;
    return [best, worst].filter(Boolean).join(" · ") || "Sin extremos de día";
  }
  const best = e.best_month
    ? `Mejor ${formatExtremeMonth(e.best_month)}`
    : e.best_day
      ? `Mejor ${formatExtremeDay(e.best_day)}`
      : null;
  const worst = e.worst_month
    ? `Peor ${formatExtremeMonth(e.worst_month)}`
    : e.worst_day
      ? `Peor ${formatExtremeDay(e.worst_day)}`
      : null;
  return [best, worst].filter(Boolean).join(" · ") || "Sin extremos de mes";
}

type Props = {
  periodTitle: string;
  data: StatsResponse;
  /** Dentro de Ventas: sin tarjeta envolvente. */
  embedded?: boolean;
};

export default function StatsEmployeesSection({
  periodTitle,
  data,
  embedded = false,
}: Props) {
  const emp = data.employees;
  if (!emp) {
    return (
      <div>
        <h2 className="text-lg font-bold" style={{ color: "var(--primary-800)" }}>
          {periodTitle} — Personas
        </h2>
        <p className="mt-2 text-sm" style={{ color: "var(--primary-700)" }}>
          Sin datos de empleados en este período (o sin horario asignado).
        </p>
      </div>
    );
  }

  const k = emp.kpis;
  const isMonth = data.period === "month";
  const dayBest = isMonth
    ? data.employees && "best_employee_day" in data.employees.kpis
      ? data.employees.kpis.best_employee_day
      : null
    : data.employees && "best_employee_day" in data.employees.kpis
      ? data.employees.kpis.best_employee_day ?? null
      : null;
  const dayWorst = isMonth
    ? data.employees && "worst_employee_day" in data.employees.kpis
      ? data.employees.kpis.worst_employee_day
      : null
    : data.employees && "worst_employee_day" in data.employees.kpis
      ? data.employees.kpis.worst_employee_day ?? null
      : null;
  const monthBest =
    !isMonth && data.employees && "best_employee_month" in data.employees.kpis
      ? data.employees.kpis.best_employee_month
      : null;
  const monthWorst =
    !isMonth && data.employees && "worst_employee_month" in data.employees.kpis
      ? data.employees.kpis.worst_employee_month
      : null;

  const heading = embedded
    ? "Personas"
    : `${periodTitle} — Personas`;

  return (
    <div className={embedded ? "" : "flex flex-col gap-6"}>
      <header>
        <h2
          className={embedded ? "text-base font-bold" : "text-lg font-bold"}
          style={{ color: "var(--primary-800)" }}
        >
          {heading}
        </h2>
        <p className="mt-1 text-xs font-medium" style={{ color: "var(--primary-700)" }}>
          Ventas de caja atribuidas por horario (droguería + fecha + turno).
        </p>
      </header>

      <section className={embedded ? "mt-4" : "border-t pt-6"} style={{ borderColor: "var(--primary-200)" }}>
        <h3 className="text-sm font-bold" style={{ color: "var(--primary-800)" }}>
          Totales
        </h3>
        <div className="mt-3">
          <MetricList
            items={[
              { label: "Turnos asignados", value: k.assigned_shifts },
              { label: "Turnos con venta", value: k.covered_shifts },
              { label: "Total atribuido", value: moneyFromApi(k.total_value) },
              { label: "Mejor empleado", value: formatEmpExtreme(k.best_employee) },
              { label: "Peor empleado", value: formatEmpExtreme(k.worst_employee) },
              ...(dayBest || dayWorst
                ? [
                    {
                      label: "Mejor jornada",
                      value: formatEmpDayExtreme(dayBest ?? null),
                    },
                    {
                      label: "Peor jornada",
                      value: formatEmpDayExtreme(dayWorst ?? null),
                    },
                  ]
                : []),
              ...(monthBest || monthWorst
                ? [
                    {
                      label: "Mejor jornada (mes)",
                      value: formatEmpMonthExtreme(monthBest),
                    },
                    {
                      label: "Peor jornada (mes)",
                      value: formatEmpMonthExtreme(monthWorst),
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </section>

      <section className="mt-6 border-t pt-6" style={{ borderColor: "var(--primary-200)" }}>
        <h3 className="text-sm font-bold" style={{ color: "var(--primary-800)" }}>
          Por persona
        </h3>
        {k.by_employee.length === 0 ? (
          <p className="mt-2 text-sm" style={{ color: "var(--primary-700)" }}>
            Nadie tiene ventas atribuidas en este período.
          </p>
        ) : (
          <ul className="mt-2 divide-y" style={{ borderColor: "var(--primary-200)" }}>
            {k.by_employee.map((e) => (
              <li
                key={e.employee_id}
                className="flex flex-col gap-1 py-3 first:pt-2 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold" style={{ color: "var(--foreground)" }}>
                    {e.employee}
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--primary-700)" }}>
                    {e.covered_shifts}/{e.assigned_shifts} turnos con venta
                    {e.avg != null ? ` · prom. ${moneyFromApi(e.avg)}` : ""}
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--primary-700)" }}>
                    {employeeExtremes(e, isMonth)}
                  </p>
                </div>
                <p
                  className="shrink-0 text-sm font-bold tabular-nums"
                  style={{ color: "var(--primary-600)" }}
                >
                  {moneyFromApi(e.total)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
