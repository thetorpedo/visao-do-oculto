import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

export type EstadoFiltro = "neutro" | "incluir" | "excluir";
export type OperadorFiltro = "and" | "or";

export interface ConfigFiltro {
    id: string;
    label: string;
    opcoes: string[] | "auto";
    match?: "exact" | "partial" | "array";
}

export interface FiltroAtivo {
    [filtroId: string]: {
        [opcao: string]: EstadoFiltro;
    };
}

export interface OperadoresAtivos {
    [filtroId: string]: OperadorFiltro;
}

const DEBOUNCE_URL_MS = 250;

function getValorCampo(item: Record<string, unknown>, caminho: string): unknown {
    if (!caminho.includes(".")) return item[caminho];
    return caminho.split(".").reduce<unknown>((obj, chave) => {
        if (obj && typeof obj === "object" && !Array.isArray(obj)) {
            return (obj as Record<string, unknown>)[chave];
        }
        return undefined;
    }, item);
}

function extrairOpcoes(dados: Record<string, unknown>[], caminho: string): string[] {
    const valores = new Set<string>();
    for (const item of dados) {
        const valor = getValorCampo(item, caminho);
        if (Array.isArray(valor)) {
            for (const entrada of valor) {
                if (entrada) valores.add(String(entrada));
            }
        } else if (valor !== null && valor !== undefined) {
            valores.add(String(valor));
        }
    }
    return Array.from(valores).sort();
}

function proximoEstado(atual: EstadoFiltro): EstadoFiltro {
    if (atual === "neutro") return "incluir";
    if (atual === "incluir") return "excluir";
    return "neutro";
}

function serializarFiltros(filtros: FiltroAtivo): Record<string, string> {
    const params: Record<string, string> = {};
    for (const [filtro_id, opcoes] of Object.entries(filtros)) {
        const partes: string[] = [];
        for (const [opcao, estado] of Object.entries(opcoes)) {
            if (estado === "incluir") partes.push(`+${opcao}`);
            if (estado === "excluir") partes.push(`-${opcao}`);
        }
        if (partes.length > 0) params[filtro_id] = partes.join(",");
    }
    return params;
}

function deserializarFiltros(params: URLSearchParams, configs: ConfigFiltro[]): FiltroAtivo {
    const filtros: FiltroAtivo = {};
    for (const config of configs) {
        const valor = params.get(config.id);
        if (!valor) continue;
        filtros[config.id] = {};
        for (const parte of valor.split(",")) {
            const estado: EstadoFiltro = parte.startsWith("+") ? "incluir" : "excluir";
            const opcao = parte.slice(1);
            if (opcao) filtros[config.id][opcao] = estado;
        }
    }
    return filtros;
}

function construirChaveFiltros(params: URLSearchParams, configs: ConfigFiltro[]): string {
    const filtrados = new URLSearchParams();
    for (const config of configs) {
        const valor = params.get(config.id);
        if (valor) filtrados.set(config.id, valor);
        const op = params.get(`_op_${config.id}`);
        if (op === "and") filtrados.set(`_op_${config.id}`, "and");
    }
    return filtrados.toString();
}

interface ClausulaCompilada {
    id: string;
    match: "exact" | "partial" | "array";
    operador: OperadorFiltro;
    incluir: string[];
    excluir: string[];
}

function correspondeOpcao(valor: unknown, opcao: string, match: "exact" | "partial" | "array"): boolean {
    if (match === "partial") {
        return typeof valor === "string" && valor.toLowerCase().includes(opcao);
    }
    if (match === "array") {
        return Array.isArray(valor) && valor.includes(opcao);
    }
    if (Array.isArray(valor)) {
        return valor.some((entrada) => String(entrada) === opcao);
    }
    return String(valor ?? "") === opcao;
}

export function useFiltros<T extends Record<string, unknown>>(
    dados: T[],
    configs: ConfigFiltro[],
    opcoes?: { ignorarIdUrl?: boolean }
) {
    const [search_params, setSearchParams] = useSearchParams();
    const ignorar_id_url = opcoes?.ignorarIdUrl ?? false;
    const id_url = ignorar_id_url ? null : search_params.get("id");

    const busca_url = search_params.get("busca") ?? "";
    const busca_url_ref = useRef(busca_url);
    useEffect(() => {
        busca_url_ref.current = busca_url;
    }, [busca_url]);

    const [estado_busca, setEstadoBusca] = useState({ url_base: busca_url, valor: busca_url });
    const timer_url_ref = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Se a URL mudou externamente (ex: navegação vinda do GlobalSearch), reflete imediatamente
    const busca = estado_busca.url_base === busca_url ? estado_busca.valor : busca_url;

    useEffect(() => {
        return () => {
            if (timer_url_ref.current) clearTimeout(timer_url_ref.current);
        };
    }, []);

    const setBusca = useCallback(
        (valor: string) => {
            setEstadoBusca({ url_base: busca_url_ref.current, valor });

            if (timer_url_ref.current) clearTimeout(timer_url_ref.current);
            timer_url_ref.current = setTimeout(() => {
                setSearchParams(
                    (prev) => {
                        const atual = prev.get("busca") ?? "";
                        if (atual === valor) return prev;
                        const proximo = new URLSearchParams(prev);
                        if (valor) {
                            proximo.set("busca", valor);
                            if (!ignorar_id_url) proximo.delete("id");
                        } else {
                            proximo.delete("busca");
                        }
                        return proximo;
                    },
                    { replace: true }
                );
                setEstadoBusca((prev) => (prev.valor === valor ? { url_base: valor, valor } : prev));
            }, DEBOUNCE_URL_MS);
        },
        [ignorar_id_url, setSearchParams]
    );

    // Valor diferido para a filtragem pesada não travar o teclado mobile
    const busca_diferida = useDeferredValue(busca);

    // Isola mudanças na query `?busca=` para não recalcular filtros de categoria
    const chave_filtros = useMemo(
        () => construirChaveFiltros(search_params, configs),
        [search_params, configs]
    );

    const { filtros_ativos, operadores_ativos } = useMemo(() => {
        const params_filtros = new URLSearchParams(chave_filtros);
        const filtros = deserializarFiltros(params_filtros, configs);
        const ops: OperadoresAtivos = {};
        for (const config of configs) {
            const op = params_filtros.get(`_op_${config.id}`);
            ops[config.id] = op === "and" ? "and" : "or";
        }
        return { filtros_ativos: filtros, operadores_ativos: ops };
    }, [chave_filtros, configs]);

    const toggleOperador = useCallback(
        (filtro_id: string) => {
            setSearchParams(
                (prev) => {
                    const proximo = new URLSearchParams(prev);
                    const op_atual = prev.get(`_op_${filtro_id}`) === "and" ? "and" : "or";
                    const novo_op = op_atual === "or" ? "and" : "or";

                    if (novo_op === "and") proximo.set(`_op_${filtro_id}`, "and");
                    else proximo.delete(`_op_${filtro_id}`);

                    return proximo;
                },
                { replace: true }
            );
        },
        [setSearchParams]
    );

    const toggleFiltro = useCallback(
        (filtro_id: string, opcao: string) => {
            setSearchParams(
                (prev) => {
                    const proximo = new URLSearchParams(prev);
                    if (!ignorar_id_url) proximo.delete("id");
                    const filtros_atuais = deserializarFiltros(prev, configs);
                    const estado_atual = filtros_atuais[filtro_id]?.[opcao] ?? "neutro";
                    const novo_estado = proximoEstado(estado_atual);

                    if (!filtros_atuais[filtro_id]) filtros_atuais[filtro_id] = {};
                    filtros_atuais[filtro_id][opcao] = novo_estado;

                    const tem_ativo = Object.values(filtros_atuais[filtro_id]).some(
                        (estado) => estado !== "neutro"
                    );
                    if (!tem_ativo) {
                        delete filtros_atuais[filtro_id];
                        proximo.delete(`_op_${filtro_id}`);
                    }

                    const serializado = serializarFiltros(filtros_atuais);
                    for (const [chave, valor] of Object.entries(serializado)) proximo.set(chave, valor);

                    for (const config of configs) {
                        if (!serializado[config.id]) proximo.delete(config.id);
                    }

                    return proximo;
                },
                { replace: true }
            );
        },
        [setSearchParams, configs, ignorar_id_url]
    );

    const limparFiltros = useCallback(() => {
        setSearchParams(
            (prev) => {
                const proximo = new URLSearchParams(prev);
                for (const config of configs) {
                    proximo.delete(config.id);
                    proximo.delete(`_op_${config.id}`);
                }
                return proximo;
            },
            { replace: true }
        );
    }, [setSearchParams, configs]);

    const limparIdFiltro = useCallback(() => {
        setSearchParams(
            (prev) => {
                const proximo = new URLSearchParams(prev);
                proximo.delete("id");
                return proximo;
            },
            { replace: true }
        );
    }, [setSearchParams]);

    const limparTudo = useCallback(() => {
        if (timer_url_ref.current) clearTimeout(timer_url_ref.current);
        setEstadoBusca({ url_base: "", valor: "" });
        setSearchParams({}, { replace: true });
    }, [setSearchParams]);

    const opcoes_resolvidas = useMemo(
        () =>
            configs.map((config) => ({
                ...config,
                opcoes: config.opcoes === "auto" ? extrairOpcoes(dados, config.id) : config.opcoes,
            })),
        [configs, dados]
    );

    const clausulas_ativas = useMemo<ClausulaCompilada[]>(() => {
        const lista: ClausulaCompilada[] = [];
        for (const config of configs) {
            const estados = filtros_ativos[config.id];
            if (!estados) continue;

            const match = config.match ?? "exact";
            const incluir: string[] = [];
            const excluir: string[] = [];

            for (const [opcao, estado] of Object.entries(estados)) {
                if (estado === "neutro") continue;
                const valor_opcao = match === "partial" ? opcao.toLowerCase() : opcao;
                if (estado === "incluir") incluir.push(valor_opcao);
                else excluir.push(valor_opcao);
            }

            if (incluir.length > 0 || excluir.length > 0) {
                lista.push({
                    id: config.id,
                    match,
                    operador: operadores_ativos[config.id] ?? "or",
                    incluir,
                    excluir,
                });
            }
        }
        return lista;
    }, [configs, filtros_ativos, operadores_ativos]);

    const tem_filtro_ativo = clausulas_ativas.length > 0;

    const id_filtro_ativo = useMemo(() => {
        if (!id_url || tem_filtro_ativo || busca_diferida.trim().length > 0) return null;
        return dados.some((item) => String(item.id ?? "") === id_url) ? id_url : null;
    }, [id_url, tem_filtro_ativo, busca_diferida, dados]);

    const dados_filtrados = useMemo(() => {
        if (id_filtro_ativo) {
            return dados.filter((item) => String(item.id ?? "") === id_filtro_ativo);
        }
        if (clausulas_ativas.length === 0) return dados;

        return dados.filter((item) => {
            for (const clausula of clausulas_ativas) {
                const valor = getValorCampo(item, clausula.id);

                for (const opcao_excluir of clausula.excluir) {
                    if (correspondeOpcao(valor, opcao_excluir, clausula.match)) return false;
                }

                if (clausula.incluir.length > 0) {
                    if (clausula.operador === "and") {
                        for (const opcao_incluir of clausula.incluir) {
                            if (!correspondeOpcao(valor, opcao_incluir, clausula.match)) return false;
                        }
                    } else {
                        let algum_bate = false;
                        for (const opcao_incluir of clausula.incluir) {
                            if (correspondeOpcao(valor, opcao_incluir, clausula.match)) {
                                algum_bate = true;
                                break;
                            }
                        }
                        if (!algum_bate) return false;
                    }
                }
            }
            return true;
        });
    }, [dados, clausulas_ativas, id_filtro_ativo]);

    return {
        busca,
        buscaDiferida: busca_diferida,
        setBusca,
        filtrosAtivos: filtros_ativos,
        operadoresAtivos: operadores_ativos,
        toggleOperador,
        toggleFiltro,
        limparFiltros,
        limparTudo,
        idFiltroAtivo: id_filtro_ativo,
        limparIdFiltro,
        opcoesResolvidas: opcoes_resolvidas,
        dadosFiltrados: dados_filtrados,
        temFiltroAtivo: tem_filtro_ativo,
    };
}
