import type {
    Ameaca,
    Equipamento,
    Origem,
    Poder,
    Regra,
    Ritual,
    Trilha,
} from "@/lib/schemas";

export type Categoria =
    | "poderes"
    | "rituais"
    | "equipamentos"
    | "origens"
    | "trilhas"
    | "regras"
    | "ameacas";

export const CATEGORIAS: readonly Categoria[] = [
    "poderes",
    "rituais",
    "equipamentos",
    "origens",
    "trilhas",
    "regras",
    "ameacas",
];

export const ROTULO_CATEGORIA: Record<Categoria, string> = {
    poderes: "Poder",
    rituais: "Ritual",
    equipamentos: "Equipamento",
    origens: "Origem",
    trilhas: "Trilha",
    regras: "Regra",
    ameacas: "Ameaça",
};

export const ROTULO_PLURAL: Record<Categoria, string> = {
    poderes: "Poderes",
    rituais: "Rituais",
    equipamentos: "Equipamentos",
    origens: "Origens",
    trilhas: "Trilhas",
    regras: "Regras",
    ameacas: "Ameaças",
};

export interface Grupo {
    id: string;
    nome: string;
    criadoEm: number;
}

export interface Favorito {
    id: string;
    itemId: string;
    categoria: Categoria;
    grupoIds: string[];
    adicionadoEm: number;
}

export interface ReferenciaBasica {
    categoria: Categoria;
    id: string;
    nome: string;
}

export type MapaTipoCategoria = {
    poderes: Poder;
    rituais: Ritual;
    equipamentos: Equipamento;
    origens: Origem;
    trilhas: Trilha;
    regras: Regra;
    ameacas: Ameaca;
};

export type RegistroPorCategoria =
    | { categoria: "poderes"; item: Poder }
    | { categoria: "rituais"; item: Ritual }
    | { categoria: "equipamentos"; item: Equipamento }
    | { categoria: "origens"; item: Origem }
    | { categoria: "trilhas"; item: Trilha }
    | { categoria: "regras"; item: Regra }
    | { categoria: "ameacas"; item: Ameaca };

export function criarMapaCategoriasVazio<T>(valorInicial: () => T): Record<Categoria, T> {
    return {
        poderes: valorInicial(),
        rituais: valorInicial(),
        equipamentos: valorInicial(),
        origens: valorInicial(),
        trilhas: valorInicial(),
        regras: valorInicial(),
        ameacas: valorInicial(),
    };
}

export function chaveItem(categoria: Categoria, id: string): string {
    return `${categoria}:${id}`;
}

export function capitalizeFirst(texto: string | null | undefined): string {
    if (!texto) return "";
    const valor = String(texto);
    return valor.charAt(0).toUpperCase() + valor.slice(1);
}

export function baixarBlob(blob: Blob, nomeArquivo: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = nomeArquivo;
    link.click();
    URL.revokeObjectURL(url);
}

export function baixarTexto(conteudo: string, nomeArquivo: string, mimeType = "text/plain;charset=utf-8"): void {
    const blob = new Blob([conteudo], { type: mimeType });
    baixarBlob(blob, nomeArquivo);
}

export function baixarJson(objeto: unknown, nomeArquivo: string): void {
    baixarTexto(JSON.stringify(objeto, null, 2), nomeArquivo, "application/json");
}

export function filtrarRegrasCondicoes(regras: readonly Regra[]): Regra[] {
    return regras
        .filter((regra) => regra.categoria?.some((cat) => /condi/i.test(cat)))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export function parsePaginaParaLeitor(paginaBruta: string | number | null | undefined): number | "~" {
    if (paginaBruta === "~" || paginaBruta === undefined || paginaBruta === null || paginaBruta === "") {
        return "~";
    }
    const numero = Number(paginaBruta);
    return Number.isNaN(numero) ? "~" : parseInt(String(paginaBruta), 10);
}
