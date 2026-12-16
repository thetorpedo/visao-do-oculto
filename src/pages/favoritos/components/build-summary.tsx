import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import PaperDiv from "@/components/ui/paper-div";
import type { Categoria } from "@/lib/categorias";
import type { ResumoBuild } from "@/lib/colecoes-io";
import { corElemento, estiloBadgeTipo } from "@/utils/badge-utils";
import { cn } from "@/lib/utils";

const CATS_ORDEM = ["0", "I", "II", "III", "IV"] as const;
const CIRCULOS_ORDEM = [1, 2, 3, 4] as const;

interface BlocoResumo {
    id: Categoria;
    titulo: string;
    destaque: string;
    conteudo: ReactNode;
}

function ordenarEntradas(mapa: Record<string, number>): [string, number][] {
    return Object.entries(mapa).sort((a, b) => b[1] - a[1]);
}

export default function BuildSummary({ resumo }: { resumo: ResumoBuild }) {
    const [aberto, setAberto] = useState(true);

    if (resumo.totalItens === 0) return null;

    const blocos: BlocoResumo[] = [];

    if (resumo.totalOrigens > 0) {
        blocos.push({
            id: "origens",
            titulo: "Origens",
            destaque: `${resumo.totalOrigens}`,
            conteudo: (
                <div className="flex flex-wrap gap-1 text-xs">
                    {resumo.origensNomes.map((nome) => (
                        <span
                            key={nome}
                            className="inline-flex items-center border border-gray-700 bg-white/80 dark:border-zinc-600 dark:bg-[#1a201d] px-2 py-0.5 font-special text-[11px] text-gray-900 dark:text-zinc-100"
                        >
                            {nome}
                        </span>
                    ))}
                    {resumo.periciasOrigens.length > 0 && (
                        <span className="w-full text-[11px] text-gray-600 dark:text-zinc-400 mt-0.5">
                            Perícias: {resumo.periciasOrigens.join(", ")}
                        </span>
                    )}
                </div>
            ),
        });
    }

    if (resumo.totalTrilhas > 0) {
        blocos.push({
            id: "trilhas",
            titulo: "Trilhas",
            destaque: `${resumo.totalTrilhas}`,
            conteudo: (
                <div className="flex flex-wrap gap-1 text-xs">
                    {ordenarEntradas(resumo.trilhasPorClasse).map(([classe, qtd]) => (
                        <span
                            key={classe}
                            className={cn(
                                "inline-flex items-center border px-2 py-0.5 font-daisy text-[11px] uppercase",
                                estiloBadgeTipo(classe)
                            )}
                        >
                            {classe}: {qtd}
                        </span>
                    ))}
                </div>
            ),
        });
    }

    if (resumo.totalPoderes > 0) {
        blocos.push({
            id: "poderes",
            titulo: "Poderes",
            destaque: `${resumo.totalPoderes}`,
            conteudo: (
                <div className="flex flex-wrap gap-1 text-xs">
                    {ordenarEntradas(resumo.poderesPorTipo).map(([tipo, qtd]) => (
                        <span
                            key={tipo}
                            className={cn(
                                "inline-flex items-center border px-2 py-0.5 font-daisy text-[11px] uppercase",
                                estiloBadgeTipo(tipo)
                            )}
                        >
                            {tipo}: {qtd}
                        </span>
                    ))}
                    {ordenarEntradas(resumo.poderesPorElemento).map(([el, qtd]) => (
                        <span
                            key={`el-${el}`}
                            className={cn(
                                "inline-flex items-center border px-2 py-0.5 font-daisy text-[11px] uppercase",
                                corElemento(el)
                            )}
                        >
                            {el}: {qtd}
                        </span>
                    ))}
                </div>
            ),
        });
    }

    if (resumo.totalRituais > 0) {
        blocos.push({
            id: "rituais",
            titulo: "Rituais",
            destaque: `${resumo.totalRituais}`,
            conteudo: (
                <div className="flex flex-wrap gap-1 text-xs">
                    {CIRCULOS_ORDEM.map((circ) => {
                        const qtd = resumo.rituaisPorCirculo[circ];
                        if (qtd === 0) return null;
                        return (
                            <span
                                key={circ}
                                className="inline-flex items-center border border-gray-700 bg-white/80 dark:border-zinc-600 dark:bg-[#1a201d] px-2 py-0.5 font-mono text-[11px] font-bold text-gray-900 dark:text-zinc-100"
                            >
                                {circ}º: {qtd}
                            </span>
                        );
                    })}
                    {ordenarEntradas(resumo.rituaisPorElemento).map(([el, qtd]) => (
                        <span
                            key={el}
                            className={cn(
                                "inline-flex items-center border px-2 py-0.5 font-daisy text-[11px] uppercase",
                                corElemento(el)
                            )}
                        >
                            {el}: {qtd}
                        </span>
                    ))}
                </div>
            ),
        });
    }

    if (resumo.totalEquipamentos > 0 || resumo.totalModMaldicoes > 0) {
        blocos.push({
            id: "equipamentos",
            titulo: "Equipamentos",
            destaque: `Esp. ${resumo.espacoTotal}`,
            conteudo: (
                <div className="flex flex-wrap gap-1 text-xs">
                    {CATS_ORDEM.map((cat) => {
                        const qtd = resumo.categoriasEquipamento[cat];
                        if (qtd === 0) return null;
                        return (
                            <span
                                key={cat}
                                className="inline-flex items-center border border-gray-700 bg-white/80 dark:border-zinc-600 dark:bg-[#1a201d] px-2 py-0.5 font-mono text-[11px] font-bold text-gray-900 dark:text-zinc-100"
                            >
                                {cat}: {qtd}
                            </span>
                        );
                    })}
                    {resumo.totalModMaldicoes > 0 && (
                        <span className="inline-flex items-center border border-dashed border-gray-500 bg-black/5 dark:border-zinc-600 dark:bg-zinc-800/70 px-2 py-0.5 font-mono text-[11px] text-gray-700 dark:text-zinc-300">
                            Mod./Mald.: {resumo.totalModMaldicoes}
                        </span>
                    )}
                </div>
            ),
        });
    }

    if (resumo.totalRegras > 0) {
        blocos.push({
            id: "regras",
            titulo: "Regras",
            destaque: `${resumo.totalRegras}`,
            conteudo: (
                <div className="flex flex-wrap gap-1 text-xs">
                    {ordenarEntradas(resumo.regrasPorCategoria).map(([cat, qtd]) => (
                        <span
                            key={cat}
                            className="inline-flex items-center border border-gray-500 bg-white/70 dark:border-zinc-600 dark:bg-[#1a201d] px-2 py-0.5 font-daisy text-[11px] uppercase text-gray-800 dark:text-zinc-200"
                        >
                            {cat}: {qtd}
                        </span>
                    ))}
                </div>
            ),
        });
    }

    if (resumo.totalAmeacas > 0) {
        const faixa_vd =
            resumo.vdMin !== null && resumo.vdMax !== null
                ? resumo.vdMin === resumo.vdMax
                    ? `VD ${resumo.vdMin}`
                    : `VD ${resumo.vdMin}–${resumo.vdMax}`
                : `${resumo.totalAmeacas}`;
        blocos.push({
            id: "ameacas",
            titulo: "Ameaças",
            destaque: resumo.totalAmeacas > 1 ? `VD Σ ${resumo.vdTotal}` : faixa_vd,
            conteudo: (
                <div className="flex flex-wrap gap-1 text-xs">
                    {resumo.totalAmeacas > 1 && (
                        <span className="inline-flex items-center border border-gray-700 bg-white/80 dark:border-zinc-600 dark:bg-[#1a201d] px-2 py-0.5 font-mono text-[11px] font-bold text-gray-900 dark:text-zinc-100">
                            {resumo.totalAmeacas} ({faixa_vd})
                        </span>
                    )}
                    {ordenarEntradas(resumo.ameacasPorElemento).map(([el, qtd]) => (
                        <span
                            key={el}
                            className={cn(
                                "inline-flex items-center border px-2 py-0.5 font-daisy text-[11px] uppercase",
                                corElemento(el)
                            )}
                        >
                            {el}: {qtd}
                        </span>
                    ))}
                </div>
            ),
        });
    }

    if (blocos.length === 0) return null;

    const cols_cls =
        blocos.length === 1
            ? "grid-cols-1"
            : blocos.length === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

    return (
        <PaperDiv className="p-3.5! sm:p-4! space-y-2.5 print:border print:border-gray-400">
            <button
                type="button"
                onClick={() => setAberto((v) => !v)}
                className="flex w-full items-center justify-between gap-2 m-0! text-left cursor-pointer print:pointer-events-none"
            >
                <span className="font-special text-xl uppercase  text-gray-900 dark:text-zinc-100">
                    Resumo da Coleção
                </span>
                <ChevronDown
                    className={cn(
                        "size-4 text-gray-600 dark:text-zinc-400 transition-transform print:hidden",
                        aberto && "rotate-180"
                    )}
                />
            </button>

            <div
                className={cn(
                    "grid gap-2.5 border-t border-dashed border-gray-400 dark:border-zinc-700 pt-2.5",
                    cols_cls,
                    !aberto && "hidden print:grid"
                )}
            >
                {blocos.map((bloco) => (
                    <div
                        key={bloco.id}
                        className="border border-gray-300 bg-white/50 dark:border-zinc-700 dark:bg-[#131715] p-2.5 space-y-1.5"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <a
                                href={`#colecao-cat-${bloco.id}`}
                                className="font-special text-sm uppercase text-gray-800 dark:text-zinc-200 hover:underline"
                                title={`Ir para ${bloco.titulo}`}
                            >
                                {bloco.titulo}
                            </a>
                            <span className="bg-black text-white px-1.5 py-0.5 font-mono text-[11px] font-bold">
                                {bloco.destaque}
                            </span>
                        </div>
                        {bloco.conteudo}
                    </div>
                ))}
            </div>
        </PaperDiv>
    );
}
