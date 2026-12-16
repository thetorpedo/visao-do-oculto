import { useState } from "react";
import { ChevronDown } from "lucide-react";
import PaperDiv from "@/components/ui/paper-div";
import ItemCard from "@/components/ui/item-card";
import type { Categoria } from "@/context/data-context";
import type { Equipamento, Origem, Poder, Ritual, Trilha } from "@/lib/schemas";
import { corElemento, estiloBadgeTipo } from "@/utils/badge-utils";
import { cn } from "@/lib/utils";

export type CategoriaLista = Extract<
    Categoria,
    "poderes" | "rituais" | "equipamentos" | "origens" | "trilhas"
>;

interface CompactListViewProps<T extends { id: string; nome: string }> {
    itens: readonly T[];
    categoria: CategoriaLista;
}

const CABECALHOS: Record<CategoriaLista, { grid: string; colunas: { label: string; cls?: string }[] }> = {
    poderes: {
        grid: "grid-cols-[minmax(0,1fr)_7rem_1rem] sm:grid-cols-[minmax(0,1.6fr)_8.5rem_7.5rem_1rem] md:grid-cols-[minmax(0,1.6fr)_9rem_8rem_5.5rem_1rem]",
        colunas: [
            { label: "Nome" },
            { label: "Tipo" },
            { label: "Elem.", cls: "hidden sm:inline" },
            { label: "Fonte", cls: "hidden md:inline" },
            { label: "" },
        ],
    },
    rituais: {
        grid: "grid-cols-[minmax(0,1fr)_8.5rem_1rem] sm:grid-cols-[minmax(0,1.4fr)_12rem_7.5rem_1rem] md:grid-cols-[minmax(0,1.4fr)_12.5rem_8rem_5.5rem_1rem]",
        colunas: [
            { label: "Nome" },
            { label: "Elem. / Círc." },
            { label: "Execução", cls: "hidden sm:inline" },
            { label: "Fonte", cls: "hidden md:inline" },
            { label: "" },
        ],
    },
    equipamentos: {
        grid: "grid-cols-[minmax(0,1fr)_6.5rem_1rem] sm:grid-cols-[minmax(0,1.4fr)_7rem_7.5rem_1rem] md:grid-cols-[minmax(0,1.4fr)_8rem_7rem_7.5rem_1rem] lg:grid-cols-[minmax(0,1.4fr)_8.5rem_7rem_7.5rem_5.5rem_1rem]",
        colunas: [
            { label: "Nome" },
            { label: "Tipo", cls: "hidden md:inline" },
            { label: "Cat / Esp" },
            { label: "Dano", cls: "hidden sm:inline" },
            { label: "Fonte", cls: "hidden lg:inline" },
            { label: "" },
        ],
    },
    origens: {
        grid: "grid-cols-[minmax(0,1fr)_1rem] sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1.3fr)_1rem] md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.3fr)_5.5rem_1rem]",
        colunas: [
            { label: "Nome" },
            { label: "Perícias", cls: "hidden sm:inline" },
            { label: "Fonte", cls: "hidden md:inline" },
            { label: "" },
        ],
    },
    trilhas: {
        grid: "grid-cols-[minmax(0,1fr)_7.5rem_1rem] md:grid-cols-[minmax(0,1.7fr)_9rem_5.5rem_1rem]",
        colunas: [
            { label: "Nome" },
            { label: "Classe" },
            { label: "Fonte", cls: "hidden md:inline" },
            { label: "" },
        ],
    },
};

const TAG_LISTA_CLS = "inline-flex items-center max-w-full truncate text-[10px] font-daisy uppercase leading-none px-1.5 py-0.5 border";
const FONTE_LISTA_CLS = "inline-flex items-center max-w-full truncate font-mono text-[10px] leading-none border border-dashed border-gray-400/80 bg-white/70 px-1.5 py-0.5 text-gray-600";

function renderCelulasLinha(categoria: CategoriaLista, raw: Record<string, unknown>) {
    switch (categoria) {
        case "poderes": {
            const p = raw as unknown as Poder;
            return (
                <>
                    <span className="font-special text-sm leading-tight text-gray-950 dark:text-zinc-100 truncate min-w-0">
                        {p.nome}
                    </span>
                    <div className="flex items-center min-w-0">
                        <span className={`${TAG_LISTA_CLS} ${estiloBadgeTipo(p.tipo)}`}>
                            {p.tipo}
                        </span>
                    </div>
                    <div className="hidden sm:flex items-center min-w-0">
                        {p.elemento ? (
                            <span className={`${TAG_LISTA_CLS} ${corElemento(p.elemento)}`}>
                                {p.elemento}
                            </span>
                        ) : (
                            <span className="text-xs leading-none text-gray-400">—</span>
                        )}
                    </div>
                    <div className="hidden md:flex items-center min-w-0">
                        <span className={FONTE_LISTA_CLS}>
                            {p.fonteLivro}
                        </span>
                    </div>
                </>
            );
        }

        case "rituais": {
            const r = raw as unknown as Ritual;
            return (
                <>
                    <span className="font-special text-sm leading-tight text-gray-950 dark:text-zinc-100 truncate min-w-0">
                        {r.nome}
                    </span>
                    <div className="flex items-center gap-1 min-w-0 overflow-hidden">
                        {r.elemento.map((el) => (
                            <span
                                key={el}
                                className={`inline-flex items-center shrink-0 text-[10px] font-daisy uppercase leading-none px-1.5 py-0.5 border ${corElemento(el)}`}
                            >
                                {el} {r.circulo}
                            </span>
                        ))}
                    </div>
                    <span className="hidden sm:inline text-xs leading-tight text-gray-700 truncate min-w-0">
                        {r.execucao}
                    </span>
                    <div className="hidden md:flex items-center min-w-0">
                        <span className={FONTE_LISTA_CLS}>
                            {r.fonteLivro}
                        </span>
                    </div>
                </>
            );
        }

        case "equipamentos": {
            const e = raw as unknown as Equipamento;
            const tipos = Array.isArray(e.tipo) ? e.tipo : [String(e.tipo ?? "")];
            const cat_esp = [
                e.categoria ? `Cat ${e.categoria}` : null,
                e.espaco !== null && e.espaco !== undefined ? `Esp ${e.espaco}` : null,
            ]
                .filter(Boolean)
                .join(" • ");
            return (
                <>
                    <span className="font-special text-sm leading-tight text-gray-950 dark:text-zinc-100 truncate min-w-0">
                        {e.nome}
                    </span>
                    <div className="hidden md:flex items-center min-w-0">
                        <span className={`${TAG_LISTA_CLS} bg-black/5 border-gray-400 text-gray-800`}>
                            {tipos[0] ?? "—"}
                        </span>
                    </div>
                    <span className="font-mono text-[11px] leading-tight font-bold text-gray-800 truncate min-w-0">
                        {cat_esp || "—"}
                    </span>
                    <span className="hidden sm:inline font-mono text-xs leading-tight text-gray-800 truncate min-w-0">
                        {e.dano ? `${e.dano}${e.critico ? ` (${e.critico})` : ""}` : "—"}
                    </span>
                    <div className="hidden lg:flex items-center min-w-0">
                        <span className={FONTE_LISTA_CLS}>
                            {e.fonteLivro}
                        </span>
                    </div>
                </>
            );
        }

        case "origens": {
            const o = raw as unknown as Origem;
            return (
                <>
                    <span className="font-special text-sm leading-tight text-gray-950 dark:text-zinc-100 truncate min-w-0">
                        {o.nome}
                    </span>
                    <span className="hidden sm:inline text-xs leading-tight text-gray-700 truncate min-w-0">
                        {o.pericias}
                    </span>
                    <div className="hidden md:flex items-center min-w-0">
                        <span className={FONTE_LISTA_CLS}>
                            {o.fonteLivro}
                        </span>
                    </div>
                </>
            );
        }

        case "trilhas": {
            const t = raw as unknown as Trilha;
            return (
                <>
                    <span className="font-special text-sm leading-tight text-gray-950 dark:text-zinc-100 truncate min-w-0">
                        {t.nome}
                    </span>
                    <div className="flex items-center min-w-0">
                        <span className={`${TAG_LISTA_CLS} ${estiloBadgeTipo(t.tipo)}`}>
                            {t.tipo}
                        </span>
                    </div>
                    <div className="hidden md:flex items-center min-w-0">
                        <span className={FONTE_LISTA_CLS}>
                            {t.fonteLivro}
                        </span>
                    </div>
                </>
            );
        }
    }
}

export default function CompactListView<T extends { id: string; nome: string }>({
    itens,
    categoria,
}: CompactListViewProps<T>) {
    const [expandido_id, setExpandidoId] = useState<string | null>(null);
    const config = CABECALHOS[categoria];

    if (itens.length === 0) return null;

    return (
        <PaperDiv className="p-0! overflow-hidden">
            <div
                className={cn(
                    "grid items-center gap-3 px-3.5 py-2 border-b-2 border-gray-400 bg-black/5 font-special text-[10px] uppercase tracking-wider text-gray-600",
                    config.grid
                )}
            >
                {config.colunas.map((col, idx) => (
                    <span key={idx} className={col.cls}>
                        {col.label}
                    </span>
                ))}
            </div>

            <div className="divide-y divide-gray-300/80 dark:divide-zinc-800">
                {itens.map((item) => {
                    const aberto = expandido_id === item.id;
                    const raw = item as unknown as Record<string, unknown>;
                    return (
                        <div key={item.id}>
                            <button
                                type="button"
                                onClick={() => setExpandidoId(aberto ? null : item.id)}
                                className={cn(
                                    "w-full grid items-center gap-3 px-3.5 py-1.5 text-left transition-colors cursor-pointer",
                                    config.grid,
                                    aberto
                                        ? "bg-gray-300/60 dark:bg-emerald-500/15"
                                        : "hover:bg-black/5 dark:hover:bg-white/5"
                                )}
                            >
                                {renderCelulasLinha(categoria, raw)}
                                <ChevronDown
                                    className={cn(
                                        "size-4 text-gray-500 transition-transform shrink-0",
                                        aberto && "rotate-180 text-gray-900 dark:text-emerald-400"
                                    )}
                                />
                            </button>

                            {aberto && (
                                <div className="border-t border-dashed border-gray-400 bg-white/50 dark:bg-[#131615] px-4 py-4">
                                    <ItemCard
                                        item={raw}
                                        categoria={categoria}
                                        expandAll
                                        withoutPaper
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </PaperDiv>
    );
}
