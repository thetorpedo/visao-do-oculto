import { create } from "zustand";
import type { Categoria } from "@/context/data-context";

export const CHAVE_NOTAS_STORAGE = "vdo-notas-v1";

export interface NotaItem {
    texto: string;
    atualizadoEm: number;
}

export type MapaNotas = Record<string, NotaItem>;

export const chaveNota = (categoria: Categoria, itemId: string) => `${categoria}:${itemId}`;

export function carregarNotasStorage(): MapaNotas {
    try {
        const salvo = localStorage.getItem(CHAVE_NOTAS_STORAGE);
        if (!salvo) return {};
        const parsed = JSON.parse(salvo);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
        const limpo: MapaNotas = {};
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
            if (
                v &&
                typeof v === "object" &&
                typeof (v as Partial<NotaItem>).texto === "string" &&
                (v as Partial<NotaItem>).texto!.trim()
            ) {
                limpo[k] = {
                    texto: (v as NotaItem).texto,
                    atualizadoEm:
                        typeof (v as Partial<NotaItem>).atualizadoEm === "number"
                            ? (v as NotaItem).atualizadoEm
                            : Date.now(),
                };
            }
        }
        return limpo;
    } catch {
        return {};
    }
}

function persistirNotas(notas: MapaNotas): void {
    try {
        localStorage.setItem(CHAVE_NOTAS_STORAGE, JSON.stringify(notas));
    } catch {
        // ignora quota
    }
}

interface NotasState {
    notas: MapaNotas;
    salvarNota: (categoria: Categoria, itemId: string, texto: string) => void;
    removerNota: (categoria: Categoria, itemId: string) => void;
    restaurarNotas: (novas: MapaNotas, modo: "mesclar" | "substituir") => void;
    limparNotas: () => void;
}

export const useNotas = create<NotasState>((set) => ({
    notas: carregarNotasStorage(),

    salvarNota: (categoria, itemId, texto) =>
        set((state) => {
            const chave = chaveNota(categoria, itemId);
            const limpo = texto.trim();
            const proximo = { ...state.notas };
            if (!limpo) {
                delete proximo[chave];
            } else {
                proximo[chave] = { texto: limpo, atualizadoEm: Date.now() };
            }
            persistirNotas(proximo);
            return { notas: proximo };
        }),

    removerNota: (categoria, itemId) =>
        set((state) => {
            const chave = chaveNota(categoria, itemId);
            if (!(chave in state.notas)) return state;
            const proximo = { ...state.notas };
            delete proximo[chave];
            persistirNotas(proximo);
            return { notas: proximo };
        }),

    restaurarNotas: (novas, modo) =>
        set((state) => {
            const proximo: MapaNotas =
                modo === "substituir" ? { ...novas } : { ...state.notas, ...novas };
            persistirNotas(proximo);
            return { notas: proximo };
        }),

    limparNotas: () => {
        persistirNotas({});
        set({ notas: {} });
    },
}));
