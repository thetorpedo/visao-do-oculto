import type { FocusEvent } from "react";
import { rolarDado, rolarExpressao } from "@/lib/dice";

export function tratarSubstituicaoZero(novo_texto: string, texto_anterior: string): string {
    let valor_formatado = novo_texto.trim();

    if (texto_anterior === "0") {
        if (/^[+-]?[1-9]0$/.test(valor_formatado)) {
            valor_formatado = valor_formatado.slice(0, -1);
        } else if (/^[+-]?0[0-9]+$/.test(valor_formatado)) {
            valor_formatado = valor_formatado.replace(/^([+-]?)0+/, "$1") || "0";
        }
    } else if (/^[+-]?0[0-9]+$/.test(valor_formatado)) {
        valor_formatado = valor_formatado.replace(/^([+-]?)0+/, "$1") || "0";
    }

    return valor_formatado;
}

export function selecionarAoFocar(evento: FocusEvent<HTMLInputElement>): void {
    const elemento = evento.currentTarget;
    elemento.select();
    requestAnimationFrame(() => elemento.select());
}

/**
 * Faz parse de expressões de iniciativa de Ordem Paranormal (ex.: "2d20+10", "3d20 + 15",
 * "1d20-5", "+5", "12") e rola mantendo o maior d20 (ou menor se 0d20/negativo).
 */
export function rolarIniciativaExpressao(expressao: string | null | undefined): number {
    if (!expressao) return rolarDado(20);

    const limpo = expressao.replace(/\s+/g, "").toLowerCase();
    const resultado_dados = rolarExpressao(limpo, { manterMaiorD20: true });
    if (resultado_dados) return resultado_dados.total;

    const match_bonus = limpo.match(/^([+-]?\d+)$/);
    if (match_bonus) {
        const valor = parseInt(match_bonus[1], 10);
        if (limpo.startsWith("+") || limpo.startsWith("-")) {
            return rolarDado(20) + valor;
        }
        return valor;
    }

    return rolarDado(20);
}
