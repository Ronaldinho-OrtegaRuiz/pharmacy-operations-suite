/**
 * Anuncio hablado de un pago QR (Web Speech API).
 * El chime sigue en qr-payment-sound.ts; aquí solo monto → palabras + TTS.
 */

import { parseMoneyFromApi } from "@/lib/money-format";

const UNITS = [
  "cero",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
  "diez",
  "once",
  "doce",
  "trece",
  "catorce",
  "quince",
  "dieciséis",
  "diecisiete",
  "dieciocho",
  "diecinueve",
] as const;

const TENS = [
  "",
  "",
  "veinte",
  "treinta",
  "cuarenta",
  "cincuenta",
  "sesenta",
  "setenta",
  "ochenta",
  "noventa",
] as const;

const HUNDREDS = [
  "",
  "ciento",
  "doscientos",
  "trescientos",
  "cuatrocientos",
  "quinientos",
  "seiscientos",
  "setecientos",
  "ochocientos",
  "novecientos",
] as const;

function underHundred(n: number): string {
  if (n < 20) return UNITS[n]!;
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (u === 0) return TENS[t]!;
  if (t === 2) return `veinti${UNITS[u]}`;
  return `${TENS[t]} y ${UNITS[u]}`;
}

function underThousand(n: number): string {
  if (n < 100) return underHundred(n);
  if (n === 100) return "cien";
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (rest === 0) return HUNDREDS[h]!;
  return `${HUNDREDS[h]} ${underHundred(rest)}`;
}

/** Entero no negativo → palabras (español Colombia / Latinoamérica). */
export function integerToSpanishWords(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "";
  const whole = Math.floor(n);
  if (whole === 0) return "cero";
  if (whole >= 1_000_000_000_000) return String(whole);

  const parts: string[] = [];
  let rem = whole;

  const billions = Math.floor(rem / 1_000_000_000);
  if (billions > 0) {
    parts.push(
      billions === 1
        ? "mil millones"
        : `${underThousand(billions)} mil millones`
    );
    rem %= 1_000_000_000;
  }

  const millions = Math.floor(rem / 1_000_000);
  if (millions > 0) {
    parts.push(
      millions === 1 ? "un millón" : `${underThousand(millions)} millones`
    );
    rem %= 1_000_000;
  }

  const thousands = Math.floor(rem / 1000);
  if (thousands > 0) {
    if (thousands === 1) {
      parts.push("mil");
    } else {
      let th = underThousand(thousands);
      // uno → un / veintiún antes de «mil»
      if (th.endsWith("veintiuno")) th = th.replace(/veintiuno$/, "veintiún");
      else if (th.endsWith("uno")) th = th.replace(/uno$/, "un");
      parts.push(`${th} mil`);
    }
    rem %= 1000;
  }

  if (rem > 0) {
    parts.push(underThousand(rem));
  }

  return parts.join(" ").replace(/\s+/g, " ").trim();
}

/** "50000.00" / "15.900,00" → palabras del entero en pesos (sin “pesos”). */
export function amountToSpanishWords(raw: string | null | undefined): string {
  if (raw == null || raw === "") return "";
  const n = parseMoneyFromApi(raw);
  if (!Number.isFinite(n) || n < 0) return "";
  return integerToSpanishWords(Math.round(n));
}

function pickSpanishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  const byLang = (prefix: string) =>
    voices.find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(prefix));

  return (
    byLang("es-co") ??
    byLang("es-mx") ??
    byLang("es-us") ??
    byLang("es-") ??
    voices.find((v) => /spanish|español/i.test(v.name)) ??
    null
  );
}

/** Precarga voces (algunos navegadores las cargan async). */
export function unlockPaymentVoice(): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  void window.speechSynthesis.getVoices();
  const onVoices = () => {
    window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
  };
  window.speechSynthesis.addEventListener("voiceschanged", onVoices);
  // Frase muda corta ayuda a “despertar” TTS tras un gesto de usuario.
  try {
    const warm = new SpeechSynthesisUtterance(" ");
    warm.volume = 0;
    warm.rate = 2;
    window.speechSynthesis.speak(warm);
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

/**
 * Dice «Llegó un pago de …» con la voz del sistema (es-CO → es-MX → cualquier es).
 * Llamar después del chime (o en paralelo con un pequeño delay).
 */
export function speakPaymentArrival(valueRaw: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const words = amountToSpanishWords(valueRaw);
  if (!words) return;

  const text = `Llegó un pago de ${words} pesos.`;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "es-CO";
  utter.rate = 1;
  utter.pitch = 1;
  utter.volume = 1;
  const voice = pickSpanishVoice();
  if (voice) {
    utter.voice = voice;
    utter.lang = voice.lang || "es-CO";
  }

  try {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  } catch {
    // Autoplay / permiso TTS bloqueado
  }
}
