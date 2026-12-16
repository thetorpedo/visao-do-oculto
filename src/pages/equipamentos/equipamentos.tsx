import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useData } from "@/context/data-context";
import type { ConfigFiltro } from "@/hooks/use-filtros";
import type { Equipamento } from "@/lib/schemas";
import {
    ORDENACAO_BASICA,
    ORDENACAO_EQUIPAMENTOS,
    pesoCategoriaEquipamento,
} from "@/utils/sort-utils";
import CatalogPage from "@/components/catalog/catalog-page";

type AbaEquipamento = "equipamentos" | "maldicoes";

const TABS: readonly { id: AbaEquipamento; label: string }[] = [
    { id: "equipamentos", label: "Equipamentos" },
    { id: "maldicoes", label: "Modificações & Maldições" },
];

const COMPARADORES_EQUIPAMENTOS: Record<string, (a: Equipamento, b: Equipamento) => number> = {
    "categoria-asc": (a, b) => pesoCategoriaEquipamento(a.categoria) - pesoCategoriaEquipamento(b.categoria),
    "categoria-desc": (a, b) => pesoCategoriaEquipamento(b.categoria) - pesoCategoriaEquipamento(a.categoria),
    "espaco-asc": (a, b) => (a.espaco ?? 999) - (b.espaco ?? 999),
    "espaco-desc": (a, b) => (b.espaco ?? -1) - (a.espaco ?? -1),
};

const extrairCamposBusca = (equipamento: Equipamento) => [
    equipamento.nome,
    equipamento.descricao,
    equipamento.subtipo,
    equipamento.tipoDano,
    equipamento.elemento,
    equipamento.arma?.armaTipo,
];

function isMaldicaoOuModificacao(equipamento: Equipamento): boolean {
    const tipos = Array.isArray(equipamento.tipo) ? equipamento.tipo : [equipamento.tipo];
    return tipos.includes("Maldição") || tipos.includes("Modificação");
}

export default function Equipamentos() {
    const { equipamentos } = useData();
    const [search_params] = useSearchParams();
    const id_url = search_params.get("id");
    const [aba_manual, setAbaManual] = useState<AbaEquipamento>("equipamentos");

    const aba_sugerida_por_id = useMemo<AbaEquipamento | null>(() => {
        if (!id_url) return null;
        const alvo = equipamentos.find((equipamento) => equipamento.id === id_url);
        if (!alvo) return null;
        return isMaldicaoOuModificacao(alvo) ? "maldicoes" : "equipamentos";
    }, [id_url, equipamentos]);

    const aba_ativa = aba_sugerida_por_id ?? aba_manual;

    const dados_aba_atual = useMemo(
        () =>
            equipamentos.filter((equipamento) => {
                const eh_maldicao = isMaldicaoOuModificacao(equipamento);
                return aba_ativa === "equipamentos" ? !eh_maldicao : eh_maldicao;
            }),
        [aba_ativa, equipamentos]
    );

    const configs_filtro = useMemo<ConfigFiltro[]>(
        () => [
            { id: "tipo", label: "Tipos", opcoes: "auto", match: "array" },
            { id: "subtipo", label: "Subtipos", opcoes: "auto" },
            ...(aba_ativa === "equipamentos" ? [{ id: "espaco", label: "Espaços", opcoes: "auto" as const }] : []),
            { id: "arma.armaTipo", label: "Uso Arma", opcoes: "auto" },
            { id: "arma.catArma", label: "Cat Arma", opcoes: "auto" },
            { id: "arma.empunhadura", label: "Empunh", opcoes: "auto" },
            { id: "elemento", label: "Elementos", opcoes: "auto" },
            ...(aba_ativa === "equipamentos" ? [{ id: "categoria", label: "Categ", opcoes: "auto" as const }] : []),
            { id: "fonteLivro", label: "Fontes", opcoes: "auto" },
        ],
        [aba_ativa]
    );

    return (
        <CatalogPage
            categoria="equipamentos"
            itens={dados_aba_atual}
            itensParaIndice={equipamentos}
            configsFiltro={configs_filtro}
            extrairCamposBusca={extrairCamposBusca}
            opcoesOrdenacao={aba_ativa === "equipamentos" ? ORDENACAO_EQUIPAMENTOS : ORDENACAO_BASICA}
            comparadoresOrdenacao={COMPARADORES_EQUIPAMENTOS}
            labelPlural="itens"
            mensagemVazia="Nenhum item encontrado com esses termos."
            renderCabecalhoFiltros={({ limparTudo, resetOrdenacao }) => (
                <div className="relative z-0 flex items-end gap-2 pl-2 sm:pl-6 -mb-0.5 dark:pl-0 dark:mb-2">
                    {TABS.map((tab) => {
                        const is_active = aba_ativa === tab.id;
                        return (
                            <div
                                key={tab.id}
                                className="relative h-12 flex items-end -mb-1 shadow-lg dark:h-auto dark:mb-0 dark:shadow-none"
                            >
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAbaManual(tab.id);
                                        resetOrdenacao();
                                        limparTudo();
                                    }}
                                    className={`
                                        flex cursor-pointer items-start justify-center
                                        bg-[url(/assets/paper.png)] bg-blend-overlay bg-size-[300%]
                                        px-4 pt-2 sm:px-6 sm:pt-2.5 font-daisy text-xs sm:text-base uppercase transition-all
                                        dark:items-center dark:py-2 dark:rounded-none! dark:bg-none dark:border
                                        ${is_active
                                            ? "z-10 h-11 sm:h-12 bg-yellow-400/50 text-gray-900 shadow-[inset_0_-8px_5px_rgba(0,0,0,0.20)] dark:h-10 dark:bg-[#222925] dark:border-emerald-500/60 dark:text-emerald-300 dark:shadow-none"
                                            : "z-0 h-9 sm:h-10 bg-yellow-400/30 text-gray-900/60 hover:h-10 sm:hover:h-11 hover:bg-yellow-400/50 hover:text-gray-900 shadow-[inset_0_-8px_5px_rgba(0,0,0,0.10)] dark:h-10 dark:bg-[#121514] dark:border-zinc-800 dark:text-zinc-400 dark:hover:h-10 dark:hover:bg-[#1a1e1c] dark:hover:border-zinc-600 dark:hover:text-zinc-200 dark:shadow-none"
                                        }
                                    `}
                                >
                                    <span className="truncate">{tab.label}</span>
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        />
    );
}
