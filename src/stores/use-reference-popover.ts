import { create } from "zustand";
import type { ReferenciaItem } from "@/lib/reference-index";

interface ReferencePopoverState {
    aberto: boolean;
    travado: boolean;
    matches: ReferenciaItem[];
    indiceAtivo: number;
    anchorRect: DOMRect | null;

    agendarHover: (matches: ReferenciaItem[], rect: DOMRect) => void;
    abrirClique: (matches: ReferenciaItem[], rect: DOMRect) => void;
    agendarFechar: () => void;
    cancelarTimers: () => void;
    fechar: () => void;
    setIndiceAtivo: (idx: number) => void;
}

let timer_abrir: ReturnType<typeof setTimeout> | null = null;
let timer_fechar: ReturnType<typeof setTimeout> | null = null;

function limparTimers() {
    if (timer_abrir) {
        clearTimeout(timer_abrir);
        timer_abrir = null;
    }
    if (timer_fechar) {
        clearTimeout(timer_fechar);
        timer_fechar = null;
    }
}

export const useReferencePopover = create<ReferencePopoverState>((set, get) => ({
    aberto: false,
    travado: false,
    matches: [],
    indiceAtivo: 0,
    anchorRect: null,

    agendarHover: (matches, rect) => {
        if (get().travado) return;
        limparTimers();
        timer_abrir = setTimeout(() => {
            if (get().travado) return;
            set({
                aberto: true,
                travado: false,
                matches,
                indiceAtivo: 0,
                anchorRect: rect,
            });
        }, 160);
    },

    abrirClique: (matches, rect) => {
        limparTimers();
        set({
            aberto: true,
            travado: true,
            matches,
            indiceAtivo: 0,
            anchorRect: rect,
        });
    },

    agendarFechar: () => {
        const estado_atual = get();
        if (estado_atual.travado) return;
        if (timer_abrir) {
            clearTimeout(timer_abrir);
            timer_abrir = null;
        }
        if (!estado_atual.aberto) return;
        if (timer_fechar) clearTimeout(timer_fechar);
        timer_fechar = setTimeout(() => {
            const atual = get();
            if (atual.travado || !atual.aberto) return;
            set({ aberto: false, matches: [], anchorRect: null, indiceAtivo: 0 });
        }, 180);
    },

    cancelarTimers: () => {
        limparTimers();
    },

    fechar: () => {
        limparTimers();
        if (!get().aberto && !get().travado) return;
        set({
            aberto: false,
            travado: false,
            matches: [],
            indiceAtivo: 0,
            anchorRect: null,
        });
    },

    setIndiceAtivo: (idx) => {
        limparTimers();
        set({ indiceAtivo: idx, travado: true });
    },
}));
