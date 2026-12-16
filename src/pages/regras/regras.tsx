import { useCallback, useMemo, useState } from "react";
import Source from "@/components/ui/source";
import ItemActionsBar from "@/components/ui/item-actions-bar";
import { ItemNoteBox } from "@/components/ui/item-note";
import HighlightText from "@/components/ui/highlight-text";
import MarkdownRenderer from "@/components/ui/markdown-renderer";
import SplitCatalogLayout, { type HighlightRegexes } from "@/components/catalog/split-catalog-layout";
import { AutoLinkProvider } from "@/context/auto-link-context";
import { useData } from "@/context/data-context";
import { useUI } from "@/context/ui-context";
import type { ConfigFiltro } from "@/hooks/use-filtros";
import { parsePaginaParaLeitor } from "@/lib/categorias";
import type { Regra } from "@/lib/schemas";
import { BADGE_CLASS, estiloBadgeTipo } from "@/utils/badge-utils";
import {
    criarRegexSemAcento,
    encontrarIndiceSemAcento,
    normalizarTexto,
    removerMarkdown,
    type ItemIndexadoFuse,
} from "@/utils/search-utils";

const MARK_LISTA_CLASS = "bg-yellow-200 text-gray-900 font-semibold px-0.5 rounded-sm";

const CONFIGS_FILTRO: ConfigFiltro[] = [
    { id: "categoria", label: "Categorias", opcoes: "auto", match: "array" },
    { id: "fonteLivro", label: "Fonte", opcoes: "auto", match: "partial" },
];

type RegraIndexada = Regra & {
    descricaoLimpa: string;
};

const extrairCamposBusca = (regra: RegraIndexada) => [regra.nome, regra.descricaoLimpa];

const mapearParaFuse = (regra: RegraIndexada): ItemIndexadoFuse<RegraIndexada> => ({
    item: regra,
    nomeNorm: normalizarTexto(regra.nome),
    descricaoNorm: normalizarTexto(regra.descricaoLimpa),
});

function resolverRegexNome(nome: string, highlight: HighlightRegexes): RegExp | null {
    if (!highlight.regexExato) return null;
    if (encontrarIndiceSemAcento(nome, highlight.termoRaw) !== -1) return highlight.regexExato;
    return highlight.regexTruncado ?? highlight.regexExato;
}

function SnippetRegra({ textoLimpo, highlight }: { textoLimpo: string; highlight: HighlightRegexes }) {
    const termo_bruto = highlight.termoRaw;
    if (termo_bruto.length < 2) {
        return <>{textoLimpo.length > 60 ? `${textoLimpo.slice(0, 60)}...` : textoLimpo}</>;
    }

    let termo_alvo = termo_bruto;
    let inicio = encontrarIndiceSemAcento(textoLimpo, termo_alvo);
    let regex_usado = highlight.regexExato;

    if (inicio === -1 && termo_bruto.length > 3) {
        termo_alvo = termo_bruto.slice(0, Math.max(3, termo_bruto.length - 2));
        inicio = encontrarIndiceSemAcento(textoLimpo, termo_alvo);
        regex_usado = criarRegexSemAcento(termo_alvo, "gi");
    }

    if (inicio === -1) {
        return <>{textoLimpo.length > 60 ? `${textoLimpo.slice(0, 60)}...` : textoLimpo}</>;
    }

    const fim = inicio + termo_alvo.length;
    const ponto_inicial = Math.max(0, inicio - 15);
    const ponto_final = Math.min(textoLimpo.length, fim + 35);
    const trecho = textoLimpo.slice(ponto_inicial, ponto_final);

    return (
        <>
            {ponto_inicial > 0 ? "..." : ""}
            <HighlightText text={trecho} regex={regex_usado} markClassName={MARK_LISTA_CLASS} />
            {ponto_final < textoLimpo.length ? "..." : ""}
        </>
    );
}

function DetalheRegra({ regra, termoBusca }: { regra: Regra; termoBusca: string }) {
    const { fontesIndex } = useData();
    const { abrirEditar, abrirLeitor } = useUI();
    const [editando_nota_id, setEditandoNotaId] = useState<string | null>(null);
    const editando_nota = editando_nota_id === regra.id;

    const handleToggleNota = useCallback(
        () => setEditandoNotaId((atual) => (atual === regra.id ? null : regra.id)),
        [regra.id]
    );
    const handleIniciarNota = useCallback(() => setEditandoNotaId(regra.id), [regra.id]);
    const handleFecharNota = useCallback(() => setEditandoNotaId(null), []);
    const handleEditar = useCallback(() => abrirEditar("regras", regra), [abrirEditar, regra]);

    const fonte_config = fontesIndex.get(regra.fonteLivro);
    const pagina_leitor = parsePaginaParaLeitor(regra.fontePagina);

    const descricao_exibida = useMemo(() => {
        if (termoBusca.length < 2) return regra.descricao;
        let termo_valido = termoBusca;
        if (encontrarIndiceSemAcento(regra.descricao, termo_valido) === -1 && termo_valido.length > 4) {
            termo_valido = termoBusca.slice(0, termoBusca.length - 1);
        }
        if (encontrarIndiceSemAcento(regra.descricao, termo_valido) === -1 && termo_valido.length > 4) {
            termo_valido = termoBusca.slice(0, termoBusca.length - 2);
        }
        const regex = criarRegexSemAcento(termo_valido, "gi");
        if (!regex) return regra.descricao;
        return regra.descricao.replace(
            regex,
            '<mark class="bg-yellow-200 text-gray-900 px-0.5 rounded-sm font-semibold">$1</mark>'
        );
    }, [regra.descricao, termoBusca]);

    return (
        <>
            <div className="mb-4 border-b border-gray-400 border-dashed pb-4 shrink-0">
                <div className="flex justify-between items-start mb-4 gap-2">
                    <h2 className="text-3xl sm:text-4xl font-special text-gray-900 leading-tight">
                        {regra.nome}
                    </h2>

                    <ItemActionsBar
                        categoria="regras"
                        itemId={regra.id}
                        nome={regra.nome}
                        item={regra as unknown as Record<string, unknown>}
                        onToggleNota={handleToggleNota}
                        onEditar={handleEditar}
                        className="flex flex-row gap-1 shrink-0 print:hidden"
                    />
                </div>

                <div className="flex flex-wrap gap-4 items-center justify-between">
                    <div className="flex gap-2">
                        {regra.categoria.map((cat) => (
                            <span key={cat} className={`${BADGE_CLASS} ${estiloBadgeTipo("default")}`}>
                                {cat}
                            </span>
                        ))}
                    </div>
                    <div className="shrink-0 [&>div]:mt-0 [&>div]:pt-0 [&>div]:border-none">
                        <Source
                            fonte={regra.fonteLivro}
                            pagina={regra.fontePagina}
                            onOpenReader={() =>
                                abrirLeitor(fonte_config?.id ?? regra.fonteLivro, pagina_leitor)
                            }
                        />
                    </div>
                </div>
            </div>

            <div className="flex-1 min-h-0 mb-2 overflow-y-auto pr-2">
                <AutoLinkProvider excludeId={regra.id} origemNome={regra.nome}>
                    <MarkdownRenderer content={descricao_exibida} />
                </AutoLinkProvider>
                <ItemNoteBox
                    categoria="regras"
                    itemId={regra.id}
                    editando={editando_nota}
                    onIniciarEdicao={handleIniciarNota}
                    onFecharEdicao={handleFecharNota}
                />
            </div>
        </>
    );
}

export default function Regras() {
    const { regras } = useData();

    const regras_indexadas = useMemo<RegraIndexada[]>(
        () =>
            regras.map((regra) => ({
                ...regra,
                descricaoLimpa: removerMarkdown(regra.descricao),
            })),
        [regras]
    );

    return (
        <SplitCatalogLayout
            categoria="regras"
            itens={regras_indexadas}
            configsFiltro={CONFIGS_FILTRO}
            extrairCamposBusca={extrairCamposBusca}
            mapearParaFuse={mapearParaFuse}
            labelPlural="regras"
            mensagemListaVazia="Nenhuma regra atende a estes filtros."
            tituloSelecaoVazia="Nenhuma Regra Selecionada"
            mensagemSelecaoVazia="Filtre ou selecione um item na lista ao lado para expandir seu conteúdo."
            classeContainerLista="flex flex-col border-t border-gray-200"
            renderItemLista={({ item: regra, estaSelecionado, onSelecionar, highlight }) => {
                const regex_nome = resolverRegexNome(regra.nome, highlight);

                return (
                    <div
                        key={regra.id}
                        role="button"
                        tabIndex={0}
                        onClick={onSelecionar}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                onSelecionar();
                            }
                        }}
                        className={`group flex flex-col py-1 px-2 text-left transition-all border-b border-gray-200 cursor-pointer select-none relative ${
                            estaSelecionado
                                ? "bg-gray-300/70 text-gray-900 shadow-sm"
                                : "hover:bg-gray-100/80 text-gray-700"
                        }`}
                    >
                        <div className="flex justify-between items-center gap-2 w-full min-w-0">
                            <span
                                className={`text-xs tracking-wide text-black truncate leading-relaxed ${
                                    estaSelecionado ? "font-bold" : "font-medium"
                                }`}
                            >
                                <HighlightText
                                    text={regra.nome}
                                    regex={regex_nome}
                                    markClassName={MARK_LISTA_CLASS}
                                />
                            </span>

                            <div className="flex items-center gap-0.5 shrink-0 ml-auto">
                                <div className="hidden sm:flex gap-0.5 max-w-40 overflow-hidden truncate whitespace-nowrap">
                                    {regra.categoria.slice(0, 2).map((cat) => (
                                        <span
                                            key={cat}
                                            className="text-[10px] max-w-20 font-semibold truncate uppercase tracking-tight text-black/60 bg-black/10 border-gray-400/50 px-1 py-0"
                                        >
                                            {cat}
                                        </span>
                                    ))}
                                </div>
                                <span className="font-semibold text-[10px] border border-dashed tracking-tight text-gray-600 bg-white/80 border-gray-400/70 px-1">
                                    {regra.fonteLivro}
                                </span>
                            </div>
                        </div>

                        {highlight.termoRaw.length >= 2 && (
                            <div className="text-[11px] text-gray-500 font-normal leading-normal mt-0.5 mb-0.5 border-l-2 border-gray-400/30 pl-1.5 truncate max-w-full">
                                <SnippetRegra textoLimpo={regra.descricaoLimpa} highlight={highlight} />
                            </div>
                        )}
                    </div>
                );
            }}
            renderDetalhe={({ item, termoBusca }) => (
                <DetalheRegra regra={item} termoBusca={termoBusca} />
            )}
        />
    );
}
