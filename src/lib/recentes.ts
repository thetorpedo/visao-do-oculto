import type { Categoria } from "@/context/data-context";

export const MAX_RECENTES = 8;
export const CHAVE_RECENTES = "vdo-recentes";
export const EVENTO_RECENTES_ATUALIZADO = "vdo-recentes-updated";

export interface ItemRecenteSalvo {
    id: string;
    categoria: Categoria;
    nome: string;
    globalType: string;
    link: string;
}

export function obterLinkDiretoItem(categoria: Categoria, id: string): string {
    return `/${categoria}?id=${encodeURIComponent(id)}`;
}

export function carregarRecentes(): ItemRecenteSalvo[] {
    try {
        const salvo = localStorage.getItem(CHAVE_RECENTES);
        if (!salvo) return [];
        const parsed = JSON.parse(salvo);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function salvarRecentes(lista: ItemRecenteSalvo[]): void {
    try {
        localStorage.setItem(CHAVE_RECENTES, JSON.stringify(lista));
        window.dispatchEvent(new CustomEvent(EVENTO_RECENTES_ATUALIZADO));
    } catch {
        // ignora quota
    }
}

export function registrarRecenteGlobal(entrada: ItemRecenteSalvo): ItemRecenteSalvo[] {
    const atuais = carregarRecentes();
    const proximos = [
        entrada,
        ...atuais.filter((r) => !(r.categoria === entrada.categoria && r.id === entrada.id)),
    ].slice(0, MAX_RECENTES);
    salvarRecentes(proximos);
    return proximos;
}
