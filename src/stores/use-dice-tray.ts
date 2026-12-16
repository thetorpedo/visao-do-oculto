import { create } from "zustand";
import { rolarExpressao, type ResultadoRolagemGlobal } from "@/lib/dice";

const MAX_HISTORICO = 25;

interface DiceTrayState {
    aberto: boolean;
    historicoAberto: boolean;
    historico: ResultadoRolagemGlobal[];

    rolar: (
        formula: string,
        meta?: { label?: string; origem?: string; manterMaiorD20?: boolean }
    ) => ResultadoRolagemGlobal | null;
    rerolar: (rolagem: ResultadoRolagemGlobal) => void;
    alternarHistorico: () => void;
    limparHistorico: () => void;
    fechar: () => void;
}

export const useDiceTray = create<DiceTrayState>((set) => ({
    aberto: false,
    historicoAberto: false,
    historico: [],

    rolar: (formula, meta) => {
        const res = rolarExpressao(formula, meta);
        if (!res) return null;
        set((state) => ({
            aberto: true,
            historico: [res, ...state.historico].slice(0, MAX_HISTORICO),
        }));
        return res;
    },

    rerolar: (rolagem) => {
        const res = rolarExpressao(rolagem.formula, {
            label: rolagem.label,
            origem: rolagem.origem,
        });
        if (!res) return;
        set((state) => ({
            aberto: true,
            historico: [res, ...state.historico].slice(0, MAX_HISTORICO),
        }));
    },

    alternarHistorico: () => set((state) => ({ historicoAberto: !state.historicoAberto })),

    limparHistorico: () => set({ historico: [], historicoAberto: false, aberto: false }),

    fechar: () => set({ aberto: false, historicoAberto: false }),
}));
