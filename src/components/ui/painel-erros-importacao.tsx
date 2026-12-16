import { useState } from "react";
import { AlertTriangle, ChevronDown, X } from "lucide-react";
import type { ErroImportacaoDetalhe } from "@/context/data-context";
import { cn } from "@/lib/utils";

const MAX_ERROS_VISIVEIS = 40;

interface PainelErrosImportacaoProps {
    erros: ErroImportacaoDetalhe[];
    onFechar: () => void;
}

export default function PainelErrosImportacao({ erros, onFechar }: PainelErrosImportacaoProps) {
    const [expandido, setExpandido] = useState(true);
    if (erros.length === 0) return null;

    return (
        <div className="mt-2 border border-amber-600/60 bg-amber-50/80 dark:bg-amber-950/30 p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={() => setExpandido((atual) => !atual)}
                    className="flex items-center gap-1.5 font-special uppercase text-amber-900 dark:text-amber-300 cursor-pointer"
                >
                    <AlertTriangle className="size-3.5 shrink-0" />
                    <span>{erros.length} item(ns) com erro de validação</span>
                    <ChevronDown
                        className={cn("size-3.5 transition-transform", expandido && "rotate-180")}
                    />
                </button>
                <button
                    type="button"
                    onClick={onFechar}
                    aria-label="Ocultar relatório de erros"
                    className="text-amber-800/70 hover:text-amber-950 dark:text-amber-300 cursor-pointer"
                    title="Ocultar relatório"
                >
                    <X className="size-3.5" />
                </button>
            </div>

            {expandido && (
                <ul className="mt-2 max-h-48 overflow-y-auto space-y-1.5 border-t border-dashed border-amber-500/40 pt-2">
                    {erros.slice(0, MAX_ERROS_VISIVEIS).map((erro, indice) => (
                        <li
                            key={`${erro.arquivo}-${erro.categoria}-${erro.indice}-${indice}`}
                            className="bg-white/70 dark:bg-black/30 border border-amber-400/40 px-2 py-1"
                        >
                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-bold text-gray-900 dark:text-zinc-100">
                                <span>{erro.arquivo}</span>
                                <span className="uppercase text-amber-800 dark:text-amber-400">
                                    [{erro.categoria}]
                                </span>
                                {erro.indice > 0 && <span>#{erro.indice}</span>}
                                {erro.nome && <span className="italic">"{erro.nome}"</span>}
                            </div>
                            <p className="text-[11px] text-gray-700 dark:text-zinc-300 mt-0.5">
                                {erro.erros.join(" • ")}
                            </p>
                        </li>
                    ))}
                    {erros.length > MAX_ERROS_VISIVEIS && (
                        <li className="text-[11px] italic text-amber-800 dark:text-amber-300">
                            ... e mais {erros.length - MAX_ERROS_VISIVEIS} erro(s).
                        </li>
                    )}
                </ul>
            )}
        </div>
    );
}
