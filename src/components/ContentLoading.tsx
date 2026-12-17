"use client";

/** Spinner de carga para el área de contenido (no tapa sidebar ni filtros fijos). */
export default function ContentLoading({
  label = "Cargando…",
}: {
  label?: string;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-16"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span
        className="h-9 w-9 animate-spin rounded-full border-[2.5px] border-solid"
        style={{
          borderColor: "var(--primary-200)",
          borderTopColor: "var(--primary-600)",
        }}
        aria-hidden
      />
      <p className="text-sm font-medium" style={{ color: "var(--primary-700)" }}>
        {label}
      </p>
    </div>
  );
}
