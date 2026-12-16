import { compararNomesPtBr } from "@/utils/search-utils";

export interface OpcaoOrdenacao {
    id: string;
    label: string;
}

export const ORDENACAO_BASICA: OpcaoOrdenacao[] = [
    { id: "padrao", label: "Nome (A–Z)" },
    { id: "nome-desc", label: "Nome (Z–A)" },
];

export const ORDENACAO_AMEACAS: OpcaoOrdenacao[] = [
    { id: "padrao", label: "Nome (A–Z)" },
    { id: "vd-asc", label: "VD (menor → maior)" },
    { id: "vd-desc", label: "VD (maior → menor)" },
    { id: "pv-desc", label: "PV (maior → menor)" },
    { id: "defesa-desc", label: "Defesa (maior → menor)" },
    { id: "nome-desc", label: "Nome (Z–A)" },
];

export const ORDENACAO_RITUAIS: OpcaoOrdenacao[] = [
    { id: "padrao", label: "Nome (A–Z)" },
    { id: "circulo-asc", label: "Círculo (1º → 4º)" },
    { id: "circulo-desc", label: "Círculo (4º → 1º)" },
    { id: "nome-desc", label: "Nome (Z–A)" },
];

export const ORDENACAO_EQUIPAMENTOS: OpcaoOrdenacao[] = [
    { id: "padrao", label: "Nome (A–Z)" },
    { id: "categoria-asc", label: "Categoria (0 → IV)" },
    { id: "categoria-desc", label: "Categoria (IV → 0)" },
    { id: "espaco-asc", label: "Espaço (menor → maior)" },
    { id: "espaco-desc", label: "Espaço (maior → menor)" },
    { id: "nome-desc", label: "Nome (Z–A)" },
];

const PESO_CATEGORIA_EQUIP: Record<string, number> = {
    "0": 0,
    I: 1,
    II: 2,
    III: 3,
    IV: 4,
};

export function pesoCategoriaEquipamento(cat: string | null | undefined): number {
    if (!cat) return 99;
    const norm = cat.trim().toUpperCase();
    return norm in PESO_CATEGORIA_EQUIP ? PESO_CATEGORIA_EQUIP[norm] : 98;
}

export function aplicarOrdenacao<T extends { nome: string }>(
    lista: readonly T[],
    ordenacao: string,
    comparadores?: Record<string, (a: T, b: T) => number>
): T[] {
    if (!ordenacao || ordenacao === "padrao") return lista as T[];

    const copia = [...lista];

    if (ordenacao === "nome-desc") {
        return copia.sort((a, b) => compararNomesPtBr(b.nome, a.nome));
    }

    const fn = comparadores?.[ordenacao];
    if (!fn) return copia;

    return copia.sort((a, b) => {
        const diff = fn(a, b);
        return diff !== 0 ? diff : compararNomesPtBr(a.nome, b.nome);
    });
}
