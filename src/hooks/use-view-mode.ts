import { useCallback, useState } from "react";

export type ModoVisualizacaoLista = "grade" | "lista";

const CHAVE_STORAGE = "vdo-view-mode";

function lerModoInicial(): ModoVisualizacaoLista {
    try {
        const salvo = localStorage.getItem(CHAVE_STORAGE);
        return salvo === "lista" ? "lista" : "grade";
    } catch {
        return "grade";
    }
}

export function useViewMode() {
    const [modo, setModoState] = useState<ModoVisualizacaoLista>(lerModoInicial);

    const setModo = useCallback((novo: ModoVisualizacaoLista) => {
        setModoState(novo);
        try {
            localStorage.setItem(CHAVE_STORAGE, novo);
        } catch {
            // ignora quota
        }
    }, []);

    return [modo, setModo] as const;
}
