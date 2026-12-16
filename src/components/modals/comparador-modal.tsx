import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Scale, Trash2, X } from "lucide-react";
import FolderDiv from "@/components/ui/folder-div";
import PaperDiv from "@/components/ui/paper-div";
import { Button } from "@/components/ui/button";
import { CardBody } from "@/components/ui/item-card";
import ThreatSheet from "@/components/ui/threat-sheet";
import { AutoLinkProvider } from "@/context/auto-link-context";
import type { Categoria } from "@/context/data-context";
import type { Ameaca, Equipamento, Origem, Poder, Ritual, Trilha } from "@/lib/schemas";
import { useComparador, type ItemComparacao } from "@/stores/use-comparador";

const ROTULO_CATEGORIA: Record<Categoria, string> = {
    poderes: "Poder",
    rituais: "Ritual",
    equipamentos: "Equipamento",
    origens: "Origem",
    trilhas: "Trilha",
    regras: "Regra",
    ameacas: "Ameaça",
};

interface LinhaComparativa {
    label: string;
    valores: string[];
}

function montarTabelaComparativa(itens: ItemComparacao[]): LinhaComparativa[] | null {
    if (itens.length < 2) return null;
    const cat = itens[0].categoria;
    if (!itens.every((i) => i.categoria === cat)) return null;

    if (cat === "equipamentos") {
        const eqs = itens.map((i) => i.item as unknown as Equipamento);
        return [
            { label: "Tipo", valores: eqs.map((e) => (e.tipo ?? []).join(", ") || "—") },
            { label: "Categoria", valores: eqs.map((e) => e.categoria ?? "—") },
            { label: "Espaço", valores: eqs.map((e) => (e.espaco !== null ? String(e.espaco) : "—")) },
            { label: "Dano", valores: eqs.map((e) => e.dano ?? "—") },
            { label: "Crítico", valores: eqs.map((e) => e.critico ?? "—") },
            { label: "Alcance", valores: eqs.map((e) => e.alcance ?? "—") },
            { label: "Tipo Dano", valores: eqs.map((e) => e.tipoDano ?? "—") },
            { label: "Elemento", valores: eqs.map((e) => e.elemento ?? "—") },
        ].filter((l) => l.valores.some((v) => v !== "—"));
    }

    if (cat === "ameacas") {
        const ams = itens.map((i) => i.item as unknown as Ameaca);
        return [
            { label: "VD", valores: ams.map((a) => `VD ${a.vd}`) },
            { label: "Tipo / Tam.", valores: ams.map((a) => `${a.tipo} • ${a.tamanho}`) },
            { label: "Elementos", valores: ams.map((a) => a.elementos.join(", ") || "—") },
            {
                label: "PV (Mach.)",
                valores: ams.map((a) => `${a.pv} (${a.machucado ?? Math.floor(a.pv / 2)})`),
            },
            { label: "Defesa", valores: ams.map((a) => String(a.defesa.valor ?? "—")) },
            {
                label: "Resistências",
                valores: ams.map(
                    (a) => `F ${a.defesa.fortitude} • R ${a.defesa.reflexos} • V ${a.defesa.vontade}`
                ),
            },
            {
                label: "Atributos",
                valores: ams.map(
                    (a) =>
                        `A:${a.atributos.agi ?? "-"} F:${a.atributos.for ?? "-"} I:${a.atributos.int ?? "-"} P:${a.atributos.pre ?? "-"} V:${a.atributos.vig ?? "-"}`
                ),
            },
            { label: "Iniciativa", valores: ams.map((a) => a.sentidos.iniciativa ?? "—") },
            { label: "Deslocamento", valores: ams.map((a) => a.deslocamento || "—") },
        ];
    }

    if (cat === "rituais") {
        const rits = itens.map((i) => i.item as unknown as Ritual);
        return [
            { label: "Elemento", valores: rits.map((r) => r.elemento.join(", ")) },
            { label: "Círculo", valores: rits.map((r) => `${r.circulo}º`) },
            { label: "Execução", valores: rits.map((r) => r.execucao || "—") },
            { label: "Alcance", valores: rits.map((r) => r.alcance || "—") },
            { label: "Alvo / Área", valores: rits.map((r) => r.alvo || r.area || "—") },
            { label: "Duração", valores: rits.map((r) => r.duracao || "—") },
            { label: "Resistência", valores: rits.map((r) => r.resistencia || "—") },
        ];
    }

    if (cat === "poderes") {
        const pods = itens.map((i) => i.item as unknown as Poder);
        return [
            { label: "Tipo", valores: pods.map((p) => p.tipo) },
            { label: "Elemento", valores: pods.map((p) => p.elemento ?? "—") },
            { label: "Pré-requisitos", valores: pods.map((p) => p.preRequisitos ?? "—") },
            { label: "Afinidade", valores: pods.map((p) => (p.afinidade ? "Sim" : "Não")) },
        ];
    }

    if (cat === "trilhas") {
        const tris = itens.map((i) => i.item as unknown as Trilha);
        return [
            { label: "Classe", valores: tris.map((t) => t.tipo) },
            { label: "Especial", valores: tris.map((t) => (t.especial ? "Sim" : "—")) },
        ];
    }

    if (cat === "origens") {
        const origs = itens.map((i) => i.item as unknown as Origem);
        return [
            { label: "Perícias", valores: origs.map((o) => o.pericias) },
            { label: "Poder", valores: origs.map((o) => o.tecnicaNome) },
        ];
    }

    return null;
}

export default function ComparadorModal() {
    const itens = useComparador((s) => s.itens);
    const modal_aberto = useComparador((s) => s.modalAberto);
    const removerItem = useComparador((s) => s.removerItem);
    const limpar = useComparador((s) => s.limpar);
    const fecharModal = useComparador((s) => s.fecharModal);

    useEffect(() => {
        if (!modal_aberto) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") fecharModal();
        };
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [modal_aberto, fecharModal]);

    if (typeof document === "undefined" || !modal_aberto || itens.length < 2) return null;

    const tabela = montarTabelaComparativa(itens);
    const grid_cols = itens.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3";

    return createPortal(
        <div className="fixed inset-0 z-80 flex items-center justify-center bg-black/55 backdrop-blur-xs p-2 sm:p-4">
            <div className="absolute inset-0" onClick={fecharModal} />

            <FolderDiv className="relative max-h-[90dvh] w-full max-w-6xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="mb-3 flex shrink-0 items-center justify-between gap-2 border-b-2 border-dashed border-black/40 pb-2">
                    <h3 className="font-special text-lg sm:text-xl uppercase text-gray-900 flex items-center gap-2">
                        <Scale className="size-5" />
                        Comparação Lado a Lado ({itens.length})
                    </h3>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="xs" onClick={limpar} className="uppercase gap-1">
                            <Trash2 className="size-3" />
                            Limpar
                        </Button>
                        <Button size="xs" onClick={fecharModal} className="uppercase gap-1">
                            Fechar
                            <X className="size-3.5" />
                        </Button>
                    </div>
                </div>

                <div className="min-h-0 flex-auto overflow-y-auto scrollbar-thin space-y-4 pr-1">
                    {tabela && tabela.length > 0 && (
                        <PaperDiv className="p-3! overflow-x-auto">
                            <p className="font-special text-xs uppercase text-gray-600 mb-2">
                                Resumo Comparativo
                            </p>
                            <table className="w-full text-xs border-collapse">
                                <thead>
                                    <tr className="border-b-2 border-gray-800 text-left">
                                        <th className="py-1.5 pr-3 font-special uppercase text-gray-600 w-32">
                                            Atributo
                                        </th>
                                        {itens.map((it) => (
                                            <th
                                                key={it.chave}
                                                className="py-1.5 px-2 font-special uppercase text-gray-900"
                                            >
                                                {it.nome}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {tabela.map((linha) => (
                                        <tr
                                            key={linha.label}
                                            className="border-b border-dashed border-gray-300"
                                        >
                                            <td className="py-1.5 pr-3 font-special uppercase text-[11px] text-gray-600">
                                                {linha.label}
                                            </td>
                                            {linha.valores.map((val, idx) => (
                                                <td
                                                    key={idx}
                                                    className="py-1.5 px-2 font-medium text-gray-900"
                                                >
                                                    {val}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </PaperDiv>
                    )}

                    <div className={`grid grid-cols-1 ${grid_cols} gap-4 items-start`}>
                        {itens.map((it) => (
                            <PaperDiv key={it.chave} className="flex flex-col">
                                <div className="flex items-start justify-between gap-2 pb-2 mb-3 border-b border-dashed border-gray-400">
                                    <div className="min-w-0">
                                        <h4 className="font-special text-xl underline text-gray-950 dark:text-zinc-100 wrap-break-word">
                                            {it.nome}
                                        </h4>
                                        <span className="inline-block mt-1 text-[10px] uppercase font-daisy bg-black text-white px-1.5 py-0.5">
                                            {ROTULO_CATEGORIA[it.categoria]}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removerItem(it.chave)}
                                        className="p-1 text-gray-500 hover:text-red-700 cursor-pointer shrink-0"
                                        title="Remover da comparação"
                                    >
                                        <X className="size-4" />
                                    </button>
                                </div>

                                <AutoLinkProvider excludeId={it.id} origemNome={it.nome}>
                                    {it.categoria === "ameacas" ? (
                                        <ThreatSheet
                                            ameaca={it.item as unknown as Ameaca}
                                            hideChrome
                                            hideEscudoPin
                                        />
                                    ) : (
                                        <CardBody item={it.item} categoria={it.categoria} expandAll />
                                    )}
                                </AutoLinkProvider>
                            </PaperDiv>
                        ))}
                    </div>
                </div>
            </FolderDiv>
        </div>,
        document.body
    );
}
