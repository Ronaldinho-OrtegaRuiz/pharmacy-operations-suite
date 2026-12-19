import { readSelectedDrogueriaId } from "@/lib/drogueria-preference";

/** Evento interno: llegó un pago nuevo y Pagos QR puede recargar la tabla. */
export const QR_NEW_PAYMENT_EVENT = "qr-new-payment";

export type LiveQrPayment = {
  value?: string | null;
  drogueria_id?: number | null;
};

/** Lee un frame del WebSocket. `null` si no es un `new_payment` usable. */
export function parseLiveQrPaymentMessage(raw: string): LiveQrPayment | null {
  try {
    const data = JSON.parse(raw) as {
      type?: string;
      payment?: LiveQrPayment | null;
    };
    if (
      data?.type !== "new_payment" ||
      !data.payment ||
      typeof data.payment !== "object"
    ) {
      return null;
    }
    return data.payment;
  } catch {
    return null;
  }
}

/** El anuncio solo corresponde a la droguería abierta ahora. */
export function livePaymentMatchesSelectedDrogueria(
  payment: LiveQrPayment,
  selectedId: number = readSelectedDrogueriaId()
): boolean {
  return (
    typeof payment.drogueria_id === "number" &&
    payment.drogueria_id === selectedId
  );
}

export function notifyQrPaymentTable(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(QR_NEW_PAYMENT_EVENT));
}
