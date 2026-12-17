/** Chime (opción 4: Do–Mi–Sol) al llegar un pago QR por WebSocket. */

import { speakPaymentArrival, unlockPaymentVoice } from "@/lib/payment-voice";

const CHIME_SRC = "/sounds/chime.wav";

let audio: HTMLAudioElement | null = null;
let unlocked = false;

function getAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!audio) {
    audio = new Audio(CHIME_SRC);
    audio.preload = "auto";
  }
  return audio;
}

/** El navegador bloquea audio hasta un clic/tecla. Armar el elemento en ese gesto. */
export function unlockQrPaymentSound(): void {
  unlockPaymentVoice();
  if (unlocked) return;
  const el = getAudio();
  if (!el) return;
  const previous = el.volume;
  el.volume = 0;
  const playAttempt = el.play();
  if (!playAttempt) return;
  void playAttempt
    .then(() => {
      el.pause();
      el.currentTime = 0;
      el.volume = previous || 1;
      unlocked = true;
    })
    .catch(() => {
      el.volume = previous || 1;
    });
}

export function playQrPaymentSound(): void {
  const el = getAudio();
  if (!el) return;
  el.volume = 1;
  try {
    el.currentTime = 0;
  } catch {
    // ignore
  }
  void el.play().catch(() => {
    // Autoplay bloqueado hasta que haya un gesto en la página.
  });
}

/**
 * Chime + voz: «Llegó un pago de …» con `payment.value` del WebSocket.
 * Habla al terminar el chime (o tras un tope corto si `ended` no dispara).
 */
export function announceQrPayment(valueRaw: string): void {
  const el = getAudio();
  let spoken = false;
  const speakOnce = () => {
    if (spoken) return;
    spoken = true;
    speakPaymentArrival(valueRaw);
  };

  if (el) {
    el.addEventListener("ended", speakOnce, { once: true });
    window.setTimeout(speakOnce, 1800);
  } else {
    speakOnce();
  }

  playQrPaymentSound();
}
