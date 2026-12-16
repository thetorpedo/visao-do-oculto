import { useMemo } from "react";
import { useData } from "@/context/data-context";
import type { Categoria } from "@/lib/categorias";

function unicosOrdenados(valores: Iterable<string>): string[] {
    const conjunto = new Set<string>();
    for (const valor of valores) {
        if (typeof valor === "string" && valor.trim() !== "") {
            conjunto.add(valor);
        }
    }
    return Array.from(conjunto).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

function extrairUnicosCampo(dados: readonly Record<string, unknown>[], campo: string): string[] {
    const valores: string[] = [];
    for (const item of dados) {
        const valor = item?.[campo];
        if (typeof valor === "string" && valor.trim() !== "") valores.push(valor);
    }
    return unicosOrdenados(valores);
}

function extrairUnicosArray(dados: readonly Record<string, unknown>[], campo: string): string[] {
    const valores: string[] = [];
    for (const item of dados) {
        const lista = item?.[campo];
        if (Array.isArray(lista)) {
            for (const entrada of lista) {
                if (typeof entrada === "string" && entrada.trim() !== "") valores.push(entrada);
            }
        }
    }
    return unicosOrdenados(valores);
}

const OPCOES_ARMA_VAZIO = { armaTipo: [], empunhadura: [], catArma: [], municao: [] };

export function useFormOptions(categoria: Categoria) {
    const data = useData();
    const dados_categoria = data[categoria];

    const opcoes = useMemo(() => {
        const registros = dados_categoria as readonly Record<string, unknown>[];

        switch (categoria) {
            case "poderes":
                return {
                    elemento: extrairUnicosCampo(registros, "elemento"),
                    preRequisitos: extrairUnicosCampo(registros, "preRequisitos"),
                    fonte: extrairUnicosCampo(registros, "fonteLivro"),
                };
            case "equipamentos":
                return {
                    tipo: extrairUnicosArray(registros, "tipo"),
                    subtipo: extrairUnicosCampo(registros, "subtipo"),
                    categoria: extrairUnicosCampo(registros, "categoria"),
                    elemento: extrairUnicosCampo(registros, "elemento"),
                    dano: extrairUnicosCampo(registros, "dano"),
                    critico: extrairUnicosCampo(registros, "critico"),
                    alcance: extrairUnicosCampo(registros, "alcance"),
                    tipoDano: extrairUnicosCampo(registros, "tipoDano"),
                    fonte: extrairUnicosCampo(registros, "fonteLivro"),
                };
            case "origens":
                return {
                    pericias: extrairUnicosCampo(registros, "pericias"),
                    fonte: extrairUnicosCampo(registros, "fonteLivro"),
                };
            case "rituais":
                return {
                    elemento: extrairUnicosArray(registros, "elemento"),
                    alcance: extrairUnicosCampo(registros, "alcance"),
                    execucao: extrairUnicosCampo(registros, "execucao"),
                    alvo: extrairUnicosCampo(registros, "alvo"),
                    area: extrairUnicosCampo(registros, "area"),
                    duracao: extrairUnicosCampo(registros, "duracao"),
                    resistencia: extrairUnicosCampo(registros, "resistencia"),
                    fonte: extrairUnicosCampo(registros, "fonteLivro"),
                };
            case "trilhas":
                return {
                    tipo: extrairUnicosCampo(registros, "tipo"),
                    fonte: extrairUnicosCampo(registros, "fonteLivro"),
                };
            case "regras":
                return {
                    categoria: extrairUnicosArray(registros, "categoria"),
                    fonte: extrairUnicosCampo(registros, "fonteLivro"),
                };
            case "ameacas": {
                const ameacas = data.ameacas;
                return {
                    tipo: unicosOrdenados(["Criatura", "Pessoa", "Animal", ...extrairUnicosCampo(registros, "tipo")]),
                    tamanho: unicosOrdenados([
                        "Minúsculo",
                        "Pequeno",
                        "Médio",
                        "Grande",
                        "Enorme",
                        "Colossal",
                        ...extrairUnicosCampo(registros, "tamanho"),
                    ]),
                    elemento: unicosOrdenados([
                        "Sangue",
                        "Morte",
                        "Energia",
                        "Conhecimento",
                        "Medo",
                        ...extrairUnicosArray(registros, "elementos"),
                        ...extrairUnicosArray(registros, "elementosSecundarios"),
                    ]),
                    grupos: extrairUnicosArray(registros, "grupos"),
                    sentidosExtras: unicosOrdenados([
                        "Percepção às cegas",
                        "Visão no escuro",
                        "Visão na penumbra",
                        "Faro",
                        ...ameacas.flatMap((item) => item.sentidos?.extras ?? []),
                    ]),
                    resistencias: extrairUnicosArray(registros, "resistencias"),
                    imunidades: extrairUnicosArray(registros, "imunidades"),
                    vulnerabilidades: extrairUnicosArray(registros, "vulnerabilidades"),
                    deslocamento: unicosOrdenados([
                        "9m | 6□",
                        "12m | 8□",
                        "6m | 4□",
                        ...extrairUnicosCampo(registros, "deslocamento"),
                    ]),
                    acaoBloco: unicosOrdenados([
                        "Padrão",
                        "Movimento",
                        "Livre",
                        "Reação",
                        "Completa",
                        ...ameacas.flatMap((item) =>
                            (item.blocos ?? [])
                                .map((bloco) => bloco.acao)
                                .filter((v): v is string => typeof v === "string" && v.trim() !== "")
                        ),
                    ]),
                    fonte: extrairUnicosCampo(registros, "fonteLivro"),
                };
            }
            default:
                return { fonte: extrairUnicosCampo(registros, "fonteLivro") };
        }
    }, [categoria, dados_categoria, data.ameacas]);

    const opcoes_arma = useMemo(() => {
        if (categoria !== "equipamentos") return OPCOES_ARMA_VAZIO;
        const armas = data.equipamentos
            .map((item) => item.arma)
            .filter((arma): arma is NonNullable<typeof arma> => Boolean(arma));
        const extrair = (campo: "armaTipo" | "empunhadura" | "catArma" | "municao") =>
            unicosOrdenados(
                armas
                    .map((arma) => arma[campo])
                    .filter((valor): valor is string => typeof valor === "string")
            );
        return {
            armaTipo: extrair("armaTipo"),
            empunhadura: extrair("empunhadura"),
            catArma: extrair("catArma"),
            municao: extrair("municao"),
        };
    }, [categoria, data.equipamentos]);

    return { opcoes, opcoesArma: opcoes_arma };
}
