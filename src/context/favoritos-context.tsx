import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { dbClear, dbDelete, dbGet, dbGetAllKeys, dbSet } from "@/lib/db";
import { chaveItem, type Categoria, type Favorito, type Grupo } from "@/lib/categorias";

interface FavoritosContextValue {
    grupos: Grupo[];
    favoritos: Favorito[];

    criarGrupo: (nome: string) => Promise<Grupo>;
    renomearGrupo: (id: string, novoNome: string) => Promise<void>;
    removerGrupo: (id: string) => Promise<void>;

    adicionarFavorito: (itemId: string, categoria: Categoria, grupoIds: string[]) => Promise<void>;
    removerFavorito: (favoritoId: string) => Promise<void>;
    atualizarGruposFavorito: (favoritoId: string, grupoIds: string[]) => Promise<void>;

    restaurarFavoritos: (
        novosGrupos: Grupo[],
        novosFavoritos: Favorito[],
        modo: "mesclar" | "substituir"
    ) => Promise<void>;
    limparFavoritos: () => Promise<void>;

    isFavoritado: (itemId: string, categoria: Categoria) => boolean;
    getFavoritoDeItem: (itemId: string, categoria: Categoria) => Favorito | null;
}

const FavoritosContext = createContext<FavoritosContextValue | null>(null);

export function FavoritosProvider({ children }: { children: ReactNode }) {
    const [grupos, setGrupos] = useState<Grupo[]>([]);
    const [favoritos, setFavoritos] = useState<Favorito[]>([]);

    const grupos_ref = useRef(grupos);
    const favoritos_ref = useRef(favoritos);

    useEffect(() => {
        grupos_ref.current = grupos;
    }, [grupos]);

    useEffect(() => {
        favoritos_ref.current = favoritos;
    }, [favoritos]);

    useEffect(() => {
        let cancelado = false;
        const carregar = async () => {
            const [chaves_grupos, chaves_favoritos] = await Promise.all([
                dbGetAllKeys("grupos"),
                dbGetAllKeys("favoritos"),
            ]);
            const [grupos_carregados, favoritos_carregados] = await Promise.all([
                Promise.all(chaves_grupos.map((chave) => dbGet<Grupo>("grupos", chave))),
                Promise.all(chaves_favoritos.map((chave) => dbGet<Favorito>("favoritos", chave))),
            ]);

            if (cancelado) return;
            setGrupos(
                grupos_carregados
                    .filter((g): g is Grupo => Boolean(g))
                    .sort((a, b) => a.criadoEm - b.criadoEm)
            );
            setFavoritos(
                favoritos_carregados
                    .filter((f): f is Favorito => Boolean(f))
                    .sort((a, b) => b.adicionadoEm - a.adicionadoEm)
            );
        };
        carregar();
        return () => {
            cancelado = true;
        };
    }, []);

    const favoritos_por_chave = useMemo(() => {
        const mapa = new Map<string, Favorito>();
        for (const fav of favoritos) {
            mapa.set(chaveItem(fav.categoria, fav.itemId), fav);
        }
        return mapa;
    }, [favoritos]);

    const criarGrupo = useCallback(async (nome: string) => {
        const novo_grupo: Grupo = { id: crypto.randomUUID(), nome, criadoEm: Date.now() };
        await dbSet("grupos", novo_grupo.id, novo_grupo);
        setGrupos((prev) => [...prev, novo_grupo]);
        return novo_grupo;
    }, []);

    const renomearGrupo = useCallback(async (id: string, novo_nome: string) => {
        const grupo = grupos_ref.current.find((g) => g.id === id);
        if (!grupo) return;
        const grupo_atualizado = { ...grupo, nome: novo_nome };
        await dbSet("grupos", id, grupo_atualizado);
        setGrupos((prev) => prev.map((g) => (g.id === id ? grupo_atualizado : g)));
    }, []);

    const atualizarGruposFavorito = useCallback(async (favorito_id: string, grupo_ids: string[]) => {
        const favorito = favoritos_ref.current.find((f) => f.id === favorito_id);
        if (!favorito) return;
        const favorito_atualizado = { ...favorito, grupoIds: grupo_ids };
        await dbSet("favoritos", favorito_id, favorito_atualizado);
        setFavoritos((prev) => prev.map((f) => (f.id === favorito_id ? favorito_atualizado : f)));
    }, []);

    const removerGrupo = useCallback(async (id: string) => {
        const afetados = favoritos_ref.current.filter((f) => f.grupoIds.includes(id));
        const operacoes: Promise<void>[] = [dbDelete("grupos", id)];
        const ids_removidos = new Set<string>();
        const atualizados_por_id = new Map<string, Favorito>();

        for (const fav of afetados) {
            const novos_grupo_ids = fav.grupoIds.filter((gid) => gid !== id);
            if (novos_grupo_ids.length === 0) {
                ids_removidos.add(fav.id);
                operacoes.push(dbDelete("favoritos", fav.id));
            } else {
                const atualizado = { ...fav, grupoIds: novos_grupo_ids };
                atualizados_por_id.set(fav.id, atualizado);
                operacoes.push(dbSet("favoritos", fav.id, atualizado));
            }
        }

        await Promise.all(operacoes);
        setGrupos((prev) => prev.filter((g) => g.id !== id));
        if (ids_removidos.size > 0 || atualizados_por_id.size > 0) {
            setFavoritos((prev) =>
                prev
                    .filter((fav) => !ids_removidos.has(fav.id))
                    .map((fav) => atualizados_por_id.get(fav.id) ?? fav)
            );
        }
    }, []);

    const adicionarFavorito = useCallback(async (item_id: string, categoria: Categoria, grupo_ids: string[]) => {
        const novo_favorito: Favorito = {
            id: crypto.randomUUID(),
            itemId: item_id,
            categoria,
            grupoIds: grupo_ids,
            adicionadoEm: Date.now(),
        };
        await dbSet("favoritos", novo_favorito.id, novo_favorito);
        setFavoritos((prev) => [novo_favorito, ...prev]);
    }, []);

    const removerFavorito = useCallback(async (favorito_id: string) => {
        await dbDelete("favoritos", favorito_id);
        setFavoritos((prev) => prev.filter((f) => f.id !== favorito_id));
    }, []);

    const limparFavoritos = useCallback(async () => {
        await Promise.all([dbClear("grupos"), dbClear("favoritos")]);
        setGrupos([]);
        setFavoritos([]);
    }, []);

    const restaurarFavoritos = useCallback(
        async (novos_grupos: Grupo[], novos_favoritos: Favorito[], modo: "mesclar" | "substituir") => {
            if (modo === "substituir") {
                await Promise.all([dbClear("grupos"), dbClear("favoritos")]);
                await Promise.all([
                    ...novos_grupos.map((g) => dbSet("grupos", g.id, g)),
                    ...novos_favoritos.map((f) => dbSet("favoritos", f.id, f)),
                ]);
                setGrupos([...novos_grupos].sort((a, b) => a.criadoEm - b.criadoEm));
                setFavoritos([...novos_favoritos].sort((a, b) => b.adicionadoEm - a.adicionadoEm));
                return;
            }

            const operacoes: Promise<void>[] = [];
            const mapa_grupos = new Map<string, Grupo>();
            for (const g of grupos_ref.current) mapa_grupos.set(g.id, g);
            for (const g of novos_grupos) {
                if (!mapa_grupos.has(g.id)) {
                    mapa_grupos.set(g.id, g);
                    operacoes.push(dbSet("grupos", g.id, g));
                }
            }

            const mapa_fav_por_chave = new Map<string, Favorito>();
            for (const fav of favoritos_ref.current) {
                mapa_fav_por_chave.set(chaveItem(fav.categoria, fav.itemId), fav);
            }
            for (const fav of novos_favoritos) {
                const chave = chaveItem(fav.categoria, fav.itemId);
                const existente = mapa_fav_por_chave.get(chave);
                if (existente) {
                    const grupo_ids_unidos = Array.from(new Set([...existente.grupoIds, ...fav.grupoIds]));
                    const atualizado = { ...existente, grupoIds: grupo_ids_unidos };
                    mapa_fav_por_chave.set(chave, atualizado);
                    operacoes.push(dbSet("favoritos", atualizado.id, atualizado));
                } else {
                    mapa_fav_por_chave.set(chave, fav);
                    operacoes.push(dbSet("favoritos", fav.id, fav));
                }
            }

            await Promise.all(operacoes);
            setGrupos(Array.from(mapa_grupos.values()).sort((a, b) => a.criadoEm - b.criadoEm));
            setFavoritos(
                Array.from(mapa_fav_por_chave.values()).sort((a, b) => b.adicionadoEm - a.adicionadoEm)
            );
        },
        []
    );

    const isFavoritado = useCallback(
        (item_id: string, categoria: Categoria) => favoritos_por_chave.has(chaveItem(categoria, item_id)),
        [favoritos_por_chave]
    );

    const getFavoritoDeItem = useCallback(
        (item_id: string, categoria: Categoria) =>
            favoritos_por_chave.get(chaveItem(categoria, item_id)) ?? null,
        [favoritos_por_chave]
    );

    const valor = useMemo<FavoritosContextValue>(
        () => ({
            grupos,
            favoritos,
            criarGrupo,
            renomearGrupo,
            removerGrupo,
            adicionarFavorito,
            removerFavorito,
            atualizarGruposFavorito,
            restaurarFavoritos,
            limparFavoritos,
            isFavoritado,
            getFavoritoDeItem,
        }),
        [
            grupos,
            favoritos,
            criarGrupo,
            renomearGrupo,
            removerGrupo,
            adicionarFavorito,
            removerFavorito,
            atualizarGruposFavorito,
            restaurarFavoritos,
            limparFavoritos,
            isFavoritado,
            getFavoritoDeItem,
        ]
    );

    return <FavoritosContext.Provider value={valor}>{children}</FavoritosContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFavoritos() {
    const context = useContext(FavoritosContext);
    if (!context) throw new Error("useFavoritos deve ser usado dentro de FavoritosProvider");
    return context;
}
