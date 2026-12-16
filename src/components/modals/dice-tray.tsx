import { createPortal } from "react-dom";
import { ChevronDown, Dices, RotateCcw, Trash2, X } from "lucide-react";
import FolderDiv from "@/components/ui/folder-div";
import { Button } from "@/components/ui/button";
import { useDiceTray } from "@/stores/use-dice-tray";
import { cn } from "@/lib/utils";

export default function DiceTray() {
    const aberto = useDiceTray((s) => s.aberto);
    const historico_aberto = useDiceTray((s) => s.historicoAberto);
    const historico = useDiceTray((s) => s.historico);
    const rerolar = useDiceTray((s) => s.rerolar);
    const alternarHistorico = useDiceTray((s) => s.alternarHistorico);
    const limparHistorico = useDiceTray((s) => s.limparHistorico);
    const fechar = useDiceTray((s) => s.fechar);

    const ultima = historico[0];

    if (typeof document === "undefined" || !aberto || !ultima) return null;

    const estilo_destaque = ultima.critico
        ? "ring-2 ring-amber-600/80 dark:ring-amber-400/70"
        : ultima.desastre
          ? "ring-2 ring-red-700/80 dark:ring-red-500/70"
          : "";

    return createPortal(
        <div className="fixed -bottom-14 right-4 z-75 w-[min(22rem,calc(100vw-2rem))] print:hidden animate-in slide-in-from-bottom fade-in duration-300 ease-out">
            <FolderDiv className={cn("p-2! sm:p-4! lg:p-4!", estilo_destaque)}>
                <div className="space-y-2.5 pb-10!">
                {/* Cabeçalho */}
                <div className="flex items-start justify-between gap-2 border-b border-dashed border-gray-400 pb-1.5">
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <Dices className="size-3.5 text-gray-700 dark:text-emerald-400 shrink-0" />
                            <span className="font-special text-xs uppercase font-bold text-gray-900 dark:text-zinc-100 truncate">
                                {ultima.label || "Rolagem rápida"}
                            </span>
                            {ultima.critico && (
                                <span className="bg-amber-600 text-white px-1 py-px font-special text-[9px] uppercase shrink-0">
                                    Crítico!
                                </span>
                            )}
                            {ultima.desastre && (
                                <span className="bg-red-700 text-white px-1 py-px font-special text-[9px] uppercase shrink-0">
                                    Desastre
                                </span>
                            )}
                        </div>
                        {ultima.origem && (
                            <p className="text-[11px] text-gray-600 dark:text-zinc-400 truncate mt-0.5">
                                {ultima.origem}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                        <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => rerolar(ultima)}
                            title={`Rolar ${ultima.formula} novamente`}
                            aria-label="Rolar novamente"
                        >
                            <RotateCcw className="size-3.5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={fechar}
                            title="Fechar"
                            aria-label="Fechar"
                        >
                            <X className="size-3.5" />
                        </Button>
                    </div>
                </div>

                {/* Resultado em destaque */}
                <div className="flex items-center gap-3">
                    <div
                        className={cn(
                            "min-w-14 border px-2 py-1.5 text-center font-special text-3xl font-bold leading-none",
                            ultima.critico
                                ? "border-amber-600 bg-amber-400/25 text-amber-950 dark:text-amber-200"
                                : ultima.desastre
                                  ? "border-red-600 bg-red-500/20 text-red-900 dark:text-red-300"
                                  : "border-gray-800 bg-white/80 text-gray-950 dark:border-zinc-600 dark:bg-[#121514] dark:text-emerald-300"
                        )}
                    >
                        {ultima.total}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                        <span className="block font-mono text-[11px] font-bold text-gray-700 dark:text-zinc-300 truncate">
                            {ultima.formula}
                        </span>

                        <div className="flex flex-wrap items-center gap-1">
                            {ultima.d20s.map((d, i) => (
                                <span
                                    key={`d20-${i}`}
                                    title={d.mantido ? "d20 mantido" : "d20 descartado"}
                                    className={cn(
                                        "border px-1 py-px font-mono text-[10px]",
                                        d.mantido
                                            ? "border-emerald-600 bg-emerald-600/15 font-bold text-emerald-900 dark:text-emerald-300"
                                            : "border-gray-400 bg-black/5 text-gray-400 line-through opacity-60 dark:border-zinc-700"
                                    )}
                                >
                                    d20:{d.valor}
                                </span>
                            ))}

                            {ultima.outrosDados.map((d, i) => (
                                <span
                                    key={`o-${i}`}
                                    className="border border-sky-600/60 bg-sky-600/10 px-1 py-px font-mono text-[10px] text-sky-900 dark:text-sky-300"
                                >
                                    {d.dado}:{d.valor}
                                </span>
                            ))}

                            {ultima.modificador !== 0 && (
                                <span
                                    className={cn(
                                        "border px-1 py-px font-mono text-[10px] font-bold",
                                        ultima.modificador > 0
                                            ? "border-emerald-600/50 text-emerald-700 dark:text-emerald-300"
                                            : "border-red-600/50 text-red-700 dark:text-red-300"
                                    )}
                                >
                                    {ultima.modificador > 0
                                        ? `+${ultima.modificador}`
                                        : ultima.modificador}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Rodapé / Histórico expansível */}
                {historico.length > 1 && (
                    <div className="border-t border-dashed border-gray-400 pt-1.5">
                        <div className="flex items-center justify-between">
                            <button
                                type="button"
                                onClick={alternarHistorico}
                                className="flex items-center gap-1 font-special text-[11px] uppercase text-gray-700 hover:text-gray-950 dark:text-zinc-300 dark:hover:text-zinc-100 cursor-pointer"
                            >
                                <span>Histórico ({historico.length - 1})</span>
                                <ChevronDown
                                    className={cn(
                                        "size-3 transition-transform",
                                        historico_aberto && "rotate-180"
                                    )}
                                />
                            </button>

                            <button
                                type="button"
                                onClick={limparHistorico}
                                className="flex items-center gap-1 text-[10px] font-special uppercase text-gray-500 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                                title="Limpar histórico"
                            >
                                <Trash2 className="size-3" />
                                Limpar
                            </button>
                        </div>

                        {historico_aberto && (
                            <ul className="mt-1.5 max-h-36 overflow-y-auto space-y-1 pr-0.5 scrollbar-thin">
                                {historico.slice(1).map((r) => (
                                    <li
                                        key={r.id}
                                        className="flex items-center justify-between gap-2 border-b border-black/10 py-0.5 text-[11px] dark:border-zinc-800"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => rerolar(r)}
                                            title="Clique para rolar novamente"
                                            className="min-w-0 flex-1 truncate text-left text-gray-700 hover:text-gray-950 dark:text-zinc-300 dark:hover:text-zinc-100 cursor-pointer"
                                        >
                                            <span className="font-mono font-bold">{r.formula}</span>
                                            {r.label && (
                                                <span className="ml-1 text-gray-500">• {r.label}</span>
                                            )}
                                        </button>
                                        <strong className="shrink-0 font-special text-sm text-gray-900 dark:text-emerald-300">
                                            {r.total}
                                        </strong>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
                </div>
            </FolderDiv>
        </div>,
        document.body
    );
}
