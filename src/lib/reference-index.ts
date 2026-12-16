import type { Categoria } from "@/context/data-context";
import type { CategoriaTooltip } from "@/lib/preferencias";
import type { Ameaca, Equipamento, Origem, Poder, Regra, Ritual, Trilha } from "@/lib/schemas";

export interface ReferenciaItem {
    id: string;
    nome: string;
    categoria: Categoria;
    subcategoria: CategoriaTooltip;
    item: Record<string, unknown>;
}

export interface MatchReferencia {
    inicio: number;
    fim: number;
    textoOriginal: string;
    entradas: ReferenciaItem[];
}

interface TrieNode {
    filhos: Map<string, TrieNode>;
    entradas: ReferenciaItem[];
    palavrasCount: number;
}

export interface IndiceReferencias {
    raiz: TrieNode;
    totalChaves: number;
}

const PRIORIDADE_SUBCATEGORIA: Record<CategoriaTooltip, number> = {
    condicoes: 0,
    regras: 1,
    rituais: 2,
    poderes: 3,
    trilhas: 4,
    origens: 5,
    equipamentos: 6,
    ameacas: 7,
};

/**
 * Palavras genéricas demais no vocabulário de Ordem Paranormal que causam
 * muitos falsos positivos quando existem como nomes de 1 palavra fora de Condições.
 */
const STOPLIST_UMA_PALAVRA = new Set([
    "sangue",
    "morte",
    "energia",
    "conhecimento",
    "medo",
    "intencao",
    "transmissao",
    "acao",
    "acoes",
    "dano",
    "danos",
    "teste",
    "testes",
    "alcance",
    "alvo",
    "alvos",
    "area",
    "areas",
    "duracao",
    "execucao",
    "resistencia",
    "resistencias",
    "defesa",
    "defesas",
    "vida",
    "vidas",
    "rodada",
    "rodadas",
    "turno",
    "turnos",
    "cena",
    "cenas",
    "personagem",
    "personagens",
    "jogador",
    "jogadores",
    "mestre",
    "mestres",
    "item",
    "itens",
    "arma",
    "armas",
    "poder",
    "poderes",
    "ritual",
    "rituais",
    "origem",
    "origens",
    "trilha",
    "trilhas",
    "regra",
    "regras",
    "ameaca",
    "ameacas",
    "condicao",
    "condicoes",
    "maldicao",
    "maldicoes",
    "modificacao",
    "modificacoes",
    "pericia",
    "pericias",
    "atributo",
    "atributos",
    "ataque",
    "ataques",
    "combate",
    "padrao",
    "movimento",
    "livre",
    "completa",
    "reacao",
    "reacoes",
    "curto",
    "medio",
    "longo",
    "extremo",
    "toque",
    "pessoal",
]);

const CONECTORES_PT = new Set([
    "de",
    "do",
    "da",
    "dos",
    "das",
    "em",
    "no",
    "na",
    "nos",
    "nas",
    "com",
    "por",
    "para",
    "e",
    "ou",
    "a",
    "o",
    "as",
    "os",
    "ao",
    "aos",
    "um",
    "uma",
]);

const REGEX_CHAR_PALAVRA = /[\p{L}\p{N}_]/u;

function ehCaracterePalavra(ch: string | undefined): boolean {
    return Boolean(ch && REGEX_CHAR_PALAVRA.test(ch));
}

function ehLetraMaiuscula(ch: string | undefined): boolean {
    if (!ch) return false;
    return ch !== ch.toLowerCase() && ch === ch.toUpperCase();
}

function normalizarSimples(texto: string): string {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Normaliza texto mantendo o mapeamento exato de cada caractere normalizado
 * para sua posição [inicio, fim) na string original.
 */
function normalizarComMapa(texto: string): {
    norm: string;
    origInicio: number[];
    origFim: number[];
} {
    let norm = "";
    const orig_inicio: number[] = [];
    const orig_fim: number[] = [];

    for (let i = 0; i < texto.length; i++) {
        const ch = texto[i];
        const base = ch
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

        if (!base) continue;

        for (let k = 0; k < base.length; k++) {
            norm += base[k];
            orig_inicio.push(i);
            orig_fim.push(i + 1);
        }
    }

    return { norm, origInicio: orig_inicio, origFim: orig_fim };
}

function pluralizarPalavraPtBr(p: string): string[] {
    if (p.length < 3 || CONECTORES_PT.has(p) || p.endsWith("s")) return [];
    const res = new Set<string>();

    if (p.endsWith("ao")) {
        const raiz = p.slice(0, -2);
        res.add(`${raiz}oes`);
        res.add(`${raiz}aes`);
        res.add(`${raiz}aos`);
    } else if (p.endsWith("el")) {
        res.add(`${p.slice(0, -2)}eis`);
    } else if (p.endsWith("il")) {
        res.add(`${p.slice(0, -2)}is`);
        res.add(`${p.slice(0, -2)}eis`);
    } else if (p.endsWith("al") || p.endsWith("ol") || p.endsWith("ul")) {
        res.add(`${p.slice(0, -1)}is`);
    } else if (p.endsWith("m")) {
        res.add(`${p.slice(0, -1)}ns`);
    } else if (p.endsWith("r") || p.endsWith("z")) {
        res.add(`${p}es`);
    } else if (/[aeiou]$/.test(p)) {
        res.add(`${p}s`);
    }

    return Array.from(res);
}

/**
 * Gera variações regulares de gênero e número em PT-BR para condições
 * (ex.: "abalado" -> "abalado", "abalada", "abalados", "abaladas").
 */
function gerarFlexoesCondicao(chaveNorm: string): string[] {
    const variantes = new Set<string>([chaveNorm]);
    const palavras = chaveNorm.split(" ");
    if (palavras.length > 2) return Array.from(variantes);

    const flexionarPalavra = (p: string): string[] => {
        if (p.length < 4) return [p];
        const res = new Set<string>([p]);

        if (p.endsWith("o") && !p.endsWith("ao")) {
            const raiz = p.slice(0, -1);
            res.add(`${raiz}a`);
            res.add(`${raiz}os`);
            res.add(`${raiz}as`);
        } else if (p.endsWith("a")) {
            const raiz = p.slice(0, -1);
            res.add(`${raiz}o`);
            res.add(`${raiz}as`);
            res.add(`${raiz}os`);
        } else {
            for (const pl of pluralizarPalavraPtBr(p)) res.add(pl);
        }

        return Array.from(res);
    };

    if (palavras.length === 1) {
        for (const v of flexionarPalavra(palavras[0])) variantes.add(v);
    } else if (palavras.length === 2) {
        for (const v0 of flexionarPalavra(palavras[0])) {
            variantes.add(`${v0} ${palavras[1]}`);
        }
    }

    return Array.from(variantes);
}

/**
 * Gera plurais regulares em PT-BR para termos de regras, equipamentos, ameaças etc.
 * (ex.: "espada" -> "espadas", "zumbi de sangue" -> "zumbis de sangue",
 * "acao completa" -> "acoes completas", "granada de fragmentacao" -> "granadas de fragmentacao").
 */
function gerarPluraisTermo(chaveNorm: string): string[] {
    const variantes = new Set<string>([chaveNorm]);
    const palavras = chaveNorm.split(" ").filter(Boolean);
    if (palavras.length === 0 || palavras.length > 4) return Array.from(variantes);

    if (palavras.length === 1) {
        for (const pl of pluralizarPalavraPtBr(palavras[0])) variantes.add(pl);
        return Array.from(variantes);
    }

    const idx_conector = palavras.findIndex((p, idx) => idx > 0 && CONECTORES_PT.has(p));

    if (idx_conector === 1) {
        const resto = palavras.slice(1).join(" ");
        for (const pl of pluralizarPalavraPtBr(palavras[0])) {
            variantes.add(`${pl} ${resto}`);
        }
    } else if (idx_conector === 2) {
        const resto = palavras.slice(2).join(" ");
        const pl0 = pluralizarPalavraPtBr(palavras[0]);
        const pl1 = pluralizarPalavraPtBr(palavras[1]);
        const op0 = pl0.length > 0 ? pl0 : [palavras[0]];
        const op1 = pl1.length > 0 ? pl1 : [palavras[1]];
        for (const a of op0) {
            for (const b of op1) {
                variantes.add(`${a} ${b} ${resto}`);
            }
        }
    } else if (palavras.length === 2) {
        const pl0 = pluralizarPalavraPtBr(palavras[0]);
        const pl1 = pluralizarPalavraPtBr(palavras[1]);
        const op0 = pl0.length > 0 ? pl0 : [palavras[0]];
        const op1 = pl1.length > 0 ? pl1 : [palavras[1]];
        for (const a of op0) {
            for (const b of op1) {
                if (a !== palavras[0] || b !== palavras[1]) {
                    variantes.add(`${a} ${b}`);
                }
            }
        }
    }

    return Array.from(variantes);
}

/**
 * Extrai o nome base de regras que possuem metadados no título,
 * como perícias ("Tática (INT) • TREINADA" -> "Tática", "Medicina (INT)" -> "Medicina")
 * ou regras com tags após "(...)", "•" ou "|".
 */
function extrairAliasBaseRegra(nome: string): string | null {
    const limpo = nome.replace(/\s*(?:\([^)]*\)|[•|].*).*$/, "").trim();
    if (!limpo || limpo === nome.trim()) return null;
    return limpo;
}

function criarNoTrie(): TrieNode {
    return { filhos: new Map(), entradas: [], palavrasCount: 0 };
}

function inserirNaTrie(raiz: TrieNode, chave: string, entrada: ReferenciaItem): boolean {
    if (!chave || chave.length < 3) return false;
    const palavras_count = chave.split(" ").filter(Boolean).length;

    if (entrada.subcategoria !== "condicoes") {
        if (palavras_count === 1 && chave.length < 4) return false;
        if (palavras_count === 1 && STOPLIST_UMA_PALAVRA.has(chave)) return false;
    }

    let atual = raiz;
    for (let i = 0; i < chave.length; i++) {
        const ch = chave[i];
        let prox = atual.filhos.get(ch);
        if (!prox) {
            prox = criarNoTrie();
            atual.filhos.set(ch, prox);
        }
        atual = prox;
    }

    if (!atual.entradas.some((e) => e.id === entrada.id && e.categoria === entrada.categoria)) {
        atual.entradas.push(entrada);
        atual.entradas.sort(
            (a, b) => PRIORIDADE_SUBCATEGORIA[a.subcategoria] - PRIORIDADE_SUBCATEGORIA[b.subcategoria]
        );
    }
    atual.palavrasCount = palavras_count;
    return true;
}

export function criarIndiceReferencias(dados: {
    poderes: Poder[];
    rituais: Ritual[];
    equipamentos: Equipamento[];
    origens: Origem[];
    trilhas: Trilha[];
    regras: Regra[];
    ameacas: Ameaca[];
}): IndiceReferencias {
    const raiz = criarNoTrie();
    let total_chaves = 0;

    const adicionar = (
        lista: { id: string; nome: string }[],
        categoria: Categoria,
        obterSubcategoria: (item: Record<string, unknown>) => CategoriaTooltip
    ) => {
        for (const raw of lista) {
            if (!raw?.nome) continue;
            const nome_limpo = raw.nome.trim();
            if (!nome_limpo) continue;

            const item_obj = raw as unknown as Record<string, unknown>;
            const subcategoria = obterSubcategoria(item_obj);
            const entrada: ReferenciaItem = {
                id: raw.id,
                nome: nome_limpo,
                categoria,
                subcategoria,
                item: item_obj,
            };

            const chave_base = normalizarSimples(nome_limpo);
            if (!chave_base) continue;

            const chaves_para_indexar = new Set<string>([chave_base]);
            if (categoria === "regras") {
                const alias_base = extrairAliasBaseRegra(nome_limpo);
                if (alias_base) {
                    const alias_norm = normalizarSimples(alias_base);
                    if (alias_norm) chaves_para_indexar.add(alias_norm);
                }
            }

            for (const chave of chaves_para_indexar) {
                const variantes =
                    subcategoria === "condicoes"
                        ? gerarFlexoesCondicao(chave)
                        : gerarPluraisTermo(chave);
                for (const variante of variantes) {
                    if (inserirNaTrie(raiz, variante, entrada)) total_chaves++;
                }
            }
        }
    };

    adicionar(dados.regras, "regras", (item) => {
        const cats = Array.isArray(item.categoria) ? (item.categoria as string[]) : [];
        return cats.some((c) => /condi/i.test(c)) ? "condicoes" : "regras";
    });
    adicionar(dados.rituais, "rituais", () => "rituais");
    adicionar(dados.poderes, "poderes", () => "poderes");
    adicionar(dados.trilhas, "trilhas", () => "trilhas");
    adicionar(dados.origens, "origens", () => "origens");
    adicionar(dados.equipamentos, "equipamentos", () => "equipamentos");
    adicionar(dados.ameacas, "ameacas", () => "ameacas");

    return { raiz, totalChaves: total_chaves };
}

function ehInicioDeFrase(texto: string, inicio: number): boolean {
    if (inicio === 0) return true;
    let i = inicio - 1;
    while (i >= 0 && /\s/.test(texto[i])) i--;
    if (i < 0) return true;
    return /[.!?\n:;—–(]/.test(texto[i]);
}

export interface OpcoesBuscaReferencias {
    categoriasAtivas: Record<CategoriaTooltip, boolean>;
    excludeId?: string;
    dentroDeEnfase?: boolean;
}

export function encontrarReferencias(
    texto: string,
    indice: IndiceReferencias,
    opcoes: OpcoesBuscaReferencias
): MatchReferencia[] {
    if (!texto || indice.totalChaves === 0) return [];

    const { norm, origInicio, origFim } = normalizarComMapa(texto);
    if (!norm) return [];

    const resultados: MatchReferencia[] = [];
    const n = norm.length;
    let i = 0;

    while (i < n) {
        // Só inicia busca em fronteira de palavra
        if (i > 0 && ehCaracterePalavra(norm[i - 1])) {
            i++;
            continue;
        }
        if (!ehCaracterePalavra(norm[i])) {
            i++;
            continue;
        }

        let atual: TrieNode | undefined = indice.raiz;
        let melhor_fim_norm = -1;
        let melhores_entradas: ReferenciaItem[] | null = null;

        for (let j = i; j < n; j++) {
            atual = atual.filhos.get(norm[j]);
            if (!atual) break;

            const fim_norm = j + 1;
            if (
                atual.entradas.length > 0 &&
                (fim_norm === n || !ehCaracterePalavra(norm[fim_norm]))
            ) {
                const start_orig = origInicio[i];
                const end_orig = origFim[j];
                const slice_original = texto.slice(start_orig, end_orig);
                const primeira_maiuscula = ehLetraMaiuscula(slice_original[0]);
                const inicio_frase = ehInicioDeFrase(texto, start_orig);
                const is_uma_palavra = atual.palavrasCount <= 1;

                const validas = atual.entradas.filter((entrada) => {
                    if (opcoes.excludeId && entrada.id === opcoes.excludeId) return false;
                    if (!opcoes.categoriasAtivas[entrada.subcategoria]) return false;

                    if (entrada.subcategoria === "condicoes") return true;

                    if (!is_uma_palavra) return true;

                    // Nomes de 1 palavra fora de Condições exigem destaque (itálico/negrito)
                    // ou inicial maiúscula fora do início da frase.
                    if (opcoes.dentroDeEnfase) return true;
                    return primeira_maiuscula && !inicio_frase;
                });

                if (validas.length > 0) {
                    melhor_fim_norm = fim_norm;
                    melhores_entradas = validas;
                }
            }
        }

        if (melhores_entradas && melhor_fim_norm > i) {
            const start_orig = origInicio[i];
            const end_orig = origFim[melhor_fim_norm - 1];
            resultados.push({
                inicio: start_orig,
                fim: end_orig,
                textoOriginal: texto.slice(start_orig, end_orig),
                entradas: melhores_entradas,
            });
            i = melhor_fim_norm;
        } else {
            i++;
        }
    }

    return resultados;
}
