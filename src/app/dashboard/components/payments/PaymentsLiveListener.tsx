"use client";

import { getToken } from "@/lib/auth-storage";
import { getPaymentsWebSocketUrl } from "@/lib/payments";
import {
  livePaymentMatchesSelectedDrogueria,
  notifyQrPaymentTable,
  parseLiveQrPaymentMessage,
} from "@/lib/payments-live";
import {
  announceQrPayment,
  playQrPaymentSound,
  unlockQrPaymentSound,
} from "@/lib/qr-payment-sound";
import { useEffect } from "react";

const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 15000;
/** Cierre del backend cuando el token no vale. */
const WS_POLICY_VIOLATION = 1008;

/**
 * Mantiene el WebSocket de pagos mientras el dashboard está abierto
 * y anuncia solo los de la droguería seleccionada.
 */
export default function PaymentsLiveListener() {
  useEffect(() => {
    const onGesture = () => unlockQrPaymentSound();
    window.addEventListener("pointerdown", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture);
    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    let stopped = false;
    let socket: WebSocket | null = null;
    let retry = 0;
    let timer: number | undefined;

    const scheduleReconnect = () => {
      if (stopped) return;
      const delay = Math.min(
        RECONNECT_MAX_MS,
        RECONNECT_BASE_MS * 2 ** retry
      );
      retry += 1;
      timer = window.setTimeout(connect, delay);
    };

    const connect = () => {
      if (stopped) return;
      try {
        socket = new WebSocket(getPaymentsWebSocketUrl(token));
      } catch {
        scheduleReconnect();
        return;
      }

      socket.onopen = () => {
        retry = 0;
      };

      socket.onmessage = (ev) => {
        const payment = parseLiveQrPaymentMessage(String(ev.data));
        if (!payment) return;

        notifyQrPaymentTable();

        if (!livePaymentMatchesSelectedDrogueria(payment)) return;

        const valueRaw =
          typeof payment.value === "string" ? payment.value.trim() : "";
        if (valueRaw) {
          announceQrPayment(valueRaw);
        } else {
          playQrPaymentSound();
        }
      };

      socket.onclose = (ev) => {
        socket = null;
        if (stopped || ev.code === WS_POLICY_VIOLATION) return;
        scheduleReconnect();
      };
    };

    connect();

    return () => {
      stopped = true;
      if (timer !== undefined) window.clearTimeout(timer);
      socket?.close();
    };
  }, []);

  return null;
}
