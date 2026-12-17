import { formatValorCOPTable } from "@/lib/money-format";
import type {
  ExtremeDay,
  ExtremeMonth,
  SalesShiftDay,
  SalesStaff,
  ShiftDayExtreme,
  ShiftExtreme,
} from "@/lib/stats";

export const MONTH_NAMES_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

export function moneyFromApi(raw: string | null | undefined): string {
  if (raw == null || raw === "") return "—";
  return formatValorCOPTable(raw);
}

/** Sin venta: vacío, no cero. */
export function moneyOrEmpty(raw: string | null | undefined): string {
  if (raw == null || raw === "") return "—";
  return formatValorCOPTable(raw);
}

export function formatPct(raw: string | null | undefined): string {
  if (raw == null || raw === "") return "—";
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toLocaleString("es-CO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

/** Porcentaje de participación (sin signo +/−). */
export function formatSharePct(raw: string | null | undefined): string {
  if (raw == null || raw === "") return "—";
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n)) return "—";
  return `${n.toLocaleString("es-CO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

export function formatYmdDisplay(ymd: string): string {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return ymd;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function formatYmdShort(ymd: string): string {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return ymd;
  return `${m[3]}/${m[2]}`;
}

export function formatExtremeDay(day: ExtremeDay): string {
  if (!day) return "—";
  return `${formatYmdShort(day.date)} (${moneyFromApi(day.value)})`;
}

export function formatExtremeMonth(ex: ExtremeMonth): string {
  if (!ex) return "—";
  const name = MONTH_NAMES_ES[ex.month - 1] ?? `Mes ${ex.month}`;
  return `${name} (${moneyFromApi(ex.value)})`;
}

/**
 * Etiquetas de cobertura en UI.
 * Yessi (4 slots de caja): Madrugada 12–6:30, Mañana 6:30–2 (T1), Tarde 2–10 (T2), 10–12 (T3).
 * Ricky (2 slots): Mañana / Tarde.
 */
export function shiftCoverageLabel(
  shiftNo: number,
  shiftCount = 4
): string {
  if (shiftCount <= 2) {
    if (shiftNo === 1) return "Mañana";
    if (shiftNo === 2) return "Tarde";
    return `T${shiftNo}`;
  }
  switch (shiftNo) {
    case 1:
      return "Madrugada";
    case 2:
      return "Mañana";
    case 3:
      return "Tarde";
    case 4:
      return "10–12";
    default:
      return `T${shiftNo}`;
  }
}

/** Horario corto junto al nombre del bloque. */
export function shiftHoursShort(
  shiftNo: number,
  shiftCount = 4
): string | null {
  if (shiftCount <= 2) {
    if (shiftNo === 1) return "6:30–2";
    if (shiftNo === 2) return "2–10";
    return null;
  }
  switch (shiftNo) {
    case 1:
      return "12–6:30";
    case 2:
      return "6:30–2";
    case 3:
      return "2–10";
    case 4:
      return "10–12";
    default:
      return null;
  }
}

export function formatShiftExtreme(
  ex: ShiftExtreme | undefined,
  shiftCount = 4
): string {
  if (!ex) return "—";
  return `${shiftCoverageLabel(ex.shift_no, shiftCount)} · ${moneyFromApi(ex.value)}`;
}

export function staffLabel(
  employee: string | null | undefined,
  employeeId?: number | null
): string {
  if (
    employeeId == null ||
    employee == null ||
    employee.trim() === "" ||
    employee === "NO_ASIGNADO"
  ) {
    return "Sin asignar";
  }
  return employee;
}

export function staffFrom(staff: SalesStaff | null | undefined): string {
  if (!staff) return "Sin asignar";
  return staffLabel(staff.employee, staff.employee_id);
}

export function extrasLine(
  extraT2: SalesStaff | null | undefined,
  extraT3: SalesStaff | null | undefined
): string | null {
  if (!extraT2 && !extraT3) return null;
  return `Acompañante T2: ${staffFrom(extraT2)} · Acompañante T3: ${staffFrom(extraT3)}`;
}

/**
 * Acompañantes solo en el bloque de caja del turno lógico:
 * T2 → Tarde (slot 3 en Yessi / slot 2 en Ricky);
 * T3 → 10–12 (slot 4 en Yessi). Madrugada y Mañana sin acompañante.
 */
export function extraLineForShift(
  shiftNo: number,
  extraT2: SalesStaff | null | undefined,
  extraT3: SalesStaff | null | undefined,
  shiftCount = 4
): string | null {
  if (shiftCount <= 2) {
    if (shiftNo === 2 && extraT2) {
      return `Acompañante T2: ${staffFrom(extraT2)}`;
    }
    return null;
  }
  if (shiftNo === 3 && extraT2) {
    return `Acompañante T2: ${staffFrom(extraT2)}`;
  }
  if (shiftNo === 4 && extraT3) {
    return `Acompañante T3: ${staffFrom(extraT3)}`;
  }
  return null;
}

export function formatShiftDayExtreme(
  ex: ShiftDayExtreme | undefined,
  shiftCount = 4
): string {
  if (!ex) return "—";
  const who = staffLabel(ex.employee, ex.employee_id);
  return `${shiftCoverageLabel(ex.shift_no, shiftCount)} · ${formatYmdShort(ex.date)} · ${who} · ${moneyFromApi(ex.value)}`;
}

export function formatSalesShiftDay(day: SalesShiftDay | undefined): string {
  if (!day) return "—";
  const who = staffLabel(day.employee, day.employee_id);
  return `${formatYmdShort(day.date)} · ${who} · ${moneyFromApi(day.value)}`;
}
