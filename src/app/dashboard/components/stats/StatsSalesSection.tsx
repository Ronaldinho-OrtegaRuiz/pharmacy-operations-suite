"use client";

import { cajaShiftHourLabel } from "@/lib/caja-shift-hours";
import { parseMoneyFromApi } from "@/lib/money-format";
import type {
  MonthStats,
  SalesExtremeDay,
  SalesShiftDay,
  ShiftKpi,
  StatsResponse,
  YearStats,
} from "@/lib/stats";
import type { ReactNode } from "react";
import { StackedShiftBarChart, ValueBarChart } from "./StatsCharts";
import {
  extraLineForShift,
  formatExtremeMonth,
  formatPct,
  formatYmdDisplay,
  formatYmdShort,
  moneyFromApi,
  moneyOrEmpty,
  MONTH_NAMES_ES,
  shiftCoverageLabel,
  staffLabel,
} from "./stats-format";

function numFromApi(raw: string): number {
  const n = parseMoneyFromApi(raw);
  return Number.isFinite(n) ? n : 0;
}

function moneyNum(n: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(n);
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t pt-5 first:border-t-0 first:pt-0" style={{ borderColor: "var(--primary-200)" }}>
      <h3
        className="text-sm font-bold"
        style={{ color: "var(--primary-800)" }}
      >
        {title}
      </h3>
      {hint ? (
        <p className="mt-1 text-xs font-medium" style={{ color: "var(--primary-700)" }}>
          {hint}
        </p>
      ) : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function MetricList({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-0.5">
          <dt
            className="text-xs font-semibold"
            style={{ color: "var(--primary-700)" }}
          >
            {item.label}
          </dt>
          <dd
            className="text-sm font-bold tabular-nums"
            style={{ color: "var(--foreground)" }}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DayStaffBlock({
  title,
  day,
  drogueriaId,
}: {
  title: string;
  day: SalesExtremeDay;
  drogueriaId: number;
}) {
  if (!day) {
    return (
      <div>
        <p className="text-sm font-bold" style={{ color: "var(--primary-800)" }}>
          {title}
        </p>
        <p className="mt-1 text-sm" style={{ color: "var(--primary-700)" }}>
          Sin dato.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between">
        <p className="text-sm font-bold" style={{ color: "var(--primary-800)" }}>
          {title}
        </p>
        <p
          className="text-sm font-bold tabular-nums sm:whitespace-nowrap"
          style={{ color: "var(--primary-600)" }}
        >
          {formatYmdDisplay(day.date)} · {moneyFromApi(day.value)}
        </p>
      </div>
      {day.shifts.length > 0 ? (
        <ul className="mt-2 divide-y" style={{ borderColor: "var(--primary-200)" }}>
          {day.shifts.map((s) => {
            const hours = cajaShiftHourLabel(drogueriaId, s.shift_no);
            const extra = extraLineForShift(
              s.shift_no,
              day.extra_t2,
              day.extra_t3
            );
            return (
              <li
                key={s.shift_no}
                className="flex flex-col gap-1 py-2"
                style={{ borderColor: "var(--primary-200)" }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                  <span className="font-semibold" style={{ color: "var(--foreground)" }}>
                    {shiftCoverageLabel(s.shift_no)}
                    {hours ? (
                      <span
                        className="ml-1 text-xs font-medium"
                        style={{ color: "var(--primary-700)" }}
                      >
                        {hours}
                      </span>
                    ) : null}
                    <span className="ml-2 font-medium" style={{ color: "var(--primary-700)" }}>
                      {staffLabel(s.employee, s.employee_id)}
                    </span>
                  </span>
                  <span
                    className="font-bold tabular-nums"
                    style={{ color: "var(--primary-600)" }}
                  >
                    {moneyOrEmpty(s.value)}
                  </span>
                </div>
                {extra ? (
                  <p
                    className="text-xs font-medium"
                    style={{ color: "var(--primary-700)" }}
                  >
                    {extra}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-sm" style={{ color: "var(--primary-700)" }}>
          Este día no trae el detalle por turno.
        </p>
      )}
    </div>
  );
}

function ShiftDayCard({
  label,
  day,
  shiftNo,
}: {
  label: string;
  day: SalesShiftDay | undefined;
  shiftNo: number;
}) {
  if (!day) {
    return (
      <div
        className="rounded-lg border px-3 py-2"
        style={{
          borderColor: "var(--primary-200)",
          backgroundColor:
            "color-mix(in srgb, var(--primary-600) 6%, var(--background))",
        }}
      >
        <p
          className="text-[11px] font-semibold uppercase tracking-wide"
          style={{ color: "var(--primary-700)" }}
        >
          {label}
        </p>
        <p className="mt-1 text-sm" style={{ color: "var(--primary-700)" }}>
          —
        </p>
      </div>
    );
  }

  const who = staffLabel(day.employee, day.employee_id);
  const extra = extraLineForShift(shiftNo, day.extra_t2, day.extra_t3);

  return (
    <div
      className="rounded-lg border px-3 py-2"
      style={{
        borderColor: "var(--primary-200)",
        backgroundColor:
          "color-mix(in srgb, var(--primary-600) 6%, var(--background))",
      }}
    >
      <p
        className="text-[11px] font-semibold uppercase tracking-wide"
        style={{ color: "var(--primary-700)" }}
      >
        {label}
      </p>
      <p
        className="mt-1 text-base font-bold tabular-nums"
        style={{ color: "var(--primary-800)" }}
      >
        {formatYmdShort(day.date)}
      </p>
      <p
        className="mt-0.5 text-sm font-semibold"
        style={{ color: "var(--foreground)" }}
      >
        {who}
      </p>
      <p
        className="mt-1 text-sm font-bold tabular-nums"
        style={{ color: "var(--primary-600)" }}
      >
        {moneyFromApi(day.value)}
      </p>
      {extra ? (
        <p
          className="mt-1.5 text-xs font-medium"
          style={{ color: "var(--primary-700)" }}
        >
          {extra}
        </p>
      ) : null}
    </div>
  );
}

function ShiftBreakdown({
  shifts,
  drogueriaId,
  isYear,
}: {
  shifts: ShiftKpi[];
  drogueriaId: number;
  isYear: boolean;
}) {
  if (shifts.length === 0) {
    return (
      <p className="text-sm" style={{ color: "var(--primary-700)" }}>
        Sin desglose por turno.
      </p>
    );
  }

  return (
    <ul className="divide-y" style={{ borderColor: "var(--primary-200)" }}>
      {shifts.map((s) => {
        const hours = cajaShiftHourLabel(drogueriaId, s.shift_no);
        return (
          <li key={s.shift_no} className="py-4 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-bold" style={{ color: "var(--primary-800)" }}>
                {shiftCoverageLabel(s.shift_no)}
                {hours ? (
                  <span
                    className="ml-2 text-xs font-medium"
                    style={{ color: "var(--primary-700)" }}
                  >
                    {hours}
                  </span>
                ) : null}
              </p>
              <p className="text-sm font-bold tabular-nums" style={{ color: "var(--primary-600)" }}>
                {moneyFromApi(s.total)}
              </p>
            </div>
            <p className="mt-1 text-xs font-medium" style={{ color: "var(--primary-700)" }}>
              {s.avg != null ? `Prom. ${moneyFromApi(s.avg)}` : "Prom. —"}
              {` · ${s.filled_days} día${s.filled_days === 1 ? "" : "s"} con venta`}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <ShiftDayCard label="Mejor día" day={s.best_day} shiftNo={s.shift_no} />
              <ShiftDayCard label="Peor día" day={s.worst_day} shiftNo={s.shift_no} />
            </div>
            {isYear ? (
              <div className="mt-2 flex flex-col gap-1">
                <p className="text-sm" style={{ color: "var(--foreground)" }}>
                  <span className="font-semibold" style={{ color: "var(--primary-700)" }}>
                    Mejor mes:
                  </span>{" "}
                  {formatExtremeMonth(s.best_month ?? null)}
                </p>
                <p className="text-sm" style={{ color: "var(--foreground)" }}>
                  <span className="font-semibold" style={{ color: "var(--primary-700)" }}>
                    Peor mes:
                  </span>{" "}
                  {formatExtremeMonth(s.worst_month ?? null)}
                </p>
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function ContextRail({ children }: { children: ReactNode }) {
  return (
    <aside
      className="rounded-2xl border p-4 shadow-sm lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:scrollbar-none"
      style={{
        borderColor: "var(--primary-200)",
        backgroundColor:
          "color-mix(in srgb, var(--primary-600) 8%, var(--background))",
      }}
      aria-label="Datos: desglose y comparativas"
    >
      <header className="mb-4">
        <h3
          className="text-base font-bold"
          style={{ color: "var(--primary-800)" }}
        >
          Datos
        </h3>
        <p className="mt-0.5 text-xs font-medium" style={{ color: "var(--primary-700)" }}>
          Desglose y comparativas
        </p>
      </header>
      <div className="flex flex-col gap-5">{children}</div>
    </aside>
  );
}

type Props = {
  periodTitle: string;
  data: StatsResponse;
};

export default function StatsSalesSection({ periodTitle, data }: Props) {
  if (!data.sales) {
    return (
      <p className="text-sm font-medium" style={{ color: "var(--primary-700)" }}>
        Las estadísticas de ventas no están disponibles en esta respuesta.
      </p>
    );
  }

  const isMonth = data.period === "month";
  const monthLabelsShort = MONTH_NAMES_ES.map((n) => n.slice(0, 3));
  const drogueriaId = data.drogueria_id;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h2 className="text-lg font-bold" style={{ color: "var(--primary-800)" }}>
          {periodTitle} — Ventas de caja
        </h2>
        <p className="mt-1 text-xs font-medium" style={{ color: "var(--primary-700)" }}>
          Gráfica a la izquierda; totales, días extremos y desglose por turno en el
          panel Datos.
        </p>
      </header>

      {isMonth ? (
        <MonthSalesBody data={data} drogueriaId={drogueriaId} />
      ) : (
        <YearSalesBody
          data={data}
          drogueriaId={drogueriaId}
          monthLabelsShort={monthLabelsShort}
        />
      )}
    </div>
  );
}

function MonthSalesBody({
  data,
  drogueriaId,
}: {
  data: MonthStats;
  drogueriaId: number;
}) {
  const k = data.sales!.kpis;
  const series = data.sales!.series;

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.9fr)]">
      <div className="min-w-0">
        <section
          className="rounded-2xl border p-4 shadow-sm sm:p-5"
          style={{
            borderColor: "var(--primary-200)",
            backgroundColor:
              "color-mix(in srgb, var(--primary-600) 8%, var(--background))",
          }}
        >
          <h3 className="text-base font-bold" style={{ color: "var(--primary-800)" }}>
            Ventas por día
          </h3>
          <p className="mt-1 text-xs font-medium" style={{ color: "var(--primary-700)" }}>
            Cada barra se divide por turnos. Pasa el mouse por un bloque: valor de
            ese turno y total del día. Un turno sin venta no entra en la barra.
          </p>
          <div className="mt-3 overflow-x-auto">
            <StackedShiftBarChart
              shiftCount={data.shift_count}
              formatDayLabel={formatYmdDisplay}
              formatMoney={moneyNum}
              days={series.map((d) => ({
                label: d.date,
                total: numFromApi(d.total),
                shifts: Array.from({ length: data.shift_count }, (_, i) => {
                  const shiftNo = i + 1;
                  const sh = d.shifts.find((s) => s.shift_no === shiftNo);
                  return {
                    shift_no: shiftNo,
                    amount: sh?.amount != null ? numFromApi(sh.amount) : null,
                  };
                }),
              }))}
            />
          </div>
        </section>
      </div>

      <ContextRail>
        <Section title="Totales del período">
          <MetricList
            items={[
              { label: "Total caja", value: moneyFromApi(k.total_value) },
              {
                label: `Promedio por día (${data.divisor_days})`,
                value: moneyFromApi(k.avg_value_per_day),
              },
              {
                label: "Días llenos / vacíos",
                value: `${k.days_filled} / ${k.days_empty}`,
              },
              {
                label: "vs período anterior",
                value: formatPct(k.vs_previous.value_pct),
              },
            ]}
          />
        </Section>

        <Section
          title="Mejor y peor día"
          hint="Quién cubrió cada turno de caja. Extra T2 solo en El principal; Extra T3 solo en T3."
        >
          <div className="flex flex-col gap-6">
            <DayStaffBlock title="Mejor día" day={k.max_day} drogueriaId={drogueriaId} />
            <DayStaffBlock title="Peor día" day={k.min_day} drogueriaId={drogueriaId} />
          </div>
        </Section>

        <Section title="Por turno">
          <ShiftBreakdown
            shifts={k.by_shift}
            drogueriaId={drogueriaId}
            isYear={false}
          />
        </Section>
      </ContextRail>
    </div>
  );
}

function YearSalesBody({
  data,
  drogueriaId,
  monthLabelsShort,
}: {
  data: YearStats;
  drogueriaId: number;
  monthLabelsShort: string[];
}) {
  const k = data.sales!.kpis;
  const series = data.sales!.series;

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.9fr)]">
      <div className="min-w-0">
        <section
          className="rounded-2xl border p-4 shadow-sm sm:p-5"
          style={{
            borderColor: "var(--primary-200)",
            backgroundColor:
              "color-mix(in srgb, var(--primary-600) 8%, var(--background))",
          }}
        >
          <h3 className="text-base font-bold" style={{ color: "var(--primary-800)" }}>
            Ventas por mes
          </h3>
          <p className="mt-1 text-xs font-medium" style={{ color: "var(--primary-700)" }}>
            Las barras muestran el total de cada mes.
          </p>
          <div className="mt-3 overflow-x-auto">
            <ValueBarChart
              labels={series.map(
                (d) => monthLabelsShort[d.month - 1] ?? String(d.month)
              )}
              values={series.map((d) => numFromApi(d.value))}
              axisLabel="Mes"
              ariaLabel="Gráfica de ventas de caja por mes"
              formatPoint={(label, value) => `${label}: ${moneyNum(value)}`}
            />
          </div>
        </section>
      </div>

      <ContextRail>
        <Section title="Totales del período">
          <MetricList
            items={[
              { label: "Total caja", value: moneyFromApi(k.total_value) },
              {
                label: `Promedio por mes (${data.divisor_months})`,
                value: moneyFromApi(k.avg_value_per_month),
              },
              {
                label: "Mejor mes",
                value: formatExtremeMonth(k.best_month),
              },
              {
                label: "Peor mes",
                value: formatExtremeMonth(k.worst_month),
              },
              {
                label: "vs año anterior",
                value: formatPct(k.vs_previous.value_pct),
              },
            ]}
          />
        </Section>

        <Section
          title="Mejor y peor día"
          hint="Quién cubrió cada turno de caja. Extra T2 solo en El principal; Extra T3 solo en T3."
        >
          <div className="flex flex-col gap-6">
            <DayStaffBlock
              title="Mejor día"
              day={k.best_day ?? null}
              drogueriaId={drogueriaId}
            />
            <DayStaffBlock
              title="Peor día"
              day={k.worst_day ?? null}
              drogueriaId={drogueriaId}
            />
          </div>
        </Section>

        <Section title="Por turno">
          <ShiftBreakdown
            shifts={k.by_shift}
            drogueriaId={drogueriaId}
            isYear
          />
        </Section>
      </ContextRail>
    </div>
  );
}
