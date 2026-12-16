import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import type { Categoria } from "@/lib/categorias";
import { useFiltros, type ConfigFiltro } from "@/hooks/use-filtros";
import { usePaginacaoProgressiva } from "@/hooks/use-paginacao-progressiva";
import { useUI } from "@/context/ui-context";
import FilterPanel from "@/components/filter/filter-panel";
import PaperDiv from "@/components/ui/paper-div";
import PaginacaoSentinel from "@/components/ui/paginacao-sentinel";
import {
    buscarComFallbackFuse,
    criarIndiceBusca,
    criarRegexSemAcento,
    type ItemIndexadoFuse,
} from "@/utils/search-utils";
import { aplicarOrdenacao, ORDENACAO_BASICA, type OpcaoOrdenacao } from "@/utils/sort-utils";

const TAMANHO_LOTE_SPLIT = 50;

export interface HighlightRegexes {
    termoRaw: string;
    regexExato: RegExp | null;
    regexTruncado: RegExp | null;
}

interface SplitCatalogLayoutProps<T extends { id: string; nome: string } & Record<string, unknown>> {
    categoria: Categoria;
    itens: readonly T[];
    configsFiltro: ConfigFiltro[];
    extrairCamposBusca: (item: T) => (string | null | undefined)[];
    mapearParaFuse: (item: T) => ItemIndexadoFuse<T>;
    opcoesOrdenacao?: OpcaoOrdenacao[];
    comparadoresOrdenacao?: Record<string, (a: T, b: T) => number>;
    labelPlural: string;
    mensagemListaVazia: string;
    tituloSelecaoVazia: string;
    mensagemSelecaoVazia: string;
    cabecalhoLista?: ReactNode;
    classeContainerLista?: string;
    renderItemLista: (params: {
        item: T;
        estaSelecionado: boolean;
        onSelecionar: () => void;
        highlight: HighlightRegexes;
    }) => ReactNode;
    renderDetalhe: (params: { item: T; termoBusca: string }) => ReactNode;
}

export default function SplitCatalogLayout<T extends { id: string; nome: string } & Record<string, unknown>>({
    categoria,
    itens,
    configsFiltro,
    extrairCamposBusca,
    mapearParaFuse,
    opcoesOrdenacao = ORDENACAO_BASICA,
    comparadoresOrdenacao,
    labelPlural,
    mensagemListaVazia,
    tituloSelecaoVazia,
    mensagemSelecaoVazia,
    cabecalhoLista,
    classeContainerLista = "flex flex-col",
    renderItemLista,
    renderDetalhe,
}: SplitCatalogLayoutProps<T>) {
    const { abrirCriar } = useUI();
    const [search_params, setSearchParams] = useSearchParams();
    const id_url = search_params.get("id");
    const [selecionado_id, setSelecionadoId] = useState<string | null>(null);
    const [ordenacao, setOrdenacao] = useState("padrao");
    const lista_ref = useRef<HTMLDivElement | null>(null);

    const filtros = useFiltros(itens as T[], configsFiltro, { ignorarIdUrl: true });

    const { itens_por_id, indice_busca } = useMemo(() => {
        const por_id = new Map<string, T>();
        for (const item of itens) por_id.set(item.id, item);
        return {
            itens_por_id: por_id,
            indice_busca: criarIndiceBusca(itens, extrairCamposBusca),
        };
    }, [itens, extrairCamposBusca]);

    const itens_ordenados = useMemo(() => {
        const encontrados = buscarComFallbackFuse({
            itensBase: itens,
            itensFiltrados: filtros.dadosFiltrados,
            indiceBusca: indice_busca,
            termoBusca: filtros.buscaDiferida,
            mapearParaFuse,
        });
        return aplicarOrdenacao(encontrados, ordenacao, comparadoresOrdenacao);
    }, [itens, filtros.dadosFiltrados, filtros.buscaDiferida, indice_busca, mapearParaFuse, ordenacao, comparadoresOrdenacao]);

    const { itensVisiveis: itens_visiveis, carregarMais, sentinelRef: sentinel_ref } = usePaginacaoProgressiva(
        itens_ordenados,
        {
            lote: TAMANHO_LOTE_SPLIT,
            rootRef: lista_ref,
            rootMargin: "200px",
        }
    );

    const item_selecionado = useMemo<T | null>(() => {
        if (id_url) {
            const da_url = itens_por_id.get(id_url);
            if (da_url) return da_url;
        }
        if (itens_ordenados.length === 0) return null;
        if (selecionado_id) {
            const encontrado = itens_ordenados.find((item) => item.id === selecionado_id);
            if (encontrado) return encontrado;
        }
        return itens_ordenados[0];
    }, [id_url, itens_por_id, itens_ordenados, selecionado_id]);

    const selecionarItem = useCallback(
        (id: string) => {
            setSelecionadoId(id);
            if (id_url) {
                setSearchParams(
                    (prev) => {
                        const proximo = new URLSearchParams(prev);
                        proximo.delete("id");
                        return proximo;
                    },
                    { replace: true }
                );
            }
        },
        [id_url, setSearchParams]
    );

    const handleCriarNovo = useCallback(() => abrirCriar(categoria), [abrirCriar, categoria]);

    const termo_raw = filtros.buscaDiferida.trim();
    const highlight = useMemo<HighlightRegexes>(() => {
        if (termo_raw.length < 2) {
            return { termoRaw: "", regexExato: null, regexTruncado: null };
        }
        const regex_exato = criarRegexSemAcento(termo_raw, "gi");
        const regex_truncado =
            termo_raw.length > 4 ? criarRegexSemAcento(termo_raw.slice(0, -1), "gi") : null;
        return { termoRaw: termo_raw, regexExato: regex_exato, regexTruncado: regex_truncado };
    }, [termo_raw]);

    return (
        <div className="flex flex-col gap-6 h-full min-h-[85vh]">
            <FilterPanel
                {...filtros}
                opcoesOrdenacao={opcoesOrdenacao}
                ordenacao={ordenacao}
                onOrdenacaoChange={setOrdenacao}
                placeholder={`Procurar nas ${itens_ordenados.length} ${labelPlural}...`}
                totalItens={itens_ordenados.length}
                onCriarNovo={handleCriarNovo}
            />

            <div className="flex flex-col lg:flex-row gap-6 h-full min-h-[85vh]">
                <div className="w-full lg:w-1/3 flex flex-col gap-4">
                    <div className="relative h-full flex flex-col grow group">
                        <PaperDiv className="flex-1 flex flex-col w-full h-full p-1!">
                            <div
                                ref={lista_ref}
                                className="flex-1 max-h-60 sm:max-h-200 overflow-y-auto"
                            >
                                {cabecalhoLista}

                                <div className={classeContainerLista}>
                                    {itens_visiveis.map((item) =>
                                        renderItemLista({
                                            item,
                                            estaSelecionado: item_selecionado?.id === item.id,
                                            onSelecionar: () => selecionarItem(item.id),
                                            highlight,
                                        })
                                    )}
                                </div>

                                <PaginacaoSentinel
                                    sentinelRef={sentinel_ref}
                                    visiveis={itens_visiveis.length}
                                    total={itens_ordenados.length}
                                    onCarregarMais={carregarMais}
                                    compacto
                                />

                                {itens_ordenados.length === 0 && (
                                    <div className="p-8 text-center text-gray-500 font-special text-xs">
                                        {mensagemListaVazia}
                                    </div>
                                )}
                            </div>
                        </PaperDiv>
                    </div>
                </div>

                <div className="w-full lg:w-2/3 h-auto lg:max-h-200">
                    {item_selecionado ? (
                        <div className="relative h-full group">
                            <PaperDiv className="flex flex-col h-full w-full">
                                {renderDetalhe({ item: item_selecionado, termoBusca: termo_raw })}
                            </PaperDiv>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full bg-gray-200/40 border-2 border-dashed border-gray-400 p-10 text-center">
                            <h3 className="font-special text-2xl text-gray-500">{tituloSelecaoVazia}</h3>
                            <p className="text-gray-500 mt-2">{mensagemSelecaoVazia}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
