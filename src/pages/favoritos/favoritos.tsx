import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { useFavoritos } from "@/context/favoritos-context";
import { useData, type Categoria } from "@/context/data-context";
import { usePaginacaoProgressiva } from "@/hooks/use-paginacao-progressiva";
import { Meh, Trash2 } from "lucide-react";
import { toast } from "@/stores/use-toast";
import ItemCard from "@/components/ui/item-card";
import PaginacaoSentinel from "@/components/ui/paginacao-sentinel";
import {
    calcularResumoBuild,
    exportarColecaoJson,
    lerColecaoJson,
    ORDEM_CATEGORIAS_COLECAO,
} from "@/lib/colecoes-io";
import { normalizarTexto } from "@/utils/search-utils";
import { classesGridCards, cn } from "@/lib/utils";
import ColecoesHeader, { type ModoVisualizacaoColecao } from "./components/colecoes-header";
import BuildSummary from "./components/build-summary";
import ColecaoCategoriaSection from "./components/colecao-categoria-section";

export default function Favoritos() {
    const {
        grupos,
        favoritos,
        criarGrupo,
        renomearGrupo,
        removerGrupo,
        adicionarFavorito,
        atualizarGruposFavorito,
        removerFavorito,
        getFavoritoDeItem,
    } = useFavoritos();
    const { poderes, rituais, equipamentos, origens, trilhas, regras, ameacas } = useData();

    const [search_params, setSearchParams] = useSearchParams();
    const grupo_url = search_params.get("grupo");
    const [grupo_manual, setGrupoManual] = useState<string>("todos");
    const grupo_ativo = useMemo(() => {
        if (grupo_url && grupos.some((g) => g.id === grupo_url)) return grupo_url;
        return grupo_manual;
    }, [grupo_url, grupos, grupo_manual]);

    const selecionarGrupo = (id: string) => {
        setGrupoManual(id);
        if (grupo_url) {
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete("grupo");
                    return next;
                },
                { replace: true }
            );
        }
    };
    const [busca, setBusca] = useState("");
    const [modo_visualizacao, setModoVisualizacao] =
        useState<ModoVisualizacaoColecao>("categorias");
    const [secoes_recolhidas, setSecoesRecolhidas] = useState<Record<string, boolean>>({});

    const itens_por_chave = useMemo(() => {
        const mapa = new Map<string, Record<string, unknown>>();
        const por_categoria: Record<Categoria, readonly Record<string, unknown>[]> = {
            poderes,
            rituais,
            equipamentos,
            origens,
            trilhas,
            regras,
            ameacas,
        };
        for (const [cat, lista] of Object.entries(por_categoria)) {
            for (const item of lista) {
                if (typeof item.id === "string") mapa.set(`${cat}:${item.id}`, item);
            }
        }
        return mapa;
    }, [poderes, rituais, equipamentos, origens, trilhas, regras, ameacas]);

    const contagem_por_grupo = useMemo(() => {
        const mapa = new Map<string, number>();
        for (const g of grupos) mapa.set(g.id, 0);
        for (const f of favoritos) {
            for (const gid of f.grupoIds) {
                mapa.set(gid, (mapa.get(gid) ?? 0) + 1);
            }
        }
        return mapa;
    }, [grupos, favoritos]);

    const grupo_ativo_obj = useMemo(
        () => (grupo_ativo === "todos" ? null : grupos.find((g) => g.id === grupo_ativo) ?? null),
        [grupos, grupo_ativo]
    );

    const favoritos_do_grupo = useMemo(() => {
        if (grupo_ativo === "todos") return favoritos;
        return favoritos.filter((f) => f.grupoIds.includes(grupo_ativo));
    }, [favoritos, grupo_ativo]);

    const busca_diferida = useDeferredValue(busca);

    const favoritos_filtrados = useMemo(() => {
        const termo = normalizarTexto(busca_diferida.trim());
        if (!termo) return favoritos_do_grupo;
        return favoritos_do_grupo.filter((f) => {
            const item = itens_por_chave.get(`${f.categoria}:${f.itemId}`);
            if (!item) return false;
            const texto = normalizarTexto(
                `${String(item.nome ?? "")} ${String(item.descricao ?? "")} ${f.categoria}`
            );
            return texto.includes(termo);
        });
    }, [favoritos_do_grupo, busca_diferida, itens_por_chave]);

    const { resolvidos, orfaos } = useMemo(() => {
        const res: { favorito: (typeof favoritos)[number]; item: Record<string, unknown> }[] = [];
        const miss: (typeof favoritos)[number][] = [];
        for (const fav of favoritos_filtrados) {
            const item = itens_por_chave.get(`${fav.categoria}:${fav.itemId}`);
            if (item) res.push({ favorito: fav, item });
            else miss.push(fav);
        }
        return { resolvidos: res, orfaos: miss };
    }, [favoritos_filtrados, itens_por_chave]);

    const resumo_build = useMemo(
        () =>
            calcularResumoBuild(
                resolvidos.map((r) => ({ categoria: r.favorito.categoria, item: r.item }))
            ),
        [resolvidos]
    );

    const grupos_por_categoria = useMemo(() => {
        return ORDEM_CATEGORIAS_COLECAO.map((cat) => ({
            id: cat.id,
            label: cat.label,
            itens: resolvidos.filter((r) => r.favorito.categoria === cat.id),
        })).filter((sec) => sec.itens.length > 0);
    }, [resolvidos]);

    const categorias_presentes = useMemo(
        () => grupos_por_categoria.map((g) => ({ id: g.id, label: g.label, count: g.itens.length })),
        [grupos_por_categoria]
    );

    const todas_expandidas = useMemo(
        () => grupos_por_categoria.every((g) => !secoes_recolhidas[g.id]),
        [grupos_por_categoria, secoes_recolhidas]
    );

    const { itensVisiveis: itens_visiveis, carregarMais, sentinelRef: sentinel_ref } =
        usePaginacaoProgressiva(favoritos_filtrados, { lote: 24 });

    const [imprimindo, setImprimindo] = useState(false);

    useEffect(() => {
        const aoIniciarImpressao = () => setImprimindo(true);
        const aoFinalizarImpressao = () => setImprimindo(false);
        window.addEventListener("beforeprint", aoIniciarImpressao);
        window.addEventListener("afterprint", aoFinalizarImpressao);
        return () => {
            window.removeEventListener("beforeprint", aoIniciarImpressao);
            window.removeEventListener("afterprint", aoFinalizarImpressao);
        };
    }, []);

    const handleImprimir = () => {
        flushSync(() => setImprimindo(true));
        window.print();
    };

    const handleCriarGrupo = async (nome: string) => {
        const grupo = await criarGrupo(nome);
        selecionarGrupo(grupo.id);
        toast.sucesso(`Coleção "${grupo.nome}" criada.`);
    };

    const handleRenomearGrupo = async (id: string, novo_nome: string) => {
        await renomearGrupo(id, novo_nome);
        toast.sucesso("Coleção renomeada.");
    };

    const handleRemoverGrupo = async (id: string) => {
        const alvo = grupos.find((g) => g.id === id);
        await removerGrupo(id);
        if (grupo_ativo === id) selecionarGrupo("todos");
        toast.info(alvo ? `Coleção "${alvo.nome}" removida.` : "Coleção removida.");
    };

    const handleToggleTodasSecoes = () => {
        if (todas_expandidas) {
            const mapa: Record<string, boolean> = {};
            for (const g of grupos_por_categoria) mapa[g.id] = true;
            setSecoesRecolhidas(mapa);
        } else {
            setSecoesRecolhidas({});
        }
    };

    const handleExportar = () => {
        exportarColecaoJson(grupo_ativo_obj, favoritos_do_grupo, itens_por_chave);
        toast.sucesso(
            grupo_ativo_obj
                ? `Coleção "${grupo_ativo_obj.nome}" exportada.`
                : "Coleções exportadas em JSON."
        );
    };

    const handleImportarArquivo = async (file: File) => {
        const texto = await file.text();
        const res = lerColecaoJson(texto);
        if (!res.ok) {
            toast.erro(res.erro);
            return;
        }

        const { colecao } = res;
        const nome_base = colecao.nome;
        const ja_existe_nome = grupos.some(
            (g) => normalizarTexto(g.nome) === normalizarTexto(nome_base)
        );
        const nome_final = ja_existe_nome ? `${nome_base} (importada)` : nome_base;
        const novo_grupo = await criarGrupo(nome_final);

        let encontrados = 0;
        let ausentes = 0;

        for (const entrada of colecao.itens) {
            const existe_na_base = itens_por_chave.has(`${entrada.categoria}:${entrada.itemId}`);
            if (existe_na_base) encontrados++;
            else ausentes++;

            const fav_existente = getFavoritoDeItem(entrada.itemId, entrada.categoria);
            if (fav_existente) {
                if (!fav_existente.grupoIds.includes(novo_grupo.id)) {
                    await atualizarGruposFavorito(fav_existente.id, [
                        ...fav_existente.grupoIds,
                        novo_grupo.id,
                    ]);
                }
            } else if (existe_na_base) {
                await adicionarFavorito(entrada.itemId, entrada.categoria, [novo_grupo.id]);
            }
        }

        selecionarGrupo(novo_grupo.id);
        toast.sucesso(
            `Coleção "${nome_final}" importada: ${encontrados} item(ns) vinculados${
                ausentes > 0 ? ` (${ausentes} ausente(s))` : ""
            }.`
        );
    };

    return (
        <div className="space-y-6 min-h-[85vh]">
            <div className="hidden print:block border-b-2 border-black pb-2 mb-4">
                <h1 className="font-special text-2xl uppercase text-black">
                    Visão do Oculto — {grupo_ativo_obj ? grupo_ativo_obj.nome : "Minhas Coleções"}
                </h1>
                <p className="text-xs text-gray-700">
                    {resolvidos.length} registro(s) • Impresso em{" "}
                    {new Date().toLocaleDateString("pt-BR")}
                </p>
            </div>

            <ColecoesHeader
                grupos={grupos}
                grupoAtivoId={grupo_ativo}
                grupoAtivoObj={grupo_ativo_obj}
                totalTodos={favoritos.length}
                contagemPorGrupo={contagem_por_grupo}
                totalVisivel={favoritos_filtrados.length}
                busca={busca}
                onBuscaChange={setBusca}
                modoVisualizacao={modo_visualizacao}
                onModoChange={setModoVisualizacao}
                totalCategoriasPresentes={categorias_presentes.length}
                todasExpandidas={todas_expandidas}
                onToggleTodasSecoes={handleToggleTodasSecoes}
                onSelecionarGrupo={selecionarGrupo}
                onCriarGrupo={handleCriarGrupo}
                onRenomearGrupo={handleRenomearGrupo}
                onRemoverGrupo={handleRemoverGrupo}
                onExportar={handleExportar}
                onImportarArquivo={handleImportarArquivo}
                onImprimir={handleImprimir}
            />

            <BuildSummary resumo={resumo_build} />

            {favoritos_filtrados.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 opacity-50">
                    <Meh className="size-16 mb-4" />
                    <p className="font-special text-2xl text-black">
                        {busca.trim() ? "Nenhum item encontrado nesta coleção." : "Nada por aqui (ainda)."}
                    </p>
                    {!busca.trim() && (
                        <p className="font-special text-black mt-2 text-center">
                            Clique no marca página ao lado dos itens
                            <br />
                            para salvá-los nesta pasta.
                        </p>
                    )}
                </div>
            ) : modo_visualizacao === "categorias" ? (
                <div className="space-y-8">
                    {grupos_por_categoria.map((sec) => (
                        <ColecaoCategoriaSection
                            key={sec.id}
                            categoria={sec.id}
                            label={sec.label}
                            itens={sec.itens}
                            expandida={imprimindo || !secoes_recolhidas[sec.id]}
                            expandAll={imprimindo}
                            onToggle={() =>
                                setSecoesRecolhidas((prev) => ({
                                    ...prev,
                                    [sec.id]: !prev[sec.id],
                                }))
                            }
                        />
                    ))}

                    {orfaos.length > 0 && (
                        <section className="space-y-3 print:hidden">
                            <h3 className="font-special text-base uppercase text-red-700 border-b border-dashed border-red-400 pb-1">
                                Itens não encontrados ({orfaos.length})
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {orfaos.map((favorito) => (
                                    <div
                                        key={favorito.id}
                                        className="relative p-5 bg-[url(/assets/paper.png)] border border-red-300 shadow-sm flex flex-col justify-between items-center text-center gap-3"
                                    >
                                        <Trash2 className="size-8 text-red-300" />
                                        <p className="font-special text-xs text-red-600 uppercase">
                                            Item não encontrado ou removido ({favorito.categoria})
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => removerFavorito(favorito.id)}
                                            className="text-xs underline text-red-800 font-bold cursor-pointer"
                                        >
                                            Remover este item
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            ) : (
                <div
                    className={cn(
                        classesGridCards((imprimindo ? favoritos_filtrados : itens_visiveis).length),
                        (imprimindo ? favoritos_filtrados : itens_visiveis).length <= 1
                            ? "print:grid-cols-1"
                            : "print:grid-cols-2 print:gap-4"
                    )}
                >
                    {(imprimindo ? favoritos_filtrados : itens_visiveis).map((favorito) => {
                        const item =
                            itens_por_chave.get(`${favorito.categoria}:${favorito.itemId}`) || null;

                        if (!item) {
                            return (
                                <div
                                    key={favorito.id}
                                    className="relative p-6 bg-[url(/assets/paper.png)] border border-red-300 shadow-md flex flex-col justify-between items-center text-center gap-4 print:hidden"
                                >
                                    <Trash2 className="size-10 text-red-300 mb-2" />
                                    <p className="font-special text-red-600 uppercase">
                                        Item não encontrado ou removido ({favorito.categoria})
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => removerFavorito(favorito.id)}
                                        className="text-sm underline text-red-800 font-bold cursor-pointer"
                                    >
                                        Remover este item
                                    </button>
                                </div>
                            );
                        }

                        return (
                            <div key={favorito.id} className="print:break-inside-avoid">
                                <ItemCard
                                    item={item}
                                    categoria={favorito.categoria}
                                    showCategory
                                    expandAll={imprimindo}
                                />
                            </div>
                        );
                    })}

                    <div className="col-span-full print:hidden">
                        <PaginacaoSentinel
                            sentinelRef={sentinel_ref}
                            visiveis={itens_visiveis.length}
                            total={favoritos_filtrados.length}
                            onCarregarMais={carregarMais}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
