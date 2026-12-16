import { useMemo } from "react";
import ThreatSheet from "@/components/ui/threat-sheet";
import HighlightText from "@/components/ui/highlight-text";
import SplitCatalogLayout, { type HighlightRegexes } from "@/components/catalog/split-catalog-layout";
import { useData } from "@/context/data-context";
import type { ConfigFiltro } from "@/hooks/use-filtros";
import type { Ameaca } from "@/lib/schemas";
import { corElemento } from "@/utils/badge-utils";
import {
    encontrarIndiceSemAcento,
    normalizarTexto,
    removerMarkdown,
    type ItemIndexadoFuse,
} from "@/utils/search-utils";
import { ORDENACAO_AMEACAS } from "@/utils/sort-utils";

const MARK_LISTA_CLASS = "bg-yellow-200 text-gray-900 font-semibold px-0.5 rounded-sm";

function calcularFaixaVd(vd: number): string {
    if (vd <= 20) return "0–20";
    if (vd <= 60) return "21–60";
    if (vd <= 120) return "61–120";
    if (vd <= 200) return "121–200";
    return "201+";
}

const CONFIGS_FILTRO: ConfigFiltro[] = [
    { id: "faixaVd", label: "VD", opcoes: ["0–20", "21–60", "61–120", "121–200", "201+"] },
    { id: "tipo", label: "Tipo", opcoes: "auto" },
    { id: "tamanho", label: "Tamanho", opcoes: "auto" },
    { id: "todosElementos", label: "Elemento", opcoes: "auto", match: "array" },
    { id: "grupos", label: "Grupos", opcoes: "auto", match: "array" },
    { id: "temEnigma", label: "Enigma", opcoes: ["Sim", "Não"] },
    { id: "fonteLivro", label: "Fonte", opcoes: "auto", match: "partial" },
];

type AmeacaComVirtuais = Ameaca & {
    faixaVd: string;
    todosElementos: string[];
    temEnigma: string;
    textoBuscaLimpo: string;
};

const COMPARADORES_AMEACAS: Record<string, (a: AmeacaComVirtuais, b: AmeacaComVirtuais) => number> = {
    "vd-asc": (a, b) => a.vd - b.vd,
    "vd-desc": (a, b) => b.vd - a.vd,
    "pv-desc": (a, b) => b.pv - a.pv,
    "defesa-desc": (a, b) => (b.defesa.valor ?? -1) - (a.defesa.valor ?? -1),
};

function extrairTextoBusca(ameaca: Ameaca): string {
    const partes = [
        ameaca.apresentacao ?? "",
        ameaca.observacoes ?? "",
        ...(ameaca.grupos ?? []),
        ...(ameaca.blocos ?? []).map((b) => `${b.titulo} ${(b.tags ?? []).join(" ")} ${b.descricao}`),
    ];
    return removerMarkdown(partes.filter(Boolean).join(" "));
}

const extrairCamposBusca = (ameaca: AmeacaComVirtuais) => [ameaca.nome, ameaca.textoBuscaLimpo];

const mapearParaFuse = (ameaca: AmeacaComVirtuais): ItemIndexadoFuse<AmeacaComVirtuais> => ({
    item: ameaca,
    nomeNorm: normalizarTexto(ameaca.nome),
    descricaoNorm: normalizarTexto(ameaca.textoBuscaLimpo),
});

function resolverRegexNome(nome: string, highlight: HighlightRegexes): RegExp | null {
    if (!highlight.regexExato) return null;
    if (encontrarIndiceSemAcento(nome, highlight.termoRaw) !== -1) return highlight.regexExato;
    return highlight.regexTruncado ?? highlight.regexExato;
}

const CABECALHO_LISTA = (
    <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-2 px-2 py-1.5 border-b-2 border-gray-400 font-special text-[10px] uppercase tracking-wider text-gray-600 bg-black/5">
        <span>Nome</span>
        <span className="text-center">VD</span>
        <span className="hidden sm:inline">Tipo</span>
        <span>Elem.</span>
        <span>Fonte</span>
    </div>
);

export default function Ameacas() {
    const { ameacas } = useData();

    const ameacas_mapeadas = useMemo<AmeacaComVirtuais[]>(
        () =>
            ameacas.map((ameaca) => ({
                ...ameaca,
                faixaVd: calcularFaixaVd(ameaca.vd),
                todosElementos: Array.from(
                    new Set([...(ameaca.elementos ?? []), ...(ameaca.elementosSecundarios ?? [])])
                ),
                temEnigma: (ameaca.blocos ?? []).some((bloco) => bloco.secao === "enigma") ? "Sim" : "Não",
                textoBuscaLimpo: extrairTextoBusca(ameaca),
            })),
        [ameacas]
    );

    return (
        <SplitCatalogLayout
            categoria="ameacas"
            itens={ameacas_mapeadas}
            configsFiltro={CONFIGS_FILTRO}
            extrairCamposBusca={extrairCamposBusca}
            mapearParaFuse={mapearParaFuse}
            opcoesOrdenacao={ORDENACAO_AMEACAS}
            comparadoresOrdenacao={COMPARADORES_AMEACAS}
            labelPlural="ameaças"
            mensagemListaVazia="Nenhuma ameaça atende a estes filtros."
            tituloSelecaoVazia="Nenhuma Ameaça Selecionada"
            mensagemSelecaoVazia="Filtre ou selecione um item na lista ao lado para expandir sua ficha."
            cabecalhoLista={CABECALHO_LISTA}
            renderItemLista={({ item: ameaca, estaSelecionado, onSelecionar, highlight }) => {
                const elementos_principais = ameaca.elementos ?? [];
                const elementos_secundarios = ameaca.elementosSecundarios ?? [];
                const regex_nome = resolverRegexNome(ameaca.nome, highlight);

                return (
                    <div
                        key={ameaca.id}
                        role="button"
                        tabIndex={0}
                        onClick={onSelecionar}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                onSelecionar();
                            }
                        }}
                        className={`group grid grid-cols-[1fr_auto_auto_auto_auto] items-center gap-2 py-1.5 px-2 text-left transition-all border-b border-gray-200 cursor-pointer select-none relative ${
                            estaSelecionado
                                ? "bg-gray-300/70 text-gray-900 shadow-xs"
                                : "hover:bg-gray-100/80 text-gray-700"
                        }`}
                    >
                        <span
                            className={`text-xs tracking-wide text-black truncate leading-relaxed min-w-0 ${
                                estaSelecionado ? "font-bold" : "font-medium"
                            }`}
                        >
                            <HighlightText
                                text={ameaca.nome}
                                regex={regex_nome}
                                markClassName={MARK_LISTA_CLASS}
                            />
                        </span>

                        <span className="font-special text-[10px] font-bold bg-gray-900 text-white px-1.5 py-0.5 shrink-0">
                            VD {ameaca.vd}
                        </span>

                        <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-tight text-black/70 bg-black/10 px-1.5 py-0.5 truncate max-w-20">
                            {ameaca.tipo}
                        </span>

                        <div className="flex items-center gap-0.5 shrink-0">
                            {elementos_principais.length === 0 && elementos_secundarios.length === 0 ? (
                                <span className="text-[10px] text-gray-400 px-1">—</span>
                            ) : (
                                <>
                                    {elementos_principais.map((elemento) => (
                                        <span
                                            key={`p-${elemento}`}
                                            title={elemento}
                                            className={`text-[9px] font-daisy uppercase px-1 py-0 border ${corElemento(elemento)}`}
                                        >
                                            {elemento.slice(0, 3)}
                                        </span>
                                    ))}
                                    {elementos_secundarios.map((elemento) => (
                                        <span
                                            key={`s-${elemento}`}
                                            title={`${elemento} (secundário)`}
                                            className={`text-[9px] font-daisy uppercase px-1 py-0 border ${corElemento(elemento)}`}
                                        >
                                            {elemento.slice(0, 3)}
                                        </span>
                                    ))}
                                </>
                            )}
                        </div>

                        <span className="font-semibold text-[10px] border border-dashed tracking-tight text-gray-600 bg-white/80 border-gray-400/70 px-1 shrink-0">
                            {ameaca.fonteLivro}
                        </span>
                    </div>
                );
            }}
            renderDetalhe={({ item }) => <ThreatSheet ameaca={item} />}
        />
    );
}
