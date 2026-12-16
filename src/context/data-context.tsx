import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    EquipamentoSchema,
    OrigemSchema,
    PoderSchema,
    RitualSchema,
    TrilhaSchema,
    RegraSchema,
    AmeacaSchema,
    type Regra,
    type Equipamento,
    type Origem,
    type Poder,
    type Ritual,
    type Trilha,
    type Ameaca,
} from "@/lib/schemas";
import { z } from "zod";

import { dbGet, dbSet, dbDelete, dbGetAllKeys, dbClear } from "@/lib/db";
import type { DadosBackupBruto } from "@/lib/backup";
import { CATEGORIAS, baixarJson, criarMapaCategoriasVazio, type Categoria } from "@/lib/categorias";
import { criarIndiceReferencias, type IndiceReferencias } from "@/lib/reference-index";

export type { Categoria };

export interface ErroImportacaoDetalhe {
    arquivo: string;
    categoria: Categoria;
    indice: number;
    nome?: string;
    erros: string[];
}

export interface ResultadoImportacao {
    ok: boolean;
    itens: number;
    erros: number;
    detalhesErros: ErroImportacaoDetalhe[];
}

export interface FonteConfig {
    id: string;
    offset: number;
    tipo: "dados" | "visual";
    arquivo?: Blob;
    nomeArquivo?: string;
    label?: string;
}

export interface ArquivoImportado {
    nome: string;
    categoria: Categoria;
    itens: number;
    origem?: "estatico" | "local";
}

export interface RegistroComId extends Record<string, unknown> {
    id: string;
    codigo?: number;
    nome?: string;
    titulo?: string;
}

interface DataState {
    poderes: Poder[];
    rituais: Ritual[];
    equipamentos: Equipamento[];
    origens: Origem[];
    trilhas: Trilha[];
    regras: Regra[];
    ameacas: Ameaca[];
    fontes: Record<string, FonteConfig>;
    fontesLocaisIds: string[];
    fontesSalvasIds: string[];
    fontesEstaticasIds: string[];
    temDadosEstaticos: boolean;
    arquivosImportados: ArquivoImportado[];
    overrides: Record<Categoria, RegistroComId[]>;
    exclusoes: Record<Categoria, string[]>;
    nomesExcluidos: Record<Categoria, Record<string, string>>;
}
interface DataContextValue extends DataState {
    status: "loading" | "empty" | "ready";
    fontesIndex: Map<string, FonteConfig>;
    indiceReferencias: IndiceReferencias;
    importarJson: (categoria: Categoria | null, arquivos: File | File[]) => Promise<ResultadoImportacao>;
    removerArquivo: (nomeArquivo: string, categoria: Categoria) => Promise<void>;
    limparCategoria: (categoria: Categoria) => Promise<void>;
    limparApenasDados: () => Promise<void>;
    salvarFonte: (config: FonteConfig, arquivo?: File) => Promise<void>;
    removerFonte: (id: string) => Promise<void>;
    getBlobUrlFonte: (id: string) => Promise<string | null>;
    limparTudo: () => Promise<void>;
    exportarPacote: () => Promise<void>;
    exportarHomebrews: () => Promise<number>;
    coletarDadosBackup: () => Promise<DadosBackupBruto>;
    restaurarDadosBackup: (dados: DadosBackupBruto, modo: "mesclar" | "substituir") => Promise<void>;
    exportarCategoria: (categoria: Categoria) => void;
    exportarArquivo: (nomeArquivo: string, categoria: Categoria) => Promise<void>;
    entrarSemDados: () => void;
    salvarRegistro: (categoria: Categoria, item: Record<string, unknown>) => Promise<void>;
    removerRegistro: (categoria: Categoria, id: string) => Promise<void>;
    reverterOverride: (categoria: Categoria, id: string) => Promise<void>;
    reverterExclusao: (categoria: Categoria, id: string) => Promise<void>;
}

const SCHEMAS: Record<Categoria, z.ZodType> = {
    poderes: PoderSchema,
    rituais: RitualSchema,
    equipamentos: EquipamentoSchema,
    origens: OrigemSchema,
    trilhas: TrilhaSchema,
    regras: RegraSchema,
    ameacas: AmeacaSchema,
};

const CATEGORIAS_SET = new Set<string>(CATEGORIAS);

// Fontes com arquivo físico em /files/, usadas apenas no deploy privado (estatico !== null).
// No deploy público o usuário cadastra as fontes manualmente em Configurações.
const FONTES_DEFAULT: Record<string, Omit<FonteConfig, "id">> = {
    OPRPG: { tipo: "dados", offset: 10, nomeArquivo: "OPRPG.pdf" },
    SAH: { tipo: "dados", offset: 1, nomeArquivo: "SAH.pdf" },
    AS1: { tipo: "dados", offset: 0, nomeArquivo: "AS1.pdf" },
    AS2: { tipo: "dados", offset: 0, nomeArquivo: "AS2.pdf" },
    AS3: { tipo: "dados", offset: 0, nomeArquivo: "AS3.pdf" },
    AS4: { tipo: "dados", offset: 0, nomeArquivo: "AS4.pdf" },
    AS5: { tipo: "dados", offset: 0, nomeArquivo: "AS5.pdf" },
    AS6: { tipo: "dados", offset: 0, nomeArquivo: "AS6.pdf" },
    AS7: { tipo: "dados", offset: 0, nomeArquivo: "AS7.pdf" },
    AS9: { tipo: "dados", offset: 0, nomeArquivo: "AS9.pdf" },
    AS11: { tipo: "dados", offset: 0, nomeArquivo: "A11.pdf" },
    OPRPGLUXO: { tipo: "visual", offset: 0, nomeArquivo: "OPRPGLUXO.jpg", label: "OPRPG Luxo" },
    INICIACAO: { tipo: "visual", offset: 0, nomeArquivo: "INICIACAO.png", label: "HQ Iniciação" },
    OSNF1: { tipo: "visual", offset: 0, nomeArquivo: "OSNF1.png", label: "HQ OSNF-1" },
    OSNF2: { tipo: "visual", offset: 0, nomeArquivo: "OSNF2.png", label: "HQ OSNF-2" },
    DESCONJ1: { tipo: "visual", offset: 0, nomeArquivo: "DESCONJ1.png", label: "HQ DESCONJ-1" },
    OJDA: { tipo: "visual", offset: 0, nomeArquivo: "OJDA.png", label: "HQ OJDA" },
};

type DadosEstaticos = {
    dados: Record<Categoria, unknown[]>;
    arquivos: ArquivoImportado[];
};

let cache_estatico_promise: Promise<DadosEstaticos | null> | null = null;

function obterEstaticoComCache(): Promise<DadosEstaticos | null> {
    if (!cache_estatico_promise) {
        cache_estatico_promise = carregarEstatico();
    }
    return cache_estatico_promise;
}

const chaveOverrides = (categoria: Categoria) => `${categoria}:__overrides__`;
const chaveExclusoes = (categoria: Categoria) => `${categoria}:__exclusoes__`;
const ehChaveEspecial = (key: string) => key.endsWith(":__overrides__") || key.endsWith(":__exclusoes__");

/**
 * Tenta carregar o bundle único gerado no build privado (/data/bundle.json).
 * Retorna null se não existir (dev ou deploy público).
 */
async function lerBundle(): Promise<{
    dados: Record<Categoria, unknown[]>;
    arquivos: ArquivoImportado[];
} | null> {
    try {
        const res = await fetch("/data/bundle.json", { cache: "no-cache" });
        if (!res.ok) return null;
        const content_type = res.headers.get("content-type") ?? "";
        if (!content_type.includes("application/json")) return null;

        const parsed = await res.json();
        if (!parsed || typeof parsed !== "object" || !parsed.dados || !Array.isArray(parsed.arquivos)) {
            return null;
        }

        const dados = criarMapaCategoriasVazio<unknown[]>(() => []);
        for (const categoria of CATEGORIAS) {
            const lista = parsed.dados[categoria];
            if (Array.isArray(lista)) dados[categoria] = lista;
        }

        return {
            dados,
            arquivos: (parsed.arquivos as ArquivoImportado[]).map((arq) => ({
                ...arq,
                origem: "estatico" as const,
            })),
        };
    } catch {
        return null;
    }
}

async function lerIndex(): Promise<Record<Categoria, string[]> | null> {
    try {
        const res = await fetch("/data/index.json", { cache: "no-cache" });
        if (!res.ok) return null;
        const content_type = res.headers.get("content-type") ?? "";
        if (!content_type.includes("application/json")) return null;
        return await res.json();
    } catch {
        return null;
    }
}

async function fetchJson(caminho: string): Promise<unknown[]> {
    try {
        const res = await fetch(`/data/${caminho}`);
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

/**
 * Carrega todos os dados estáticos: tenta /data/bundle.json (1 request em produção privada)
 * e faz fallback para /data/index.json buscando todas as categorias em paralelo.
 * Retorna null se não houver dados estáticos (deploy público).
 */
async function carregarEstatico(): Promise<{
    dados: Record<Categoria, unknown[]>;
    arquivos: ArquivoImportado[];
} | null> {
    const bundle = await lerBundle();
    if (bundle) return bundle;

    const index = await lerIndex();
    if (!index) return null;

    const dados = criarMapaCategoriasVazio<unknown[]>(() => []);
    const arquivos: ArquivoImportado[] = [];

    const resultados_por_categoria = await Promise.all(
        CATEGORIAS.map(async (categoria) => {
            const caminhos = index[categoria] ?? [];
            const resultados = await Promise.all(caminhos.map(fetchJson));
            return { categoria, caminhos, resultados };
        })
    );

    for (const { categoria, caminhos, resultados } of resultados_por_categoria) {
        for (let i = 0; i < caminhos.length; i++) {
            const itens = resultados[i];
            if (itens.length === 0) continue;

            dados[categoria].push(...itens);

            const nome_arquivo = caminhos[i].split("/").pop() ?? caminhos[i];
            arquivos.push({ nome: nome_arquivo, categoria, itens: itens.length, origem: "estatico" });
        }
    }

    return { dados, arquivos };
}

async function carregarEstadoCompleto(): Promise<{ novo_state: DataState; tem_dados: boolean }> {
    const novo_state: DataState = {
        poderes: [],
        rituais: [],
        equipamentos: [],
        origens: [],
        trilhas: [],
        regras: [],
        ameacas: [],
        fontes: {},
        fontesLocaisIds: [],
        fontesSalvasIds: [],
        fontesEstaticasIds: [],
        temDadosEstaticos: false,
        arquivosImportados: [],
        overrides: criarMapaCategoriasVazio<RegistroComId[]>(() => []),
        exclusoes: criarMapaCategoriasVazio<string[]>(() => []),
        nomesExcluidos: criarMapaCategoriasVazio<Record<string, string>>(() => ({})),
    };

    const [estatico, keys, fonte_keys, pdf_keys] = await Promise.all([
        obterEstaticoComCache(),
        dbGetAllKeys("dados"),
        dbGetAllKeys("fontes"),
        dbGetAllKeys("pdfs"),
    ]);

    novo_state.fontesLocaisIds = pdf_keys;
    novo_state.fontesSalvasIds = fonte_keys;
    novo_state.fontesEstaticasIds = estatico !== null ? Object.keys(FONTES_DEFAULT) : [];
    novo_state.temDadosEstaticos = estatico !== null;

    const ids_vistos_por_cat = criarMapaCategoriasVazio<Set<string>>(() => new Set<string>());

    if (estatico) {
        for (const categoria of CATEGORIAS) {
            const destino = novo_state[categoria] as unknown[];
            const vistos = ids_vistos_por_cat[categoria];
            for (const item of estatico.dados[categoria]) {
                const reg = item as RegistroComId;
                if (typeof reg?.id === "string") {
                    if (vistos.has(reg.id)) continue;
                    vistos.add(reg.id);
                }
                destino.push(item);
            }
        }
        novo_state.arquivosImportados.push(...estatico.arquivos);
    }

    const chaves_arquivos = keys.filter((key) => !ehChaveEspecial(key));
    const [arquivos_idb, fontes_idb, ajustes_por_categoria] = await Promise.all([
        Promise.all(
            chaves_arquivos.map(async (key) => ({
                key,
                itens: await dbGet<unknown[]>("dados", key),
            }))
        ),
        Promise.all(
            fonte_keys.map(async (key) => ({
                key,
                config: await dbGet<FonteConfig>("fontes", key),
            }))
        ),
        Promise.all(
            CATEGORIAS.map(async (categoria) => ({
                categoria,
                overrides: (await dbGet<RegistroComId[]>("dados", chaveOverrides(categoria))) || [],
                exclusoes: (await dbGet<string[]>("dados", chaveExclusoes(categoria))) || [],
            }))
        ),
    ]);

    for (const { key, itens } of arquivos_idb) {
        if (!itens || itens.length === 0) continue;
        const sep_index = key.indexOf(":");
        if (sep_index <= 0) continue;
        const categoria_bruta = key.slice(0, sep_index);
        if (!CATEGORIAS_SET.has(categoria_bruta)) continue;
        const categoria = categoria_bruta as Categoria;
        const nome_arquivo = key.slice(sep_index + 1);

        const destino = novo_state[categoria] as unknown[];
        const vistos = ids_vistos_por_cat[categoria];
        for (const item of itens) {
            const reg = item as RegistroComId;
            if (typeof reg?.id === "string") {
                if (vistos.has(reg.id)) continue;
                vistos.add(reg.id);
            }
            destino.push(item);
        }
        novo_state.arquivosImportados.push({
            nome: nome_arquivo,
            categoria,
            itens: itens.length,
            origem: "local",
        });
    }

    for (const { key, config } of fontes_idb) {
        if (config) novo_state.fontes[key] = config;
    }

    if (estatico !== null) {
        for (const [id, config] of Object.entries(FONTES_DEFAULT)) {
            if (!novo_state.fontes[id]) {
                novo_state.fontes[id] = { id, ...config };
            }
        }
    }

    for (const { categoria, overrides, exclusoes } of ajustes_por_categoria) {
        novo_state.overrides[categoria] = overrides;
        novo_state.exclusoes[categoria] = exclusoes;

        if (overrides.length === 0 && exclusoes.length === 0) continue;

        const override_map = new Map(overrides.map((o) => [o.id, o]));
        const exclusoes_set = new Set(exclusoes);

        const lista_atual = novo_state[categoria] as unknown as RegistroComId[];
        for (const item of lista_atual) {
            if (exclusoes_set.has(item.id)) {
                novo_state.nomesExcluidos[categoria][item.id] = String(
                    item.nome ?? item.titulo ?? item.id
                );
            }
        }
        (novo_state as Record<Categoria, unknown>)[categoria] = lista_atual
            .filter((i) => !exclusoes_set.has(i.id))
            .map((i) => override_map.get(i.id) ?? i);
    }

    const tem_dados = CATEGORIAS.some((c) => (novo_state[c] as unknown[]).length > 0);
    return { novo_state, tem_dados };
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
    const [status, setStatus] = useState<"loading" | "empty" | "ready">("loading");
    const [state, setState] = useState<DataState>({
        poderes: [],
        rituais: [],
        equipamentos: [],
        origens: [],
        trilhas: [],
        regras: [],
        ameacas: [],
        fontes: {},
        fontesLocaisIds: [],
        fontesSalvasIds: [],
        fontesEstaticasIds: [],
        temDadosEstaticos: false,
        arquivosImportados: [],
        overrides: { poderes: [], rituais: [], equipamentos: [], origens: [], trilhas: [], regras: [], ameacas: [] },
        exclusoes: { poderes: [], rituais: [], equipamentos: [], origens: [], trilhas: [], regras: [], ameacas: [] },
        nomesExcluidos: { poderes: {}, rituais: {}, equipamentos: {}, origens: {}, trilhas: {}, regras: {}, ameacas: {} },
    });

    const entrarSemDados = useCallback(() => {
        setStatus("ready");
    }, []);

    const fontes_ref = useRef(state.fontes);
    useEffect(() => {
        fontes_ref.current = state.fontes;
    }, [state.fontes]);

    const carregarTudo = useCallback(async (silencioso = false) => {
        if (!silencioso) setStatus("loading");
        const { novo_state, tem_dados } = await carregarEstadoCompleto();
        setState(novo_state);
        setStatus(tem_dados ? "ready" : "empty");
    }, []);

    useEffect(() => {
        let cancelado = false;
        carregarEstadoCompleto().then(({ novo_state, tem_dados }) => {
            if (cancelado) return;
            setState(novo_state);
            setStatus(tem_dados ? "ready" : "empty");
        });
        return () => {
            cancelado = true;
        };
    }, []);

    const importarArray = useCallback(
        async (
            categoria: Categoria,
            array: unknown[],
            nome_arquivo: string
        ): Promise<{ itens: number; erros: number; detalhesErros: ErroImportacaoDetalhe[] }> => {
        const schema = SCHEMAS[categoria];
        const validos: unknown[] = [];
        let erros = 0;
        const detalhes_erros: ErroImportacaoDetalhe[] = [];

        for (let idx = 0; idx < array.length; idx++) {
            const item = array[idx];
            const result = schema.safeParse(item);
            if (result.success) {
                validos.push(result.data);
            } else {
                erros++;
                const flattened = result.error.flatten();
                const campos_erros = [
                    ...flattened.formErrors,
                    ...Object.entries(flattened.fieldErrors).map(
                        ([campo, msgs]) =>
                            `${campo}: ${Array.isArray(msgs) ? msgs.join(", ") : String(msgs ?? "")}`
                    ),
                ];
                const nome_bruto =
                    item && typeof item === "object" && "nome" in item
                        ? String((item as Record<string, unknown>).nome ?? "")
                        : undefined;
                detalhes_erros.push({
                    arquivo: nome_arquivo,
                    categoria,
                    indice: idx + 1,
                    nome: nome_bruto || undefined,
                    erros: campos_erros.length > 0 ? campos_erros : ["Formato inválido"],
                });
                console.warn(`Item inválido em ${categoria}:`, flattened);
            }
        }

        const key = `${categoria}:${nome_arquivo}`;
        await dbSet("dados", key, validos);

        setState((prev) => {
            const ja_existe = prev.arquivosImportados.find(
                (a) => a.nome === nome_arquivo && a.categoria === categoria && a.origem === "local"
            );
            return {
                ...prev,
                [categoria]: [...(prev[categoria] as unknown[]), ...validos],
                arquivosImportados: ja_existe
                    ? prev.arquivosImportados.map((a) =>
                        a.nome === nome_arquivo && a.categoria === categoria && a.origem === "local"
                            ? { ...a, itens: validos.length } : a)
                    : [...prev.arquivosImportados, { nome: nome_arquivo, categoria, itens: validos.length, origem: "local" }],
            };
        });

        return { itens: validos.length, erros, detalhesErros: detalhes_erros };
    }, []);

    const importarJson = useCallback(async (
        categoria: Categoria | null,
        arquivos: File | File[]
    ): Promise<ResultadoImportacao> => {
        const lista = Array.isArray(arquivos) ? arquivos : [arquivos];
        let total_itens = 0;
        let total_erros = 0;
        const detalhes_erros: ErroImportacaoDetalhe[] = [];

        for (const arquivo of lista) {
            const texto = await arquivo.text();
            let json: unknown;
            try {
                json = JSON.parse(texto);
            } catch {
                total_erros++;
                detalhes_erros.push({
                    arquivo: arquivo.name,
                    categoria: categoria ?? "regras",
                    indice: 0,
                    erros: ["JSON malformado (erro de sintaxe)."],
                });
                continue;
            }

            const is_multi = !Array.isArray(json) && typeof json === "object" && json !== null &&
                CATEGORIAS.some(c => c in (json as Record<string, unknown>));

            if (is_multi) {
                const obj = json as Record<string, unknown>;
                for (const cat of CATEGORIAS) {
                    const array = Array.isArray(obj[cat]) ? obj[cat] as unknown[] : null;
                    if (!array || array.length === 0) continue;
                    const { itens, erros, detalhesErros: det } = await importarArray(cat, array, arquivo.name);
                    total_itens += itens;
                    total_erros += erros;
                    detalhes_erros.push(...det);
                }
            } else {
                if (!categoria) {
                    total_erros++;
                    detalhes_erros.push({
                        arquivo: arquivo.name,
                        categoria: "regras",
                        indice: 0,
                        erros: ["Arquivo de categoria única: selecione a categoria específica para importar."],
                    });
                    continue;
                }
                const array = Array.isArray(json) ? json :
                    (typeof json === "object" && json !== null
                        ? (Object.values(json as Record<string, unknown>).find(Array.isArray) as unknown[] | undefined)
                        : undefined);
                if (!array) {
                    total_erros++;
                    detalhes_erros.push({
                        arquivo: arquivo.name,
                        categoria,
                        indice: 0,
                        erros: ["Nenhuma lista de registros encontrada no JSON."],
                    });
                    continue;
                }
                const { itens, erros, detalhesErros: det } = await importarArray(categoria, array, arquivo.name);
                total_itens += itens;
                total_erros += erros;
                detalhes_erros.push(...det);
            }
        }

        if (status === "empty" && total_itens > 0) setStatus("ready");
        return { ok: total_itens > 0, itens: total_itens, erros: total_erros, detalhesErros: detalhes_erros };
    }, [status, importarArray]);

    const removerArquivo = useCallback(async (nome_arquivo: string, categoria: Categoria) => {
        await dbDelete("dados", `${categoria}:${nome_arquivo}`);
        await carregarTudo(true);
    }, [carregarTudo]);

    const limparCategoria = useCallback(async (categoria: Categoria) => {
        const keys = await dbGetAllKeys("dados");
        await Promise.all(
            keys.filter((key) => key.startsWith(`${categoria}:`)).map((key) => dbDelete("dados", key))
        );
        await carregarTudo(true);
    }, [carregarTudo]);

    const limparApenasDados = useCallback(async () => {
        await dbClear("dados");
        await carregarTudo(true);
    }, [carregarTudo]);

    const salvarFonte = useCallback(async (config: FonteConfig, arquivo?: File) => {
        const { arquivo: blob_existente, ...config_sem_blob } = config;
        void blob_existente;
        await dbSet("fontes", config.id, config_sem_blob);

        if (arquivo) {
            const blob = new Blob([await arquivo.arrayBuffer()], { type: arquivo.type });
            await dbSet("pdfs", config.id, blob);
        }

        setState((prev) => ({
            ...prev,
            fontes: { ...prev.fontes, [config.id]: config },
            fontesLocaisIds:
                arquivo && !prev.fontesLocaisIds.includes(config.id)
                    ? [...prev.fontesLocaisIds, config.id]
                    : prev.fontesLocaisIds,
            fontesSalvasIds: prev.fontesSalvasIds.includes(config.id)
                ? prev.fontesSalvasIds
                : [...prev.fontesSalvasIds, config.id],
        }));
    }, []);

    const removerFonte = useCallback(async (id: string) => {
        await dbDelete("fontes", id);
        await dbDelete("pdfs", id);
        await carregarTudo(true);
    }, [carregarTudo]);

    const getBlobUrlFonte = useCallback(async (id: string): Promise<string | null> => {
        const blob = await dbGet<Blob>("pdfs", id);
        if (blob) return URL.createObjectURL(blob);

        const nome_arquivo = fontes_ref.current[id]?.nomeArquivo;
        if (!nome_arquivo) return null;

        const url_estatica = `/files/${nome_arquivo}`;

        if ("caches" in window) {
            try {
                const cache = await caches.open("visao-oculto-pdfs");
                const cached = await cache.match(url_estatica);
                if (cached) {
                    const blob_cache = await cached.blob();
                    return URL.createObjectURL(blob_cache);
                }
            } catch {
                // ignora falha ao consultar Cache API
            }
        }

        return url_estatica;
    }, []);

    const limparTudo = useCallback(async () => {
        await dbClear("dados");
        await dbClear("fontes");
        await dbClear("pdfs");
        await carregarTudo();
    }, [carregarTudo]);

    const exportarPacote = useCallback(async () => {
        const pacote: Record<string, unknown> = {};
        for (const categoria of CATEGORIAS) pacote[categoria] = state[categoria];
        pacote.fontes = Object.entries(state.fontes).map(([id, f]) => ({ id, offset: f.offset }));

        baixarJson(pacote, "visao-do-oculto-dados.json");
    }, [state]);

    const exportarHomebrews = useCallback(async (): Promise<number> => {
        const pacote: Record<string, unknown[]> = {};
        let total = 0;

        for (const categoria of CATEGORIAS) {
            const meus = (await dbGet<RegistroComId[]>("dados", `${categoria}:meus-registros.json`)) ?? [];
            const ids_vistos = new Set(meus.map((i) => i.id));
            const extras = (state[categoria] as unknown as RegistroComId[]).filter(
                (i) => typeof i.id === "string" && i.id.startsWith("hb_") && !ids_vistos.has(i.id)
            );
            const combinados = [...meus, ...extras];
            if (combinados.length > 0) {
                pacote[categoria] = combinados;
                total += combinados.length;
            }
        }

        if (total === 0) return 0;

        baixarJson(pacote, "visao-do-oculto-homebrew.json");
        return total;
    }, [state]);

    const coletarDadosBackup = useCallback(async (): Promise<DadosBackupBruto> => {
        const [estatico, chaves_dados, chaves_fontes] = await Promise.all([
            obterEstaticoComCache(),
            dbGetAllKeys("dados"),
            dbGetAllKeys("fontes"),
        ]);

        const chaves_arquivos = chaves_dados.filter((key) => !ehChaveEspecial(key));

        const [entradas_arquivos, entradas_ajustes, entradas_fontes] = await Promise.all([
            Promise.all(
                chaves_arquivos.map(async (key) => ({
                    key,
                    itens: await dbGet<unknown[]>("dados", key),
                }))
            ),
            Promise.all(
                CATEGORIAS.map(async (categoria) => ({
                    categoria,
                    overrides: (await dbGet<RegistroComId[]>("dados", chaveOverrides(categoria))) ?? [],
                    exclusoes: (await dbGet<string[]>("dados", chaveExclusoes(categoria))) ?? [],
                }))
            ),
            Promise.all(chaves_fontes.map((key) => dbGet<FonteConfig>("fontes", key))),
        ]);

        const arquivos: Record<string, unknown[]> = {};
        const ids_exportados_por_cat = criarMapaCategoriasVazio<Set<string>>(() => new Set<string>());

        for (const { key, itens } of entradas_arquivos) {
            if (!Array.isArray(itens) || itens.length === 0) continue;
            arquivos[key] = itens;
            const sep = key.indexOf(":");
            const cat = sep > 0 ? key.slice(0, sep) : "";
            if (CATEGORIAS_SET.has(cat)) {
                const vistos = ids_exportados_por_cat[cat as Categoria];
                for (const item of itens) {
                    const id = (item as RegistroComId)?.id;
                    if (typeof id === "string") vistos.add(id);
                }
            }
        }

        if (estatico) {
            for (const categoria of CATEGORIAS) {
                const vistos = ids_exportados_por_cat[categoria];
                const estaticos_restantes = estatico.dados[categoria].filter((item) => {
                    const id = (item as RegistroComId)?.id;
                    return typeof id !== "string" || !vistos.has(id);
                });
                if (estaticos_restantes.length > 0) {
                    arquivos[`${categoria}:dados-estaticos.json`] = estaticos_restantes;
                }
            }
        }

        const overrides = criarMapaCategoriasVazio<RegistroComId[]>(() => []);
        const exclusoes = criarMapaCategoriasVazio<string[]>(() => []);
        for (const { categoria, overrides: ov, exclusoes: ex } of entradas_ajustes) {
            overrides[categoria] = ov;
            exclusoes[categoria] = ex;
        }

        const fontes_mapa = new Map<string, Omit<FonteConfig, "arquivo">>();
        if (estatico) {
            for (const [id, cfg] of Object.entries(FONTES_DEFAULT)) {
                fontes_mapa.set(id, { id, ...cfg });
            }
        }
        for (const cfg of entradas_fontes) {
            if (cfg) {
                const { arquivo: _blob, ...sem_blob } = cfg;
                void _blob;
                fontes_mapa.set(cfg.id, sem_blob);
            }
        }

        return { arquivos, overrides, exclusoes, fontes: Array.from(fontes_mapa.values()) };
    }, []);

    const restaurarDadosBackup = useCallback(
        async (dados_backup: DadosBackupBruto, modo: "mesclar" | "substituir") => {
            if (modo === "substituir") {
                await dbClear("dados");
                await dbClear("fontes");
            }

            const estatico = await obterEstaticoComCache();
            const static_ids_por_cat = criarMapaCategoriasVazio<Set<string>>(() => new Set<string>());
            if (estatico) {
                for (const categoria of CATEGORIAS) {
                    const set = static_ids_por_cat[categoria];
                    for (const item of estatico.dados[categoria]) {
                        const id = (item as RegistroComId)?.id;
                        if (typeof id === "string") set.add(id);
                    }
                }
            }

            for (const [key, itens] of Object.entries(dados_backup.arquivos ?? {})) {
                if (!Array.isArray(itens)) continue;
                const sep = key.indexOf(":");
                if (sep === -1) continue;
                const categoria = key.slice(0, sep) as Categoria;
                const schema = SCHEMAS[categoria];
                if (!schema) continue;

                const is_estatico_exportado = key.endsWith(":dados-estaticos.json");
                const static_ids = static_ids_por_cat[categoria];

                const validos: unknown[] = [];
                for (const item of itens) {
                    const parsed = schema.safeParse(item);
                    if (!parsed.success) continue;
                    const reg = parsed.data as RegistroComId;
                    if (is_estatico_exportado && estatico && static_ids.has(reg.id)) {
                        continue;
                    }
                    validos.push(reg);
                }

                if (validos.length === 0) continue;

                if (modo === "mesclar") {
                    const existentes = (await dbGet<RegistroComId[]>("dados", key)) ?? [];
                    const mapa = new Map<string, RegistroComId>();
                    for (const e of existentes) mapa.set(e.id, e);
                    for (const v of validos as RegistroComId[]) mapa.set(v.id, v);
                    await dbSet("dados", key, Array.from(mapa.values()));
                } else {
                    await dbSet("dados", key, validos);
                }
            }

            for (const categoria of CATEGORIAS) {
                const ov = dados_backup.overrides?.[categoria] ?? [];
                const ex = dados_backup.exclusoes?.[categoria] ?? [];

                if (ov.length > 0 || modo === "substituir") {
                    if (modo === "mesclar") {
                        const existentes = (await dbGet<RegistroComId[]>("dados", chaveOverrides(categoria))) ?? [];
                        const mapa = new Map<string, RegistroComId>();
                        for (const e of existentes) mapa.set(e.id, e);
                        for (const o of ov) mapa.set(o.id, o);
                        await dbSet("dados", chaveOverrides(categoria), Array.from(mapa.values()));
                    } else if (ov.length > 0) {
                        await dbSet("dados", chaveOverrides(categoria), ov);
                    }
                }

                if (ex.length > 0 || modo === "substituir") {
                    if (modo === "mesclar") {
                        const existentes = (await dbGet<string[]>("dados", chaveExclusoes(categoria))) ?? [];
                        await dbSet("dados", chaveExclusoes(categoria), Array.from(new Set([...existentes, ...ex])));
                    } else if (ex.length > 0) {
                        await dbSet("dados", chaveExclusoes(categoria), ex);
                    }
                }
            }

            for (const fonte of dados_backup.fontes ?? []) {
                if (!fonte?.id) continue;
                const padrao = estatico ? FONTES_DEFAULT[fonte.id] : undefined;
                const igual_ao_padrao =
                    padrao &&
                    padrao.offset === fonte.offset &&
                    padrao.tipo === fonte.tipo &&
                    padrao.nomeArquivo === fonte.nomeArquivo &&
                    padrao.label === fonte.label;
                if (igual_ao_padrao) continue;
                await dbSet("fontes", fonte.id, fonte);
            }

            await carregarTudo(true);
        },
        [carregarTudo]
    );

    const exportarCategoria = useCallback((categoria: Categoria) => {
        baixarJson(state[categoria], `${categoria}.json`);
    }, [state]);

    const exportarArquivo = useCallback(async (nome_arquivo: string, categoria: Categoria) => {
        const key = `${categoria}:${nome_arquivo}`;
        const itens = await dbGet<unknown[]>("dados", key);
        if (!itens) return;
        baixarJson(itens, nome_arquivo);
    }, []);

    const salvarRegistro = useCallback(async (categoria: Categoria, item: Record<string, unknown>) => {
        const schema = SCHEMAS[categoria];
        const is_edit = Boolean(item.id);

        const item_completo = {
            ...item,
            id: (typeof item.id === "string" && item.id) ? item.id : `hb_${crypto.randomUUID()}`,
            codigo: item.codigo || Date.now()
        };

        const result = schema.safeParse(item_completo);

        if (!result.success) {
            console.error("Erro de validação:", result.error.flatten());
            const field_errors = result.error.flatten().fieldErrors;
            const error_msg = Object.entries(field_errors)
                .map(([field, msgs]) => `${field.toUpperCase()}: ${Array.isArray(msgs) ? msgs.join(", ") : String(msgs ?? "")}`)
                .join(" | ");
            throw new Error(`Erro: ${error_msg}`);
        }

        const item_validado = result.data as RegistroComId;

        let key_destino: string | null = null;
        if (is_edit) {
            const todas_chaves = await dbGetAllKeys("dados");
            for (const key of todas_chaves) {
                if (!key.startsWith(`${categoria}:`)) continue;
                if (ehChaveEspecial(key)) continue;

                const itens = await dbGet<RegistroComId[]>("dados", key) || [];
                if (itens.some((i) => i.id === item_validado.id)) {
                    key_destino = key;
                    break;
                }
            }
        }

        if (key_destino) {
            const itens_existentes = await dbGet<RegistroComId[]>("dados", key_destino) || [];
            const nova_lista = itens_existentes.map((i) => i.id === item_validado.id ? item_validado : i);
            await dbSet("dados", key_destino, nova_lista);
        } else if (is_edit) {
            const override_key = chaveOverrides(categoria);
            const overrides_existentes = await dbGet<RegistroComId[]>("dados", override_key) || [];
            const novos_overrides = [
                item_validado,
                ...overrides_existentes.filter((i) => i.id !== item_validado.id),
            ];
            await dbSet("dados", override_key, novos_overrides);
        } else {
            const nome_arquivo = "meus-registros.json";
            const key = `${categoria}:${nome_arquivo}`;
            const itens_existentes = await dbGet<RegistroComId[]>("dados", key) || [];
            await dbSet("dados", key, [item_validado, ...itens_existentes]);
        }

        await carregarTudo(true);
    }, [carregarTudo]);

    const removerRegistro = useCallback(async (categoria: Categoria, id: string) => {
        const todas_chaves = await dbGetAllKeys("dados");
        let removido_de_arquivo = false;

        for (const key of todas_chaves) {
            if (!key.startsWith(`${categoria}:`)) continue;
            if (ehChaveEspecial(key)) continue;

            const itens = await dbGet<RegistroComId[]>("dados", key) || [];
            if (!itens.some((i) => i.id === id)) continue;

            const nova_lista = itens.filter((i) => i.id !== id);
            await dbSet("dados", key, nova_lista);
            removido_de_arquivo = true;
        }

        if (!removido_de_arquivo) {
            const exclusao_key = chaveExclusoes(categoria);
            const exclusoes_existentes = await dbGet<string[]>("dados", exclusao_key) || [];
            if (!exclusoes_existentes.includes(id)) {
                await dbSet("dados", exclusao_key, [...exclusoes_existentes, id]);
            }
        }

        const override_key = chaveOverrides(categoria);
        const overrides_existentes = await dbGet<RegistroComId[]>("dados", override_key) || [];
        if (overrides_existentes.some((i) => i.id === id)) {
            await dbSet("dados", override_key, overrides_existentes.filter((i) => i.id !== id));
        }

        await carregarTudo(true);
    }, [carregarTudo]);

    // Reverte override para voltar a mostrar a versão original do arquivo estático
    const reverterOverride = useCallback(async (categoria: Categoria, id: string) => {
        const override_key = chaveOverrides(categoria);
        const overrides_existentes = await dbGet<RegistroComId[]>("dados", override_key) || [];
        await dbSet("dados", override_key, overrides_existentes.filter((i) => i.id !== id));
        await carregarTudo(true);
    }, [carregarTudo]);

    // Reverte exclusão para restaurar item excluído do arquivo estático
    const reverterExclusao = useCallback(async (categoria: Categoria, id: string) => {
        const exclusao_key = chaveExclusoes(categoria);
        const exclusoes_existentes = await dbGet<string[]>("dados", exclusao_key) || [];
        await dbSet("dados", exclusao_key, exclusoes_existentes.filter((i: string) => i !== id));
        await carregarTudo(true);
    }, [carregarTudo]);

    const fontes_index = useMemo(() => {
        const mapa = new Map<string, FonteConfig>();
        for (const fonte of Object.values(state.fontes)) {
            mapa.set(fonte.id, fonte);
            if (fonte.label) mapa.set(fonte.label, fonte);
        }
        return mapa;
    }, [state.fontes]);

    const indice_referencias = useMemo(
        () =>
            criarIndiceReferencias({
                poderes: state.poderes,
                rituais: state.rituais,
                equipamentos: state.equipamentos,
                origens: state.origens,
                trilhas: state.trilhas,
                regras: state.regras,
                ameacas: state.ameacas,
            }),
        [
            state.poderes,
            state.rituais,
            state.equipamentos,
            state.origens,
            state.trilhas,
            state.regras,
            state.ameacas,
        ]
    );

    const context_value = useMemo<DataContextValue>(
        () => ({
            ...state,
            fontesIndex: fontes_index,
            indiceReferencias: indice_referencias,
            entrarSemDados,
            status,
            importarJson,
            removerArquivo,
            limparCategoria,
            limparApenasDados,
            salvarFonte,
            removerFonte,
            getBlobUrlFonte,
            limparTudo,
            exportarPacote,
            exportarHomebrews,
            coletarDadosBackup,
            restaurarDadosBackup,
            exportarCategoria,
            exportarArquivo,
            salvarRegistro,
            removerRegistro,
            reverterOverride,
            reverterExclusao,
        }),
        [
            state,
            fontes_index,
            indice_referencias,
            entrarSemDados,
            status,
            importarJson,
            removerArquivo,
            limparCategoria,
            limparApenasDados,
            salvarFonte,
            removerFonte,
            getBlobUrlFonte,
            limparTudo,
            exportarPacote,
            exportarHomebrews,
            coletarDadosBackup,
            restaurarDadosBackup,
            exportarCategoria,
            exportarArquivo,
            salvarRegistro,
            removerRegistro,
            reverterOverride,
            reverterExclusao,
        ]
    );

    return (
        <DataContext.Provider value={context_value}>
            {children}
        </DataContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
    const ctx = useContext(DataContext);
    if (!ctx) throw new Error("useData deve ser usado dentro de DataProvider");
    return ctx;
}