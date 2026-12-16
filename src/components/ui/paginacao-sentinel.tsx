import type { RefObject } from "react";

interface PaginacaoSentinelProps {
  sentinelRef: RefObject<HTMLDivElement | null>;
  visiveis: number;
  total: number;
  onCarregarMais: () => void;
  compacto?: boolean;
}

export default function PaginacaoSentinel({
  sentinelRef,
  visiveis,
  total,
  onCarregarMais,
  compacto = false,
}: PaginacaoSentinelProps) {
  const restantes = Math.max(0, total - visiveis);
  if (restantes === 0) return null;

  return (
    <div
      ref={sentinelRef}
      className={
        compacto
          ? "flex flex-col items-center justify-center gap-1 py-3 px-2 text-center"
          : "col-span-full flex flex-col items-center justify-center gap-2 py-6 text-center"
      }
    >
      <span className="font-special text-xs uppercase tracking-wider text-black/60 dark:text-zinc-400">
        Mostrando {visiveis} de {total}
      </span>
      <button
        type="button"
        onClick={onCarregarMais}
        className="cursor-pointer border border-dashed border-black/40 bg-black/5 px-3 py-1 font-special text-xs uppercase tracking-wider text-black/80 transition-colors hover:bg-black/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500/60"
      >
        Carregar mais ({restantes})
      </button>
    </div>
  );
}
