import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useFiltros, type ConfigFiltro } from "@/hooks/use-filtros";
import { usePaginacaoProgressiva } from "@/hooks/use-paginacao-progressiva";
import { useViewMode } from "@/hooks/use-view-mode";
import { useUI } from "@/context/ui-context";
import FilterPanel from "@/components/filter/filter-panel";
import ItemCard from "@/components/ui/item-card";
import CompactListView, { type CategoriaLista } from "@/components/ui/compact-list-view";
import PaginacaoSentinel from "@/components/ui/paginacao-sentinel";
import { criarIndiceBusca, filtrarEOrdenarComIndice } from "@/utils/search-utils";
import { aplicarOrdenacao, ORDENACAO_BASICA, type OpcaoOrdenacao } from "@/utils/sort-utils";
import { classesGridCards } from "@/lib/utils";

const TAMANHO_LOTE_PADRAO = 24;

interface CatalogPageProps<T extends { id: string; nome: string } & Record<string, unknown>> {
    categoria: CategoriaLista;
    itens: readonly T[];
    itensParaIndice?: readonly T[];
    configsFiltro: ConfigFiltro[];
    extrairCamposBusca: (item: T) => (string | null | undefined)[];
    opcoesOrdenacao?: OpcaoOrdenacao[];
    comparadoresOrdenacao?: Record<string, (a: T, b: T) => number>;
    labelPlural: string;
    mensagemVazia: string;
    renderCabecalhoFiltros?: (acoes: { limparTudo: () => void; resetOrdenacao: () => void }) => ReactNode;
}

export default function CatalogPage<T extends { id: string; nome: string } & Record<string, unknown>>({
    categoria,
    itens,
    itensParaIndice,
    configsFiltro,
    extrairCamposBusca,
    opcoesOrdenacao = ORDENACAO_BASICA,
    comparadoresOrdenacao,
    labelPlural,
    mensagemVazia,
    renderCabecalhoFiltros,
}: CatalogPageProps<T>) {
    const { abrirCriar } = useUI();
    const [ordenacao, setOrdenacao] = useState("padrao");
    const [modo_visualizacao, setModoVisualizacao] = useViewMode();

    const filtros = useFiltros(itens as T[], configsFiltro);
    const fonte_indice = itensParaIndice ?? itens;

    const indice_busca = useMemo(
        () => criarIndiceBusca(fonte_indice, extrairCamposBusca),
        [fonte_indice, extrairCamposBusca]
    );

    const itens_exibidos = useMemo(() => {
        const base = filtrarEOrdenarComIndice(filtros.dadosFiltrados, filtros.buscaDiferida, indice_busca);
        return aplicarOrdenacao(base, ordenacao, comparadoresOrdenacao);
    }, [filtros.dadosFiltrados, filtros.buscaDiferida, indice_busca, ordenacao, comparadoresOrdenacao]);

    const { itensVisiveis: itens_visiveis, carregarMais, sentinelRef: sentinel_ref } = usePaginacaoProgressiva(
        itens_exibidos,
        { lote: TAMANHO_LOTE_PADRAO }
    );

    const resetOrdenacao = useCallback(() => setOrdenacao("padrao"), []);
    const handleCriarNovo = useCallback(() => abrirCriar(categoria), [abrirCriar, categoria]);

    const painel_filtros = (
        <FilterPanel
            {...filtros}
            opcoesOrdenacao={opcoesOrdenacao}
            ordenacao={ordenacao}
            onOrdenacaoChange={setOrdenacao}
            modoVisualizacao={modo_visualizacao}
            onModoVisualizacaoChange={setModoVisualizacao}
            placeholder={`Buscando entre ${itens_exibidos.length} ${labelPlural}...`}
            totalItens={itens_exibidos.length}
            onCriarNovo={handleCriarNovo}
        />
    );

    return (
        <div className="space-y-6">
            {renderCabecalhoFiltros ? (
                <div className="relative -mt-2 sm:-mt-6 dark:mt-0!">
                    {renderCabecalhoFiltros({ limparTudo: filtros.limparTudo, resetOrdenacao })}
                    <div className="relative z-10 flex flex-col gap-5">{painel_filtros}</div>
                </div>
            ) : (
                painel_filtros
            )}

            {itens_exibidos.length === 0 ? (
                <div className="text-center py-10 text-black/50 font-special text-xl">
                    {mensagemVazia}
                </div>
            ) : modo_visualizacao === "lista" ? (
                <div className="space-y-4">
                    <CompactListView itens={itens_visiveis} categoria={categoria} />
                    <PaginacaoSentinel
                        sentinelRef={sentinel_ref}
                        visiveis={itens_visiveis.length}
                        total={itens_exibidos.length}
                        onCarregarMais={carregarMais}
                    />
                </div>
            ) : (
                <div className={classesGridCards(itens_visiveis.length)}>
                    {itens_visiveis.map((item) => (
                        <ItemCard key={item.id} item={item} categoria={categoria} />
                    ))}
                    <div className="col-span-full">
                        <PaginacaoSentinel
                            sentinelRef={sentinel_ref}
                            visiveis={itens_visiveis.length}
                            total={itens_exibidos.length}
                            onCarregarMais={carregarMais}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
