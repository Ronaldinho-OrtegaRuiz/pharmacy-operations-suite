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

export function formatShiftExtreme(ex: ShiftExtreme | undefined): string {
  if (!ex) return "—";
  return `${shiftCoverageLabel(ex.shift_no)} · ${moneyFromApi(ex.value)}`;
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
  return `Extra T2: ${staffFrom(extraT2)} · Extra T3: ${staffFrom(extraT3)}`;
}

/** Etiquetas de cobertura (UI de desglose; la leyenda del gráfico sigue en Turno N). */
export function shiftCoverageLabel(shiftNo: number): string {
  switch (shiftNo) {
    case 1:
      return "Madrugada";
    case 2:
      return "El principal";
    case 3:
      return "T3";
    default:
      return `T${shiftNo}`;
  }
}

/** Extra solo del turno correspondiente: Extra T2 → El principal; Extra T3 → T3. */
export function extraLineForShift(
  shiftNo: number,
  extraT2: SalesStaff | null | undefined,
  extraT3: SalesStaff | null | undefined
): string | null {
  if (shiftNo === 2 && extraT2) {
    return `Extra T2: ${staffFrom(extraT2)}`;
  }
  if (shiftNo === 3 && extraT3) {
    return `Extra T3: ${staffFrom(extraT3)}`;
  }
  return null;
}

export function formatShiftDayExtreme(ex: ShiftDayExtreme | undefined): string {
  if (!ex) return "—";
  const who = staffLabel(ex.employee, ex.employee_id);
  return `${shiftCoverageLabel(ex.shift_no)} · ${formatYmdShort(ex.date)} · ${who} · ${moneyFromApi(ex.value)}`;
}

export function formatSalesShiftDay(day: SalesShiftDay | undefined): string {
  if (!day) return "—";
  const who = staffLabel(day.employee, day.employee_id);
  return `${formatYmdShort(day.date)} · ${who} · ${moneyFromApi(day.value)}`;
}
