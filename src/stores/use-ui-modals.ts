import { create } from "zustand";
import type { Categoria } from "@/lib/categorias";

export interface LeitorState {
    fonteId: string;
    pagina: number | "~";
    isOpen: boolean;
}

export interface ModalState {
    categoria: Categoria | null;
    itemInicial: Record<string, unknown> | null;
    isOpen: boolean;
}

export interface PinEscudoState {
    categoria: Categoria | null;
    itemId: string;
    nome: string;
    isOpen: boolean;
}

interface UiModalsStore {
    leitor: LeitorState;
    modal: ModalState;
    pinEscudo: PinEscudoState;

    abrirLeitor: (fonteId: string, pagina: number | "~") => void;
    fecharLeitor: () => void;
    abrirCriar: (categoria: Categoria) => void;
    abrirEditar: (categoria: Categoria, item: Record<string, unknown>) => void;
    fecharModal: () => void;
    abrirPinEscudo: (categoria: Categoria, itemId: string, nome: string) => void;
    fecharPinEscudo: () => void;
}

export const useUiModals = create<UiModalsStore>((set) => ({
    leitor: { fonteId: "", pagina: 0, isOpen: false },
    modal: { categoria: null, itemInicial: null, isOpen: false },
    pinEscudo: { categoria: null, itemId: "", nome: "", isOpen: false },

    abrirLeitor: (fonteId, pagina) => set({ leitor: { fonteId, pagina, isOpen: true } }),
    fecharLeitor: () => set((state) => ({ leitor: { ...state.leitor, isOpen: false } })),

    abrirCriar: (categoria) => set({ modal: { categoria, itemInicial: null, isOpen: true } }),
    abrirEditar: (categoria, item) => set({ modal: { categoria, itemInicial: item, isOpen: true } }),
    fecharModal: () => set({ modal: { categoria: null, itemInicial: null, isOpen: false } }),

    abrirPinEscudo: (categoria, itemId, nome) =>
        set({ pinEscudo: { categoria, itemId, nome, isOpen: true } }),
    fecharPinEscudo: () => set((state) => ({ pinEscudo: { ...state.pinEscudo, isOpen: false } })),
}));
