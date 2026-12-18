"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

/** Animaciones de entrada para gráficas (sin cambiar colores ni leyenda). */
const CHART_MOTION_CSS = `
@keyframes stats-bar-rise {
  from { transform: scaleY(0); opacity: 0.35; }
  to { transform: scaleY(1); opacity: 1; }
}
@keyframes stats-line-draw {
  from { stroke-dashoffset: 1400; opacity: 0.4; }
  to { stroke-dashoffset: 0; opacity: 1; }
}
@keyframes stats-point-in {
  from { opacity: 0; r: 0; }
  to { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .stats-chart-motion * {
    animation: none !important;
  }
}
`;

function ChartMotionStyles() {
  return <style>{CHART_MOTION_CSS}</style>;
}

const W = 720;
const H = 260;
const PAD_L = 36;
const PAD_R = 12;
const PAD_T = 16;
const PAD_B = 28;

/**
 * Monta la gráfica (y su animación) solo cuando ≥40% del bloque es visible.
 * Una sola vez; si el usuario prefiere menos movimiento, igual se muestra al cruzar el umbral.
 */
function useChartReveal(threshold = 0.4) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || ready) return;

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
          setReady(true);
          io.disconnect();
        }
      },
      { threshold: [0, threshold, 1] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready, threshold]);

  return { ref, ready };
}

function ChartReveal({
  children,
  className = "relative w-full min-w-0",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { ref, ready } = useChartReveal(0.4);

  return (
    <div ref={ref} className={className}>
      {ready ? (
        <div className="stats-chart-motion">{children}</div>
      ) : (
        <div
          className="w-full"
          style={{ aspectRatio: `${W} / ${H}` }}
          aria-hidden
        />
      )}
    </div>
  );
}

type TipViewport = {
  clientX: number;
  clientY: number;
  label: string;
};

/** Tooltip en viewport: no lo recorta el overflow del gráfico; arriba del cursor o abajo si no cabe. */
function ChartTooltipPortal({ tip }: { tip: TipViewport | null }) {
  if (!tip) return null;
  const pad = 10;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const showBelow = tip.clientY < 104;
  const showAboveForced = tip.clientY > vh - 72;
  const transform = showAboveForced
    ? `translate(-50%, calc(-100% - ${pad}px))`
    : showBelow
      ? `translate(-50%, ${pad}px)`
      : `translate(-50%, calc(-100% - ${pad}px))`;

  const node = (
    <div
      className="pointer-events-none max-w-[min(90vw,280px)] rounded-lg border px-2 py-1 text-xs font-semibold shadow-lg"
      style={{
        position: "fixed",
        left: tip.clientX,
        top: tip.clientY,
        zIndex: 500,
        borderColor: "var(--primary-200)",
        backgroundColor: "var(--background)",
        color: "var(--foreground)",
        transform,
        boxShadow:
          "0 8px 24px color-mix(in srgb, var(--foreground) 12%, transparent)",
      }}
    >
      {tip.label}
    </div>
  );

  return createPortal(node, document.body);
}

type LineProps = {
  labels: string[];
  counts: number[];
  formatPoint: (label: string, count: number) => string;
  axisLabel?: string;
  ariaLabel?: string;
};

export function PaymentsLineChart({
  labels,
  counts,
  formatPoint,
  axisLabel = "Período",
  ariaLabel = "Gráfica de cantidad por período",
}: LineProps) {
  const gid = useId();
  const [tip, setTip] = useState<TipViewport | null>(null);

  const n = labels.length;
  const maxC = Math.max(1, ...counts);
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const xAt = (i: number) =>
    n <= 1 ? PAD_L + innerW / 2 : PAD_L + (innerW * i) / (n - 1);
  const yAt = (c: number) => PAD_T + innerH - (innerH * c) / maxC;

  const points = counts.map((c, i) => ({
    x: xAt(i),
    y: yAt(c),
    c,
    label: labels[i] ?? String(i + 1),
  }));

  let pathD = "";
  if (points.length === 1) {
    const p = points[0]!;
    const seg = Math.min(48, innerW / 3);
    pathD = `M ${p.x - seg} ${p.y} L ${p.x + seg} ${p.y}`;
  } else {
    pathD = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
      .join(" ");
  }

  return (
    <ChartReveal>
      <ChartMotionStyles />
      <ChartTooltipPortal tip={tip} />
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full max-w-full"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id={`${gid}-lineFill`} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--primary-500)"
              stopOpacity="0.25"
            />
            <stop
              offset="100%"
              stopColor="var(--primary-500)"
              stopOpacity="0.02"
            />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = PAD_T + innerH * (1 - t);
          return (
            <line
              key={t}
              x1={PAD_L}
              y1={y}
              x2={PAD_L + innerW}
              y2={y}
              stroke="var(--primary-200)"
              strokeOpacity={0.85}
              strokeWidth={1}
            />
          );
        })}
        {points.length > 1 ? (
          <path
            d={`${pathD} L ${points[points.length - 1]!.x} ${PAD_T + innerH} L ${points[0]!.x} ${PAD_T + innerH} Z`}
            fill={`url(#${gid}-lineFill)`}
            stroke="none"
          />
        ) : points.length === 1 ? (
          <path
            d={`${pathD} L ${points[0]!.x + Math.min(40, innerW / 4)} ${PAD_T + innerH} L ${points[0]!.x - Math.min(40, innerW / 4)} ${PAD_T + innerH} Z`}
            fill={`url(#${gid}-lineFill)`}
            stroke="none"
          />
        ) : null}
        <path
          d={pathD}
          fill="none"
          stroke="var(--primary-600)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            strokeDasharray: 1400,
            strokeDashoffset: 0,
            animation: "stats-line-draw 0.9s ease-out both",
          }}
        />
        {points.map((p, idx) => (
          <circle
            key={p.label}
            cx={p.x}
            cy={p.y}
            r={p.c > 0 ? 5 : 3}
            fill={p.c > 0 ? "var(--primary-600)" : "var(--primary-200)"}
            stroke="var(--background)"
            strokeWidth={1.5}
            className="cursor-pointer"
            style={{
              animation: `stats-point-in 0.35s ease-out ${0.05 * idx + 0.35}s both`,
            }}
            onMouseEnter={(e) =>
              setTip({
                clientX: e.clientX,
                clientY: e.clientY,
                label: formatPoint(p.label, p.c),
              })
            }
            onMouseMove={(e) =>
              setTip({
                clientX: e.clientX,
                clientY: e.clientY,
                label: formatPoint(p.label, p.c),
              })
            }
            onMouseLeave={() => setTip(null)}
          />
        ))}
        <text
          x={PAD_L}
          y={H - 6}
          fontSize={11}
          fill="var(--foreground)"
          fillOpacity={0.85}
          fontWeight={600}
        >
          {axisLabel}
        </text>
      </svg>
    </ChartReveal>
  );
}

type BarProps = {
  labels: string[];
  values: number[];
  formatPoint: (label: string, value: number) => string;
  axisLabel?: string;
  ariaLabel?: string;
};

export function ValueBarChart({
  labels,
  values,
  formatPoint,
  axisLabel = "Período",
  ariaLabel = "Gráfica de valor por período",
}: BarProps) {
  const [tip, setTip] = useState<TipViewport | null>(null);

  const n = labels.length;
  const maxS = Math.max(1, ...values);
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;
  const gap = 1;
  const barW = n > 0 ? Math.max(2, (innerW - gap * (n - 1)) / n) : 0;

  return (
    <ChartReveal>
      <ChartMotionStyles />
      <ChartTooltipPortal tip={tip} />
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full max-w-full"
        role="img"
        aria-label={ariaLabel}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = PAD_T + innerH * (1 - t);
          return (
            <line
              key={t}
              x1={PAD_L}
              y1={y}
              x2={PAD_L + innerW}
              y2={y}
              stroke="var(--primary-200)"
              strokeOpacity={0.85}
              strokeWidth={1}
            />
          );
        })}
        {values.map((sum, i) => {
          const h = (innerH * sum) / maxS;
          const x = PAD_L + i * (barW + gap);
          const y = PAD_T + innerH - h;
          const label = labels[i] ?? String(i + 1);
          const barH = Math.max(h, sum > 0 ? 2 : 0);
          return (
            <rect
              key={label}
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx={2}
              fill={sum > 0 ? "var(--primary-500)" : "var(--primary-100)"}
              className="cursor-pointer"
              style={{
                transformOrigin: `${x + barW / 2}px ${PAD_T + innerH}px`,
                animation: `stats-bar-rise 0.45s ease-out ${Math.min(i * 0.02, 0.4)}s both`,
              }}
              onMouseEnter={(e) =>
                setTip({
                  clientX: e.clientX,
                  clientY: e.clientY,
                  label: formatPoint(label, sum),
                })
              }
              onMouseMove={(e) =>
                setTip({
                  clientX: e.clientX,
                  clientY: e.clientY,
                  label: formatPoint(label, sum),
                })
              }
              onMouseLeave={() => setTip(null)}
            />
          );
        })}
        <text
          x={PAD_L}
          y={H - 6}
          fontSize={11}
          fill="var(--foreground)"
          fillOpacity={0.85}
          fontWeight={600}
        >
          {axisLabel}
        </text>
      </svg>
    </ChartReveal>
  );
}

const SHIFT_FILLS = [
  "var(--primary-700)",
  "var(--primary-500)",
  "var(--primary-600)",
  "var(--primary-400)",
  "var(--primary-200)",
  "var(--primary-100)",
] as const;

export type StackedDayBar = {
  label: string;
  total: number;
  shifts: { shift_no: number; amount: number | null }[];
};

type StackedProps = {
  days: StackedDayBar[];
  shiftCount: number;
  formatDayLabel: (label: string) => string;
  formatMoney: (n: number) => string;
  axisLabel?: string;
  ariaLabel?: string;
};

/** Barras apiladas: un segmento por turno; hover = valor del turno + total del día. */
export function StackedShiftBarChart({
  days,
  shiftCount,
  formatDayLabel,
  formatMoney,
  axisLabel = "Día del mes",
  ariaLabel = "Gráfica de ventas por turno apiladas",
}: StackedProps) {
  const [tip, setTip] = useState<TipViewport | null>(null);

  const n = days.length;
  const totals = days.map((d) => Math.max(0, d.total));
  const maxS = Math.max(1, ...totals);
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;
  const gap = 1;
  const barW = n > 0 ? Math.max(2, (innerW - gap * (n - 1)) / n) : 0;

  return (
    <ChartReveal>
      <ChartMotionStyles />
      <ChartTooltipPortal tip={tip} />
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full max-w-full"
        role="img"
        aria-label={ariaLabel}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = PAD_T + innerH * (1 - t);
          return (
            <line
              key={t}
              x1={PAD_L}
              y1={y}
              x2={PAD_L + innerW}
              y2={y}
              stroke="var(--primary-200)"
              strokeOpacity={0.85}
              strokeWidth={1}
            />
          );
        })}
        {days.map((day, i) => {
          const x = PAD_L + i * (barW + gap);
          let yBottom = PAD_T + innerH;
          const segments: {
            shift_no: number;
            amount: number;
            y: number;
            h: number;
            fill: string;
          }[] = [];

          for (let s = 1; s <= shiftCount; s++) {
            const sh = day.shifts.find((x) => x.shift_no === s);
            const amount = sh?.amount != null && sh.amount > 0 ? sh.amount : 0;
            if (amount <= 0) continue;
            const h = (innerH * amount) / maxS;
            const y = yBottom - h;
            segments.push({
              shift_no: s,
              amount,
              y,
              h: Math.max(h, 2),
              fill: SHIFT_FILLS[(s - 1) % SHIFT_FILLS.length]!,
            });
            yBottom = y;
          }

          if (segments.length === 0) {
            return (
              <rect
                key={day.label}
                x={x}
                y={PAD_T + innerH - 2}
                width={barW}
                height={2}
                rx={1}
                fill="var(--primary-100)"
              />
            );
          }

          return (
            <g key={day.label}>
              {segments.map((seg) => (
                <rect
                  key={`${day.label}-t${seg.shift_no}`}
                  x={x}
                  y={seg.y}
                  width={barW}
                  height={seg.h}
                  fill={seg.fill}
                  className="cursor-pointer"
                  style={{
                    transformOrigin: `${x + barW / 2}px ${PAD_T + innerH}px`,
                    animation: `stats-bar-rise 0.5s ease-out ${Math.min(i * 0.025, 0.45)}s both`,
                  }}
                  onMouseEnter={(e) =>
                    setTip({
                      clientX: e.clientX,
                      clientY: e.clientY,
                      label: `${formatDayLabel(day.label)} · Turno ${seg.shift_no}: ${formatMoney(seg.amount)} · Total día: ${formatMoney(day.total)}`,
                    })
                  }
                  onMouseMove={(e) =>
                    setTip({
                      clientX: e.clientX,
                      clientY: e.clientY,
                      label: `${formatDayLabel(day.label)} · Turno ${seg.shift_no}: ${formatMoney(seg.amount)} · Total día: ${formatMoney(day.total)}`,
                    })
                  }
                  onMouseLeave={() => setTip(null)}
                />
              ))}
            </g>
          );
        })}
        <text
          x={PAD_L}
          y={H - 6}
          fontSize={11}
          fill="var(--foreground)"
          fillOpacity={0.85}
          fontWeight={600}
        >
          {axisLabel}
        </text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-3 px-1">
        {Array.from({ length: shiftCount }, (_, i) => (
          <span
            key={i + 1}
            className="inline-flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: "var(--primary-800)" }}
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{
                backgroundColor: SHIFT_FILLS[i % SHIFT_FILLS.length],
              }}
              aria-hidden
            />
            Turno {i + 1}
          </span>
        ))}
      </div>
    </ChartReveal>
  );
}
