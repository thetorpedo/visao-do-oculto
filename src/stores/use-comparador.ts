import { create } from "zustand";
import type { Categoria } from "@/context/data-context";

export const MAX_ITENS_COMPARADOR = 3;

export interface ItemComparacao {
    chave: string;
    id: string;
    categoria: Categoria;
    nome: string;
    item: Record<string, unknown>;
}

interface ComparadorState {
    itens: ItemComparacao[];
    modalAberto: boolean;

    toggleItem: (categoria: Categoria, item: Record<string, unknown>) => void;
    removerItem: (chave: string) => void;
    limpar: () => void;
    abrirModal: () => void;
    fecharModal: () => void;
}

export const chaveComparacao = (categoria: Categoria, id: string) => `${categoria}:${id}`;

export const useComparador = create<ComparadorState>((set) => ({
    itens: [],
    modalAberto: false,

    toggleItem: (categoria, item) =>
        set((state) => {
            const id = String(item.id ?? "");
            if (!id) return state;
            const chave = chaveComparacao(categoria, id);
            const existe = state.itens.some((i) => i.chave === chave);
            if (existe) {
                const restantes = state.itens.filter((i) => i.chave !== chave);
                return {
                    itens: restantes,
                    modalAberto: restantes.length >= 2 ? state.modalAberto : false,
                };
            }
            if (state.itens.length >= MAX_ITENS_COMPARADOR) {
                return state;
            }
            return {
                itens: [
                    ...state.itens,
                    {
                        chave,
                        id,
                        categoria,
                        nome: String(item.nome ?? "Sem nome"),
                        item,
                    },
                ],
            };
        }),

    removerItem: (chave) =>
        set((state) => {
            const restantes = state.itens.filter((i) => i.chave !== chave);
            return {
                itens: restantes,
                modalAberto: restantes.length >= 2 ? state.modalAberto : false,
            };
        }),

    limpar: () => set({ itens: [], modalAberto: false }),

    abrirModal: () =>
        set((state) => (state.itens.length >= 2 ? { modalAberto: true } : state)),

    fecharModal: () => set({ modalAberto: false }),
}));
