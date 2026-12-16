import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Categoria } from "@/lib/categorias";
import {
    carregarPreferencias,
    normalizarPreferencias,
    PREFERENCIAS_PADRAO,
    salvarPreferencias,
    type PreferenciasUsuario,
} from "@/lib/preferencias";
import { useUiModals } from "@/stores/use-ui-modals";

export type Tema = "claro" | "estrangeiro";

const CHAVE_TEMA_STORAGE = "vdo-tema";

interface UIContextValue {
    tema: Tema;
    setTema: (tema: Tema) => void;
    toggleTema: () => void;

    preferencias: PreferenciasUsuario;
    atualizarPreferencias: (
        atualizador: PreferenciasUsuario | ((prev: PreferenciasUsuario) => PreferenciasUsuario)
    ) => void;
    resetarPreferencias: () => void;

    abrirLeitor: (fonteId: string, pagina: number | "~") => void;
    abrirCriar: (categoria: Categoria) => void;
    abrirEditar: (categoria: Categoria, item: Record<string, unknown>) => void;
    abrirPinEscudo: (categoria: Categoria, itemId: string, nome: string) => void;
}

const UIContext = createContext<UIContextValue | null>(null);

const abrirLeitor = (fonte_id: string, pagina: number | "~") =>
    useUiModals.getState().abrirLeitor(fonte_id, pagina);
const abrirCriar = (categoria: Categoria) =>
    useUiModals.getState().abrirCriar(categoria);
const abrirEditar = (categoria: Categoria, item: Record<string, unknown>) =>
    useUiModals.getState().abrirEditar(categoria, item);
const abrirPinEscudo = (categoria: Categoria, item_id: string, nome: string) =>
    useUiModals.getState().abrirPinEscudo(categoria, item_id, nome);

export function UIProvider({ children }: { children: ReactNode }) {
    const [tema, setTemaState] = useState<Tema>(() => {
        const salvo = localStorage.getItem(CHAVE_TEMA_STORAGE);
        return salvo === "estrangeiro" ? "estrangeiro" : "claro";
    });

    const [preferencias, setPreferencias] = useState<PreferenciasUsuario>(carregarPreferencias);

    useEffect(() => {
        const root = document.documentElement;
        if (tema === "estrangeiro") {
            root.classList.add("dark");
        } else {
            root.classList.remove("dark");
        }
        localStorage.setItem(CHAVE_TEMA_STORAGE, tema);
    }, [tema]);

    useEffect(() => {
        salvarPreferencias(preferencias);
    }, [preferencias]);

    const setTema = useCallback((novo_tema: Tema) => {
        setTemaState(novo_tema === "estrangeiro" ? "estrangeiro" : "claro");
    }, []);

    const toggleTema = useCallback(() => {
        setTemaState((prev) => (prev === "claro" ? "estrangeiro" : "claro"));
    }, []);

    const atualizarPreferencias = useCallback(
        (
            atualizador: PreferenciasUsuario | ((prev: PreferenciasUsuario) => PreferenciasUsuario)
        ) => {
            setPreferencias((prev) => {
                const proximo =
                    typeof atualizador === "function" ? atualizador(prev) : atualizador;
                return normalizarPreferencias(proximo);
            });
        },
        []
    );

    const resetarPreferencias = useCallback(() => {
        setPreferencias(structuredClone(PREFERENCIAS_PADRAO));
    }, []);

    const valor_contexto = useMemo<UIContextValue>(
        () => ({
            tema,
            setTema,
            toggleTema,
            preferencias,
            atualizarPreferencias,
            resetarPreferencias,
            abrirLeitor,
            abrirCriar,
            abrirEditar,
            abrirPinEscudo,
        }),
        [tema, setTema, toggleTema, preferencias, atualizarPreferencias, resetarPreferencias]
    );

    return <UIContext.Provider value={valor_contexto}>{children}</UIContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useUI() {
    const ctx = useContext(UIContext);
    if (!ctx) throw new Error("useUI deve ser usado dentro de UIProvider");
    return ctx;
}
