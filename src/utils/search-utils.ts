import Fuse from "fuse.js";

type CampoBusca = string | null | undefined;

const COLLATOR_PT_BR = new Intl.Collator("pt-BR", {
  sensitivity: "base",
  numeric: true,
});

const MAPA_ACENTOS: Record<string, string> = {
  a: "[aáàâãä]",
  e: "[eéèêë]",
  i: "[iíìîï]",
  o: "[oóòôõö]",
  u: "[uúùûü]",
  c: "[cç]",
  n: "[nñ]",
};

export function normalizarTexto(texto: string | null | undefined): string {
  if (!texto) return "";
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function removerMarkdown(texto: string | null | undefined): string {
  if (!texto) return "";
  return texto.replace(/[*_#]/g, "");
}

export function compararNomesPtBr(a: string, b: string): number {
  return COLLATOR_PT_BR.compare(a, b);
}

export function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Cria uma RegExp que casa o termo ignorando acentos e maiúsculas/minúsculas
 * no texto original (para destacar resultados sem perder acentuação original).
 */
export function criarRegexSemAcento(termoBruto: string, flags = "gi"): RegExp | null {
  const termo_norm = normalizarTexto(termoBruto.trim());
  if (!termo_norm) return null;

  let padrao = "";
  for (const ch of termo_norm) {
    padrao += MAPA_ACENTOS[ch] ?? escaparRegex(ch);
  }
  return new RegExp(`(${padrao})`, flags);
}

/**
 * Localiza o índice aproximado de um termo (ignorando acentos) no texto original.
 */
export function encontrarIndiceSemAcento(textoOriginal: string, termoBruto: string): number {
  const regex = criarRegexSemAcento(termoBruto, "i");
  if (!regex) return -1;
  return textoOriginal.search(regex);
}

export interface ItemIndexado<T> {
  item: T;
  nomeNorm: string;
  camposNorm: string[];
  textoCompletoNorm: string;
}

/**
 * Pré-computa campos normalizados (sem acentos, lowercase) uma única vez
 * para busca instantânea em tempo linear sem recalcular strings a cada tecla.
 */
export function criarIndiceBusca<T extends { nome: string }>(
  itens: readonly T[],
  extrairCampos: (item: T) => CampoBusca[],
): Map<T, ItemIndexado<T>> {
  const indice = new Map<T, ItemIndexado<T>>();
  for (const item of itens) {
    const campos_norm = extrairCampos(item).map((c) => normalizarTexto(c));
    indice.set(item, {
      item,
      nomeNorm: campos_norm[0] ?? normalizarTexto(item.nome),
      camposNorm: campos_norm,
      textoCompletoNorm: campos_norm.filter(Boolean).join(" "),
    });
  }
  return indice;
}

function pontuarCamposNormalizados(
  camposNorm: readonly string[],
  textoCompletoNorm: string,
  termoNorm: string,
  palavras: readonly string[],
): number {
  let melhor = Number.POSITIVE_INFINITY;

  // 1. Frase exata (maior prioridade)
  for (let prioridade = 0; prioridade < camposNorm.length; prioridade++) {
    const campo = camposNorm[prioridade];
    if (!campo) continue;

    const idx = campo.indexOf(termoNorm);
    if (idx === -1) continue;

    const distancia = idx === 0 ? 0 : 1_000_000 + idx * 100;
    const pontuacao = prioridade * 10_000_000 + distancia + (campo.length - termoNorm.length);
    if (pontuacao < melhor) melhor = pontuacao;
  }

  if (melhor !== Number.POSITIVE_INFINITY) return melhor;

  // 2. Busca multi-termo (todas as palavras presentes no item, em qualquer ordem/campo)
  if (palavras.length > 1) {
    for (let i = 0; i < palavras.length; i++) {
      if (!textoCompletoNorm.includes(palavras[i])) {
        return Number.POSITIVE_INFINITY;
      }
    }

    let soma_prioridades = 0;
    for (const palavra of palavras) {
      let melhor_palavra = camposNorm.length;
      for (let p = 0; p < camposNorm.length; p++) {
        if (camposNorm[p] && camposNorm[p].includes(palavra)) {
          melhor_palavra = p;
          break;
        }
      }
      soma_prioridades += melhor_palavra;
    }

    return 1_000_000_000 + soma_prioridades * 10_000 + textoCompletoNorm.length;
  }

  return Number.POSITIVE_INFINITY;
}

/**
 * Filtra e ordena por relevância usando um índice pré-normalizado (Schwartzian transform:
 * pontuações calculadas uma única vez em O(N) antes do .sort()).
 */
export function filtrarEOrdenarComIndice<T extends { nome: string }>(
  itens: readonly T[],
  busca: string,
  indice: ReadonlyMap<T, ItemIndexado<T>>,
  extrairCamposFallback?: (item: T) => CampoBusca[],
): T[] {
  const termo_norm = normalizarTexto(busca.trim());
  if (!termo_norm) {
    return [...itens].sort((a, b) => compararNomesPtBr(a.nome, b.nome));
  }

  const palavras = termo_norm.split(/\s+/).filter(Boolean);
  const pontuados: { item: T; score: number }[] = [];

  for (const item of itens) {
    let entrada = indice.get(item);
    if (!entrada && extrairCamposFallback) {
      const campos_norm = extrairCamposFallback(item).map((c) => normalizarTexto(c));
      entrada = {
        item,
        nomeNorm: campos_norm[0] ?? normalizarTexto(item.nome),
        camposNorm: campos_norm,
        textoCompletoNorm: campos_norm.filter(Boolean).join(" "),
      };
    }
    if (!entrada) continue;

    const score = pontuarCamposNormalizados(
      entrada.camposNorm,
      entrada.textoCompletoNorm,
      termo_norm,
      palavras,
    );
    if (score !== Number.POSITIVE_INFINITY) {
      pontuados.push({ item, score });
    }
  }

  pontuados.sort((a, b) => a.score - b.score || compararNomesPtBr(a.item.nome, b.item.nome));
  return pontuados.map((p) => p.item);
}

export interface ItemIndexadoFuse<T> {
  item: T;
  nomeNorm: string;
  descricaoNorm: string;
}

const CACHE_FUSE = new WeakMap<readonly unknown[], Fuse<ItemIndexadoFuse<unknown>>>();

function obterFuse<T>(itens: readonly T[], mapear: (item: T) => ItemIndexadoFuse<T>): Fuse<ItemIndexadoFuse<T>> {
  let instancia = CACHE_FUSE.get(itens) as Fuse<ItemIndexadoFuse<T>> | undefined;
  if (!instancia) {
    instancia = new Fuse(itens.map(mapear), {
      keys: [
        { name: "nomeNorm", weight: 3.0 },
        { name: "descricaoNorm", weight: 1.0 },
      ],
      threshold: 0.35,
      distance: 40,
      ignoreLocation: true,
    });
    CACHE_FUSE.set(itens, instancia as unknown as Fuse<ItemIndexadoFuse<unknown>>);
  }
  return instancia;
}

export function buscarComFallbackFuse<T extends { id: string; nome: string }>(params: {
  itensBase: readonly T[];
  itensFiltrados: readonly T[];
  indiceBusca: ReadonlyMap<T, ItemIndexado<T>>;
  termoBusca: string;
  mapearParaFuse: (item: T) => ItemIndexadoFuse<T>;
  limiteExatos?: number;
  limiteFuse?: number;
}): T[] {
  const {
    itensBase,
    itensFiltrados,
    indiceBusca,
    termoBusca,
    mapearParaFuse,
    limiteExatos = 15,
    limiteFuse = 30,
  } = params;

  const termo_limpo = termoBusca.trim();
  const exatos = filtrarEOrdenarComIndice(itensFiltrados, termo_limpo, indiceBusca);

  if (termo_limpo.length < 2 || exatos.length >= limiteExatos) {
    return exatos;
  }

  const ids_filtrados = new Set(itensFiltrados.map((item) => item.id));
  const ids_exatos = new Set(exatos.map((item) => item.id));
  const fuse = obterFuse(itensBase, mapearParaFuse);
  const termo_norm = normalizarTexto(termo_limpo);
  const extras = fuse
    .search(termo_norm, { limit: limiteFuse })
    .map((resultado) => resultado.item.item)
    .filter((item) => ids_filtrados.has(item.id) && !ids_exatos.has(item.id));

  return [...exatos, ...extras];
}
