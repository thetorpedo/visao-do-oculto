export interface ResultadoRolagemGlobal {
    id: string;
    timestamp: number;
    formula: string;
    label?: string;
    origem?: string;
    total: number;
    d20s: { valor: number; mantido: boolean }[];
    outrosDados: { dado: string; valor: number }[];
    modificador: number;
    critico: boolean;
    desastre: boolean;
}

const PADRAO_FACES_VALIDAS = "(?:4|6|8|10|12|20|100)";

/**
 * Detecta expressões de dados válidas em textos de Ordem Paranormal
 * (ex.: "3d20+20", "2d8+17", "4d6", "1d10+2", "0d20+5", "-2d20+10", "2d6+1d4").
 */
const REGEX_EXPRESSAO_DADO = new RegExp(
    `(?:^|(?<=[\\s(,;:—–|]))(-?\\d{1,2})?d${PADRAO_FACES_VALIDAS}(?:\\s*[+-]\\s*(?:\\d{1,2}d${PADRAO_FACES_VALIDAS}|\\d{1,3}))*(?=$|[\\s).,;:!?—–|/%])`,
    "gi"
);

const REGEX_FORMULA_VALIDA = new RegExp(
    `^[+-]?(?:\\d{0,2}d${PADRAO_FACES_VALIDAS})(?:[+-](?:\\d{1,2}d${PADRAO_FACES_VALIDAS}|\\d{1,3}))*$`
);

export interface MatchExpressaoDado {
    inicio: number;
    fim: number;
    formula: string;
}

export function rolarDado(faces: number): number {
    return Math.floor(Math.random() * faces) + 1;
}

export function encontrarExpressoesDado(texto: string): MatchExpressaoDado[] {
    if (!texto || !/[dD]\d/.test(texto)) return [];
    const regex = new RegExp(REGEX_EXPRESSAO_DADO.source, "gi");
    const resultados: MatchExpressaoDado[] = [];
    let match: RegExpExecArray | null;

    while ((match = regex.exec(texto)) !== null) {
        const formula = match[0].trim();
        if (formula) {
            resultados.push({
                inicio: match.index,
                fim: match.index + match[0].length,
                formula,
            });
        }
    }

    return resultados;
}

export function ehExpressaoDadoValida(formula: string | null | undefined): boolean {
    if (!formula) return false;
    const limpo = formula.replace(/\s+/g, "").toLowerCase();
    return REGEX_FORMULA_VALIDA.test(limpo);
}

function marcarExtremo(valores: number[], alvo: number): { valor: number; mantido: boolean }[] {
    let usado = false;
    return valores.map((valor) => {
        const mantido = valor === alvo && !usado;
        if (mantido) usado = true;
        return { valor, mantido };
    });
}

export function rolarExpressao(
    formulaBruta: string,
    opcoes?: {
        label?: string;
        origem?: string;
        manterMaiorD20?: boolean;
    }
): ResultadoRolagemGlobal | null {
    const formula_limpa = formulaBruta.trim();
    const sem_espacos = formula_limpa.replace(/\s+/g, "").toLowerCase();
    if (!sem_espacos) return null;

    const manter_maior_d20 = opcoes?.manterMaiorD20 ?? true;
    const tokens = sem_espacos.match(/[+-]?[^+-]+/g);
    if (!tokens || tokens.length === 0) return null;

    const d20s: { valor: number; mantido: boolean }[] = [];
    const outros_dados: { dado: string; valor: number }[] = [];
    let modificador = 0;
    let total = 0;
    let encontrou_dado = false;

    for (let indice = 0; indice < tokens.length; indice++) {
        const token = tokens[indice];
        const sinal = token.startsWith("-") ? -1 : 1;
        const corpo = token.replace(/^[+-]/, "");

        const match_dado = corpo.match(/^(\d*)d(\d+)$/);
        if (match_dado) {
            encontrou_dado = true;
            const qtd_bruta = match_dado[1] === "" ? 1 : parseInt(match_dado[1], 10);
            const faces = parseInt(match_dado[2], 10);
            if (faces < 2 || faces > 1000) continue;

            if (faces === 20) {
                // Regra de Ordem Paranormal: 0d20 ou -Xd20 rola (|X| + 2) dados e pega o menor
                const is_desvantagem = qtd_bruta === 0 || (sinal < 0 && d20s.length === 0 && indice === 0);
                const qtd_real = is_desvantagem
                    ? Math.min(Math.abs(qtd_bruta) + 2, 20)
                    : Math.min(Math.max(1, qtd_bruta), 20);
                const valores = Array.from({ length: qtd_real }, () => rolarDado(20));

                if (is_desvantagem) {
                    const menor = Math.min(...valores);
                    d20s.push(...marcarExtremo(valores, menor));
                    total += menor;
                } else if (manter_maior_d20 && qtd_real > 1) {
                    const maior = Math.max(...valores);
                    d20s.push(...marcarExtremo(valores, maior));
                    total += sinal * maior;
                } else {
                    for (const valor of valores) {
                        d20s.push({ valor, mantido: true });
                        total += sinal * valor;
                    }
                }
            } else {
                const qtd_real = Math.min(Math.max(1, qtd_bruta), 50);
                for (let i = 0; i < qtd_real; i++) {
                    const valor = rolarDado(faces);
                    outros_dados.push({ dado: `${sinal < 0 ? "-" : ""}d${faces}`, valor });
                    total += sinal * valor;
                }
            }
            continue;
        }

        const numero = parseInt(corpo, 10);
        if (!Number.isNaN(numero)) {
            modificador += sinal * numero;
            total += sinal * numero;
        }
    }

    if (!encontrou_dado) return null;

    const critico = d20s.some((d) => d.mantido && d.valor === 20);
    const desastre = d20s.length > 0 && d20s.every((d) => !d.mantido || d.valor === 1);

    return {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        formula: formula_limpa,
        label: opcoes?.label,
        origem: opcoes?.origem,
        total,
        d20s,
        outrosDados: outros_dados,
        modificador,
        critico,
        desastre,
    };
}
