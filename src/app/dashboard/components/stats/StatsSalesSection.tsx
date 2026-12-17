"use client";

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
  formatSharePct,
  formatYmdDisplay,
  formatYmdShort,
  moneyFromApi,
  moneyOrEmpty,
  MONTH_NAMES_ES,
  shiftCoverageLabel,
  shiftHoursShort,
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

function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${className}`}
      style={{
        borderColor: "var(--primary-200)",
        backgroundColor:
          "color-mix(in srgb, var(--primary-600) 8%, var(--background))",
      }}
    >
      {children}
    </div>
  );
}

function DayStaffBlock({
  title,
  day,
  shiftCount,
}: {
  title: string;
  day: SalesExtremeDay;
  shiftCount: number;
}) {
  if (!day) {
    return (
      <Panel className="h-full">
        <p className="text-sm font-bold" style={{ color: "var(--primary-800)" }}>
          {title}
        </p>
        <p className="mt-2 text-sm" style={{ color: "var(--primary-700)" }}>
          Sin dato.
        </p>
      </Panel>
    );
  }

  return (
    <Panel className="h-full">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <p className="text-sm font-bold" style={{ color: "var(--primary-800)" }}>
          {title}
        </p>
        <p
          className="text-sm font-bold tabular-nums"
          style={{ color: "var(--primary-600)" }}
        >
          {formatYmdDisplay(day.date)}
        </p>
      </div>
      <p
        className="mt-2 text-xl font-bold tabular-nums sm:text-2xl"
        style={{ color: "var(--primary-600)" }}
      >
        {moneyFromApi(day.value)}
      </p>
      {day.shifts.length > 0 ? (
        <ul className="mt-3 divide-y" style={{ borderColor: "var(--primary-200)" }}>
          {day.shifts.map((s) => {
            const hours = shiftHoursShort(s.shift_no, shiftCount);
            const extra = extraLineForShift(
              s.shift_no,
              day.extra_t2,
              day.extra_t3,
              shiftCount
            );
            return (
              <li
                key={s.shift_no}
                className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
                  <span>
                    <span className="font-semibold" style={{ color: "var(--foreground)" }}>
                      {shiftCoverageLabel(s.shift_no, shiftCount)}
                    </span>
                    {hours ? (
                      <span
                        className="ml-1.5 text-xs font-medium"
                        style={{ color: "var(--primary-700)" }}
                      >
                        {hours}
                      </span>
                    ) : null}
                    <span
                      className="ml-2 font-medium"
                      style={{ color: "var(--primary-700)" }}
                    >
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
    </Panel>
  );
}

function ShiftDayLine({
  label,
  day,
  shiftNo,
  shiftCount,
}: {
  label: string;
  day: SalesShiftDay | undefined;
  shiftNo: number;
  shiftCount: number;
}) {
  if (!day) {
    return (
      <div>
        <p
          className="text-[11px] font-semibold uppercase tracking-wide"
          style={{ color: "var(--primary-700)" }}
        >
          {label}
        </p>
        <p className="mt-0.5 text-sm" style={{ color: "var(--primary-700)" }}>
          —
        </p>
      </div>
    );
  }

  const who = staffLabel(day.employee, day.employee_id);
  const extra = extraLineForShift(
    shiftNo,
    day.extra_t2,
    day.extra_t3,
    shiftCount
  );

  return (
    <div>
      <p
        className="text-[11px] font-semibold uppercase tracking-wide"
        style={{ color: "var(--primary-700)" }}
      >
        {label}
      </p>
      <p
        className="mt-0.5 text-sm font-bold tabular-nums"
        style={{ color: "var(--primary-800)" }}
      >
        {formatYmdShort(day.date)}
      </p>
      <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>
        {who}
      </p>
      <p
        className="text-sm font-bold tabular-nums"
        style={{ color: "var(--primary-600)" }}
      >
        {moneyFromApi(day.value)}
      </p>
      {extra ? (
        <p
          className="mt-1 text-xs font-medium"
          style={{ color: "var(--primary-700)" }}
        >
          {extra}
        </p>
      ) : null}
    </div>
  );
}

function ShiftCard({
  shift,
  shiftCount,
  isYear,
}: {
  shift: ShiftKpi;
  shiftCount: number;
  isYear: boolean;
}) {
  const hours = shiftHoursShort(shift.shift_no, shiftCount);
  const pctLabel = formatSharePct(shift.pct);
  return (
    <Panel className="h-full">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold" style={{ color: "var(--primary-800)" }}>
            {shiftCoverageLabel(shift.shift_no, shiftCount)}
          </p>
          {hours ? (
            <p
              className="text-xs font-medium"
              style={{ color: "var(--primary-700)" }}
            >
              {hours}
            </p>
          ) : null}
        </div>
        <div className="text-right">
          <p
            className="text-base font-bold tabular-nums sm:text-lg"
            style={{ color: "var(--primary-600)" }}
          >
            {moneyFromApi(shift.total)}
          </p>
          {shift.pct != null && pctLabel !== "—" ? (
            <p
              className="mt-0.5 text-sm font-bold tabular-nums"
              style={{ color: "var(--foreground)" }}
            >
              {pctLabel}
            </p>
          ) : null}
        </div>
      </div>
      <dl
        className="mt-3 flex flex-col gap-1.5 border-t pt-3"
        style={{ borderColor: "var(--primary-200)" }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <dt className="text-xs font-semibold" style={{ color: "var(--primary-700)" }}>
            Promedio por jornada
          </dt>
          <dd
            className="text-sm font-bold tabular-nums"
            style={{ color: "var(--foreground)" }}
          >
            {shift.avg != null ? moneyFromApi(shift.avg) : "—"}
          </dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <dt className="text-xs font-semibold" style={{ color: "var(--primary-700)" }}>
            Días con venta
          </dt>
          <dd
            className="text-sm font-bold tabular-nums"
            style={{ color: "var(--foreground)" }}
          >
            {shift.filled_days}
          </dd>
        </div>
      </dl>
      <div className="mt-3 grid grid-cols-1 gap-3 border-t pt-3 sm:grid-cols-2" style={{ borderColor: "var(--primary-200)" }}>
        <ShiftDayLine
          label="Mejor día"
          day={shift.best_day}
          shiftNo={shift.shift_no}
          shiftCount={shiftCount}
        />
        <ShiftDayLine
          label="Peor día"
          day={shift.worst_day}
          shiftNo={shift.shift_no}
          shiftCount={shiftCount}
        />
      </div>
      {isYear ? (
        <div className="mt-3 flex flex-col gap-1 border-t pt-3" style={{ borderColor: "var(--primary-200)" }}>
          <p className="text-sm" style={{ color: "var(--foreground)" }}>
            <span className="font-semibold" style={{ color: "var(--primary-700)" }}>
              Mejor mes:
            </span>{" "}
            {formatExtremeMonth(shift.best_month ?? null)}
          </p>
          <p className="text-sm" style={{ color: "var(--foreground)" }}>
            <span className="font-semibold" style={{ color: "var(--primary-700)" }}>
              Peor mes:
            </span>{" "}
            {formatExtremeMonth(shift.worst_month ?? null)}
          </p>
        </div>
      ) : null}
    </Panel>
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

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h2 className="text-lg font-bold" style={{ color: "var(--primary-800)" }}>
          {periodTitle} — Ventas de caja
        </h2>
        <p className="mt-1 text-xs font-medium" style={{ color: "var(--primary-700)" }}>
          Totales, días extremos, gráfica y desglose por bloque de caja.
        </p>
      </header>

      {isMonth ? (
        <MonthSalesBody data={data} />
      ) : (
        <YearSalesBody data={data} monthLabelsShort={monthLabelsShort} />
      )}
    </div>
  );
}

function MonthSalesBody({ data }: { data: MonthStats }) {
  const k = data.sales!.kpis;
  const series = data.sales!.series;
  const shiftCount = data.shift_count;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel className="h-full">
          <p
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--primary-700)" }}
          >
            Total caja
          </p>
          <p
            className="mt-2 text-2xl font-bold tabular-nums sm:text-3xl"
            style={{ color: "var(--primary-600)" }}
          >
            {moneyFromApi(k.total_value)}
          </p>
          <dl className="mt-4 flex flex-col gap-2 border-t pt-3" style={{ borderColor: "var(--primary-200)" }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-xs font-semibold" style={{ color: "var(--primary-700)" }}>
                Promedio por día ({data.divisor_days})
              </dt>
              <dd className="text-sm font-bold tabular-nums" style={{ color: "var(--foreground)" }}>
                {moneyFromApi(k.avg_value_per_day)}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-xs font-semibold" style={{ color: "var(--primary-700)" }}>
                vs período anterior
              </dt>
              <dd className="text-sm font-bold tabular-nums" style={{ color: "var(--foreground)" }}>
                {formatPct(k.vs_previous.value_pct)}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-xs font-semibold" style={{ color: "var(--primary-700)" }}>
                Días llenos / vacíos
              </dt>
              <dd className="text-sm font-bold tabular-nums" style={{ color: "var(--foreground)" }}>
                {k.days_filled} / {k.days_empty}
              </dd>
            </div>
          </dl>
        </Panel>

        <DayStaffBlock title="Mejor día" day={k.max_day} shiftCount={shiftCount} />
        <DayStaffBlock title="Peor día" day={k.min_day} shiftCount={shiftCount} />
      </div>

      <Panel>
        <h3 className="text-base font-bold" style={{ color: "var(--primary-800)" }}>
          Ventas por día
        </h3>
        <p className="mt-1 text-xs font-medium" style={{ color: "var(--primary-700)" }}>
          Cada barra se divide por turnos. Pasa el mouse por un bloque: valor de
          ese turno y total del día.
        </p>
        <div className="mt-3 overflow-x-auto">
          <StackedShiftBarChart
            shiftCount={shiftCount}
            formatDayLabel={formatYmdDisplay}
            formatMoney={moneyNum}
            days={series.map((d) => ({
              label: d.date,
              total: numFromApi(d.total),
              shifts: Array.from({ length: shiftCount }, (_, i) => {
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
      </Panel>

      <div>
        <h3 className="mb-3 text-base font-bold" style={{ color: "var(--primary-800)" }}>
          Por turno
        </h3>
        {k.by_shift.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--primary-700)" }}>
            Sin desglose por turno.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {k.by_shift.map((s) => (
              <ShiftCard
                key={s.shift_no}
                shift={s}
                shiftCount={shiftCount}
                isYear={false}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function YearSalesBody({
  data,
  monthLabelsShort,
}: {
  data: YearStats;
  monthLabelsShort: string[];
}) {
  const k = data.sales!.kpis;
  const series = data.sales!.series;
  const shiftCount = data.shift_count;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel className="h-full">
          <p
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--primary-700)" }}
          >
            Total caja
          </p>
          <p
            className="mt-2 text-2xl font-bold tabular-nums sm:text-3xl"
            style={{ color: "var(--primary-600)" }}
          >
            {moneyFromApi(k.total_value)}
          </p>
          <dl className="mt-4 flex flex-col gap-2 border-t pt-3" style={{ borderColor: "var(--primary-200)" }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-xs font-semibold" style={{ color: "var(--primary-700)" }}>
                Promedio por mes ({data.divisor_months})
              </dt>
              <dd className="text-sm font-bold tabular-nums" style={{ color: "var(--foreground)" }}>
                {moneyFromApi(k.avg_value_per_month)}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-xs font-semibold" style={{ color: "var(--primary-700)" }}>
                Mejor mes
              </dt>
              <dd className="text-sm font-bold tabular-nums" style={{ color: "var(--foreground)" }}>
                {formatExtremeMonth(k.best_month)}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-xs font-semibold" style={{ color: "var(--primary-700)" }}>
                Peor mes
              </dt>
              <dd className="text-sm font-bold tabular-nums" style={{ color: "var(--foreground)" }}>
                {formatExtremeMonth(k.worst_month)}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-xs font-semibold" style={{ color: "var(--primary-700)" }}>
                vs año anterior
              </dt>
              <dd className="text-sm font-bold tabular-nums" style={{ color: "var(--foreground)" }}>
                {formatPct(k.vs_previous.value_pct)}
              </dd>
            </div>
          </dl>
        </Panel>

        <DayStaffBlock
          title="Mejor día"
          day={k.best_day ?? null}
          shiftCount={shiftCount}
        />
        <DayStaffBlock
          title="Peor día"
          day={k.worst_day ?? null}
          shiftCount={shiftCount}
        />
      </div>

      <Panel>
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
      </Panel>

      <div>
        <h3 className="mb-3 text-base font-bold" style={{ color: "var(--primary-800)" }}>
          Por turno
        </h3>
        {k.by_shift.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--primary-700)" }}>
            Sin desglose por turno.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {k.by_shift.map((s) => (
              <ShiftCard
                key={s.shift_no}
                shift={s}
                shiftCount={shiftCount}
                isYear
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
