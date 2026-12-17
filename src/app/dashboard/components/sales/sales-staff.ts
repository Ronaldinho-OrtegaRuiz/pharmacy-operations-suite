import {
  DROGUERIA_RICKY_ID,
  DROGUERIA_YESSI_ID,
} from "@/lib/drogueria-preference";
import type { ScheduleDay, ScheduleRange } from "@/lib/schedule";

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

/**
 * Horario → turnos de caja cuando el API no manda sales_shifts.
 * Yessi: T1 6:30-2 = caja T2, T2 2-10 = caja T3, T3 10-6:30 = caja T4+T1.
 * Ricky: 1:1.
 */
function fallbackScheduleShiftNo(
  drogueriaId: number,
  cajaShiftNo: number,
  scheduleCount: number
): number | null {
  if (scheduleCount <= 0) return null;
  if (drogueriaId === DROGUERIA_YESSI_ID && scheduleCount === 3) {
    if (cajaShiftNo === 1 || cajaShiftNo === 4) return 3;
    if (cajaShiftNo === 2) return 1;
    if (cajaShiftNo === 3) return 2;
    return null;
  }
  if (drogueriaId === DROGUERIA_RICKY_ID || cajaShiftNo <= scheduleCount) {
    return cajaShiftNo <= scheduleCount ? cajaShiftNo : null;
  }
  return null;
}

/** Quién cubrió un turno de caja según el horario del día. */
export function cajaShiftStaff(
  day: ScheduleDay | undefined,
  cajaShiftNo: number,
  drogueriaId: number,
  scheduleCount: number
): string {
  if (!day) return "Sin asignar";
  const bySales = day.shifts.find((s) => s.sales_shifts.includes(cajaShiftNo));
  if (bySales) return staffLabel(bySales.employee, bySales.employee_id);
  const mapped = fallbackScheduleShiftNo(
    drogueriaId,
    cajaShiftNo,
    scheduleCount || day.shifts.length
  );
  if (mapped != null) {
    const byNo = day.shifts.find((s) => s.shift_no === mapped);
    if (byNo) return staffLabel(byNo.employee, byNo.employee_id);
  }
  return "Sin asignar";
}

export function extrasForDay(day: ScheduleDay | undefined): {
  extraT2: string;
  extraT3: string;
} | null {
  if (!day) return null;
  return {
    extraT2: staffLabel(day.extra_t2.employee, day.extra_t2.employee_id),
    extraT3: staffLabel(day.extra_t3.employee, day.extra_t3.employee_id),
  };
}

export function scheduleDayMap(
  schedule: ScheduleRange | null
): Map<string, ScheduleDay> {
  return new Map((schedule?.days ?? []).map((d) => [d.date, d]));
}
