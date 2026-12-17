"use client";

import { DROGUERIA_YESSI_ID } from "@/lib/drogueria-preference";
import {
  extraFromDay,
  scheduleHasAssignedExtras,
  type ScheduleDay,
  type ScheduleExtra,
  type ScheduleExtraType,
  type ScheduleRange,
} from "@/lib/schedule";
import { useRef, type PointerEvent } from "react";

const WEEKDAY_NAMES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

const YESSI_SHIFT_HOURS: Record<number, string> = {
  1: "6:30-2",
  2: "2-10",
  3: "10-6:30",
};

const EXTRA_HOURS: Record<ScheduleExtraType, string> = {
  t2: "6-10",
  t3: "10-12",
};

const EXTRA_LABELS: Record<ScheduleExtraType, string> = {
  t2: "T2 EXTRA",
  t3: "T3 EXTRA",
};

function weekdayLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-").map((x) => Number(x));
  if (!y || !m || !d) return ymd;
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return WEEKDAY_NAMES[wd] ?? "";
}

/** Arrastrar con el mouse para desplazar horizontalmente (la barra está oculta). */
function useDragScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(
    null
  );

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    const el = ref.current;
    if (!el) return;
    drag.current = { x: e.clientX, left: el.scrollLeft, moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    const d = drag.current;
    if (!el || !d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 4) return;
    if (!d.moved) {
      d.moved = true;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    }
    el.scrollLeft = d.left - dx;
  };

  const end = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (el && drag.current?.moved) {
      el.releasePointerCapture(e.pointerId);
      el.style.cursor = "";
    }
    drag.current = null;
  };

  return {
    ref,
    onPointerDown,
    onPointerMove,
    onPointerUp: end,
    onPointerCancel: end,
  };
}

function dayNum(ymd: string): string {
  return ymd.slice(8, 10);
}

type Props = {
  title: string;
  schedule: ScheduleRange | null;
  todayYmd: string;
  editable: boolean;
  /** Filas T2 EXTRA / T3 EXTRA (Yessi). */
  showExtra?: boolean;
  dirtyKeys: Set<string>;
  onAssign: (workDate: string, shiftNo: number, employeeId: number) => void;
  onClear: (workDate: string, shiftNo: number) => void;
  onAssignExtra?: (
    workDate: string,
    extraType: ScheduleExtraType,
    employeeId: number
  ) => void;
  onClearExtra?: (workDate: string, extraType: ScheduleExtraType) => void;
};

function cellKey(drogueriaId: number, date: string, shiftNo: number): string {
  return `${drogueriaId}:${date}:${shiftNo}`;
}

function extraKey(
  drogueriaId: number,
  date: string,
  extraType: ScheduleExtraType
): string {
  return `${drogueriaId}:${date}:extra:${extraType}`;
}

type TableRow =
  | {
      kind: "shift";
      shiftNo: number;
      label: string | null;
      sales_shifts: number[];
      hours: string | null;
    }
  | {
      kind: "extra";
      extraType: ScheduleExtraType;
      hours: string;
    };

function CellBox({
  filled,
  employeeName,
  dirty,
  editable,
  clearLabel,
  onClear,
}: {
  filled: boolean;
  employeeName: string | null;
  dirty: boolean;
  editable: boolean;
  clearLabel: string;
  onClear?: () => void;
}) {
  return (
    <div
      className="relative flex min-h-[2.75rem] items-center justify-center rounded-lg px-2 py-1.5 pr-5 text-center text-xs font-semibold leading-snug"
      style={{
        backgroundColor: filled
          ? "color-mix(in srgb, var(--primary-600) 16%, var(--background))"
          : "color-mix(in srgb, var(--primary-200) 35%, var(--background))",
        color: filled ? "var(--primary-800)" : "var(--primary-600)",
        outline: dirty
          ? "2px solid var(--primary-500)"
          : editable
            ? "1px dashed color-mix(in srgb, var(--primary-400) 55%, transparent)"
            : "none",
      }}
    >
      <span className="line-clamp-2">
        {filled ? employeeName : editable ? "Soltar" : "—"}
      </span>
      {editable && filled && onClear ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={onClear}
          className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-bold leading-none"
          style={{
            color: "var(--primary-700)",
            backgroundColor:
              "color-mix(in srgb, var(--background) 70%, transparent)",
          }}
        >
          ×
        </button>
      ) : null}
    </div>
  );
}

export default function ScheduleStoreTable({
  title,
  schedule,
  todayYmd,
  editable,
  showExtra = false,
  dirtyKeys,
  onAssign,
  onClear,
  onAssignExtra,
  onClearExtra,
}: Props) {
  const days = schedule?.days ?? [];
  const scheduleCount = schedule?.schedule_count ?? 0;
  const drogueriaId = schedule?.drogueria_id ?? 0;
  const dragScroll = useDragScroll();
  const extrasVisible =
    showExtra || scheduleHasAssignedExtras(schedule);
  const isYessi = drogueriaId === DROGUERIA_YESSI_ID;

  const dayMap = new Map<string, ScheduleDay>(
    days.map((d) => [d.date, d])
  );

  /** Labels por columna (del primer día que las traiga). */
  const columnMeta = Array.from({ length: scheduleCount }, (_, i) => {
    const shiftNo = i + 1;
    for (const d of days) {
      const cell = d.shifts.find((s) => s.shift_no === shiftNo);
      if (cell) {
        return {
          shiftNo,
          label: cell.label,
          sales_shifts: cell.sales_shifts,
        };
      }
    }
    return { shiftNo, label: null as string | null, sales_shifts: [] as number[] };
  });

  const rows: TableRow[] = [];
  for (const meta of columnMeta) {
    rows.push({
      kind: "shift",
      shiftNo: meta.shiftNo,
      label: meta.label,
      sales_shifts: meta.sales_shifts,
      hours: isYessi ? (YESSI_SHIFT_HOURS[meta.shiftNo] ?? null) : null,
    });
    if (extrasVisible && meta.shiftNo === 2) {
      rows.push({ kind: "extra", extraType: "t2", hours: EXTRA_HOURS.t2 });
    }
    if (extrasVisible && meta.shiftNo === 3) {
      rows.push({ kind: "extra", extraType: "t3", hours: EXTRA_HOURS.t3 });
    }
  }
  if (extrasVisible && scheduleCount < 2) {
    rows.push({ kind: "extra", extraType: "t2", hours: EXTRA_HOURS.t2 });
  }
  if (extrasVisible && scheduleCount < 3) {
    rows.push({ kind: "extra", extraType: "t3", hours: EXTRA_HOURS.t3 });
  }

  const rowHeaderClass =
    "sticky left-0 z-10 min-w-[5.75rem] px-3 py-2 text-left text-sm font-bold";
  const rowHeaderStyle = {
    color: "var(--primary-800)",
    backgroundColor:
      "color-mix(in srgb, var(--primary-600) 10%, var(--background))",
    borderTop: "1px solid var(--primary-200)",
    borderRight: "1px solid var(--primary-200)",
  } as const;

  return (
    <section
      className="w-full overflow-hidden rounded-2xl border"
      style={{
        borderColor: "var(--primary-200)",
        backgroundColor:
          "color-mix(in srgb, var(--primary-600) 6%, var(--background))",
      }}
    >
      <h2
        className="px-4 py-3 text-base font-bold"
        style={{
          color: "var(--primary-800)",
          backgroundColor:
            "color-mix(in srgb, var(--primary-600) 18%, var(--background))",
          borderBottom: "1px solid var(--primary-200)",
        }}
      >
        {title}
      </h2>

      {!schedule || days.length === 0 || scheduleCount < 1 ? (
        <p
          className="px-4 py-6 text-sm font-medium"
          style={{ color: "var(--primary-700)" }}
        >
          Sin días en este rango.
        </p>
      ) : (
        <div
          {...dragScroll}
          className="overflow-x-auto overscroll-x-contain scrollbar-none select-none"
        >
          <table className="w-max border-collapse">
            <thead>
              <tr>
                <th
                  className="sticky left-0 z-10 min-w-[5.75rem] px-3 py-2 text-left text-xs font-bold"
                  style={{
                    color: "var(--primary-800)",
                    backgroundColor: "var(--primary-100)",
                    borderBottom: "1px solid var(--primary-200)",
                    borderRight: "1px solid var(--primary-200)",
                  }}
                >
                  Turno
                </th>
                {days.map((d) => {
                  const isToday = d.date === todayYmd;
                  return (
                    <th
                      key={d.date}
                      data-schedule-day={d.date}
                      className="min-w-[7.5rem] px-2 py-2 text-center text-xs font-bold"
                      style={{
                        color: "var(--primary-800)",
                        backgroundColor: isToday
                          ? "color-mix(in srgb, var(--primary-600) 22%, var(--primary-100))"
                          : "var(--primary-100)",
                        borderBottom: "1px solid var(--primary-200)",
                        borderLeft: "1px solid var(--primary-200)",
                        outline: isToday
                          ? "2px solid var(--primary-600)"
                          : undefined,
                        outlineOffset: isToday ? "-2px" : undefined,
                      }}
                    >
                      <div>{weekdayLabel(d.date)}</div>
                      <div className="text-[11px] font-semibold opacity-80">
                        {dayNum(d.date)}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                if (row.kind === "shift") {
                  const { shiftNo, label, sales_shifts, hours } = row;
                  return (
                    <tr key={`shift-${shiftNo}`}>
                      <th
                        scope="row"
                        className={rowHeaderClass}
                        style={rowHeaderStyle}
                      >
                        <div>T{shiftNo}</div>
                        {label ? (
                          <div
                            className="text-[10px] font-semibold capitalize opacity-75"
                            style={{ color: "var(--primary-700)" }}
                          >
                            {label}
                          </div>
                        ) : null}
                        {hours ? (
                          <div
                            className="text-[10px] font-semibold opacity-75"
                            style={{ color: "var(--primary-700)" }}
                          >
                            {hours}
                          </div>
                        ) : null}
                        {sales_shifts.length > 0 ? (
                          <div
                            className="text-[10px] font-medium opacity-60"
                            style={{ color: "var(--primary-700)" }}
                            title="Turnos de caja cubiertos"
                          >
                            caja{" "}
                            {sales_shifts.map((n) => `T${n}`).join("+")}
                          </div>
                        ) : null}
                      </th>
                      {days.map((d) => {
                        const day = dayMap.get(d.date);
                        const cell = day?.shifts.find(
                          (s) => s.shift_no === shiftNo
                        );
                        const key = cellKey(drogueriaId, d.date, shiftNo);
                        const dirty = dirtyKeys.has(key);
                        const filled =
                          cell?.employee_id != null && cell.employee != null;
                        return (
                          <td
                            key={d.date}
                            className="min-w-[7.5rem] p-1 align-middle"
                            style={{
                              borderTop: "1px solid var(--primary-200)",
                              borderLeft: "1px solid var(--primary-200)",
                              backgroundColor:
                                d.date === todayYmd
                                  ? "color-mix(in srgb, var(--primary-600) 8%, var(--background))"
                                  : undefined,
                            }}
                            onDragOver={
                              editable
                                ? (e) => {
                                    e.preventDefault();
                                    e.dataTransfer.dropEffect = "copy";
                                  }
                                : undefined
                            }
                            onDrop={
                              editable
                                ? (e) => {
                                    e.preventDefault();
                                    const raw =
                                      e.dataTransfer.getData(
                                        "application/x-employee-id"
                                      ) || e.dataTransfer.getData("text/plain");
                                    const id = Number(raw);
                                    if (!Number.isFinite(id) || id < 1) return;
                                    onAssign(d.date, shiftNo, id);
                                  }
                                : undefined
                            }
                          >
                            <CellBox
                              filled={Boolean(filled)}
                              employeeName={cell?.employee ?? null}
                              dirty={dirty}
                              editable={editable}
                              clearLabel={`Quitar ${cell?.employee ?? ""} de T${shiftNo}`}
                              onClear={
                                filled
                                  ? () => onClear(d.date, shiftNo)
                                  : undefined
                              }
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                }

                const { extraType, hours } = row;
                return (
                  <tr key={`extra-${extraType}`}>
                    <th
                      scope="row"
                      className={rowHeaderClass}
                      style={rowHeaderStyle}
                    >
                      <div>{EXTRA_LABELS[extraType]}</div>
                      <div
                        className="text-[10px] font-semibold opacity-75"
                        style={{ color: "var(--primary-700)" }}
                      >
                        {hours}
                      </div>
                    </th>
                    {days.map((d) => {
                      const day = dayMap.get(d.date);
                      const extra: ScheduleExtra = extraFromDay(day, extraType);
                      const key = extraKey(drogueriaId, d.date, extraType);
                      const dirty = dirtyKeys.has(key);
                      const filled =
                        extra.employee_id != null && extra.employee != null;
                      return (
                        <td
                          key={`${extraType}-${d.date}`}
                          className="min-w-[7.5rem] p-1 align-middle"
                          style={{
                            borderTop: "1px solid var(--primary-200)",
                            borderLeft: "1px solid var(--primary-200)",
                            backgroundColor:
                              d.date === todayYmd
                                ? "color-mix(in srgb, var(--primary-600) 8%, var(--background))"
                                : undefined,
                          }}
                          onDragOver={
                            editable
                              ? (e) => {
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = "copy";
                                }
                              : undefined
                          }
                          onDrop={
                            editable && onAssignExtra
                              ? (e) => {
                                  e.preventDefault();
                                  const raw =
                                    e.dataTransfer.getData(
                                      "application/x-employee-id"
                                    ) || e.dataTransfer.getData("text/plain");
                                  const id = Number(raw);
                                  if (!Number.isFinite(id) || id < 1) return;
                                  onAssignExtra(d.date, extraType, id);
                                }
                              : undefined
                          }
                        >
                          <CellBox
                            filled={filled}
                            employeeName={extra.employee}
                            dirty={dirty}
                            editable={editable}
                            clearLabel={`Quitar ${EXTRA_LABELS[extraType]} ${extra.employee ?? ""}`}
                            onClear={
                              filled && onClearExtra
                                ? () => onClearExtra(d.date, extraType)
                                : undefined
                            }
                          />
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
