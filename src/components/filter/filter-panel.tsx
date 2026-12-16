import { ArrowUpDown, LayoutGrid, List, Search, X, ChevronDown, ChevronUp, Plus, SlidersHorizontal } from "lucide-react";
import { memo, useMemo, useState } from "react";
import type { ConfigFiltro, EstadoFiltro, OperadorFiltro } from "@/hooks/use-filtros";
import type { OpcaoOrdenacao } from "@/utils/sort-utils";
import type { ModoVisualizacaoLista } from "@/hooks/use-view-mode";

const ESTILOS_BOTAO_FILTRO: Record<EstadoFiltro, string> = {
    neutro: "border-gray-400/50 bg-white/60 text-gray-700 hover:bg-gray-100 hover:border-gray-600 dark:border-zinc-700/80 dark:bg-[#141716] dark:text-zinc-300 dark:hover:bg-[#1c211f] dark:hover:border-zinc-500 dark:hover:text-zinc-100",
    incluir: "border-gray-900 bg-gray-900 text-white hover:bg-gray-700 dark:border-emerald-500/70 dark:bg-emerald-950/80 dark:text-emerald-300 dark:hover:bg-emerald-900/80",
    excluir: "border-red-700 bg-red-700 text-white hover:bg-red-800 line-through dark:border-red-500/70 dark:bg-red-950/80 dark:text-red-300",
};

const FilterButton = memo(function FilterButton({
    label,
    estado = "neutro",
    onClick,
}: {
    label: string;
    estado?: EstadoFiltro;
    onClick: () => void;
}) {
    const titulo =
        estado === "neutro"
            ? `Clique para incluir "${label}"`
            : estado === "incluir"
                ? `Clique para excluir "${label}"`
                : `Clique para remover filtro "${label}"`;

    return (
        <button
            type="button"
            onClick={onClick}
            title={titulo}
            className={`px-2.5 py-0 text-sm uppercase tracking-tight font-daisy border cursor-pointer select-none truncate ${ESTILOS_BOTAO_FILTRO[estado]}`}
        >
            {label}
        </button>
    );
});

interface FiltrosPainelProps {
    busca: string;
    setBusca: (v: string) => void;
    placeholder?: string;

    opcoesResolvidas: (ConfigFiltro & { opcoes: string[] })[];
    filtrosAtivos: Record<string, Record<string, EstadoFiltro>>;
    operadoresAtivos?: Record<string, OperadorFiltro>;
    toggleOperador?: (filtroId: string) => void;
    toggleFiltro: (filtroId: string, opcao: string) => void;
    temFiltroAtivo: boolean;
    limparFiltros: () => void;

    idFiltroAtivo?: string | null;
    limparIdFiltro?: () => void;

    opcoesOrdenacao?: OpcaoOrdenacao[];
    ordenacao?: string;
    onOrdenacaoChange?: (valor: string) => void;

    modoVisualizacao?: ModoVisualizacaoLista;
    onModoVisualizacaoChange?: (modo: ModoVisualizacaoLista) => void;

    totalItens: number;
    onCriarNovo?: () => void;
}

const MAX_OPCOES_VISIVEIS = 16;

function BuscaInput({
    busca,
    setBusca,
    placeholder,
}: {
    busca: string;
    setBusca: (v: string) => void;
    placeholder?: string;
}) {
    return (
        <div className="flex w-full items-center border border-gray-600 bg-white/40 px-3 py-2">
            <Search className="size-5 mr-2 shrink-0 text-gray-600" />
            <input
                type="text"
                placeholder={placeholder}
                className="w-full bg-transparent font-special outline-none font-medium text-sm"
                value={busca}
                onChange={e => setBusca(e.target.value)}
            />
            {busca && (
                <button
                    type="button"
                    onClick={() => setBusca("")}
                    className="ml-2 text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label="Limpar busca"
                >
                    <X className="size-4" />
                </button>
            )}
        </div>
    );
}

function BotaoCriarNovo({ onClick }: { onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 bg-gray-900 text-white font-special uppercase text-xs sm:text-sm tracking-wide transition-all cursor-pointer shrink-0"
            title="Criar Novo"
        >
            <Plus className="size-4 shrink-0" />
            <span className="hidden sm:inline">Criar Novo</span>
            <span className="sm:hidden">Novo</span>
        </button>
    );
}

function OperadorToggle({
    operador,
    onToggle,
}: {
    operador: OperadorFiltro;
    onToggle: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onToggle}
            title={`Mudando critério de combinação. Atual: ${operador === "and" ? "Exigir TODOS" : "Aceitar QUALQUER"}`}
            className="px-1 text-[10px] font-bold uppercase bg-gray-200 border border-gray-400 text-gray-700 hover:bg-gray-300 cursor-pointer select-none transition-colors rounded-xs"
        >
            {operador === "and" ? "E" : "OU"}
        </button>
    );
}

function ToggleExpansao({
    expandido,
    onToggle,
}: {
    expandido: boolean;
    onToggle: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onToggle}
            className="flex items-center gap-0.5 text-[10px] font-bold text-gray-500 hover:text-gray-800 uppercase tracking-wider text-left transition-colors cursor-pointer mt-0.5"
        >
            {expandido ? (
                <>
                    <ChevronUp className="size-3 shrink-0" /> Ver menos
                </>
            ) : (
                <>
                    <ChevronDown className="size-3 shrink-0" /> Ver mais
                </>
            )}
        </button>
    );
}

function LinhaFiltroExpansivel({
    config,
    estadosOpcoes,
    operador,
    possuiSelecoes,
    toggleOperador,
    toggleFiltro,
}: {
    config: Omit<ConfigFiltro, "opcoes"> & { opcoes: string[] };
    estadosOpcoes: Record<string, EstadoFiltro>;
    operador: OperadorFiltro;
    possuiSelecoes: boolean;
    toggleOperador?: (filtroId: string) => void;
    toggleFiltro: (filtroId: string, opcao: string) => void;
}) {
    const [expandido, setExpandido] = useState(false);

    const precisa_de_expansao = config.opcoes.length > MAX_OPCOES_VISIVEIS;
    const opcoes_visiveis = expandido
        ? config.opcoes
        : config.opcoes.slice(0, MAX_OPCOES_VISIVEIS);

    return (
        <div className="flex flex-col sm:flex-row gap-1 sm:gap-1.5 items-stretch sm:items-start border-b border-dashed border-black/20 py-1.5 sm:py-0 sm:pb-1 last:border-none">
            <div className="flex flex-row sm:flex-col items-center sm:items-stretch justify-between gap-1 sm:w-24 shrink-0 sm:mr-1 sm:pt-0.5">
                <div className="flex items-center gap-1.5 justify-between sm:w-full">
                    <span className="text-xs sm:text-sm bg-black/5 sm:w-full px-2 py-0.5 sm:py-0 font-special text-black/80 lead uppercase tracking-wide truncate">
                        {config.label}:
                    </span>
                    {possuiSelecoes && toggleOperador && (
                        <OperadorToggle operador={operador} onToggle={() => toggleOperador(config.id)} />
                    )}
                </div>

                {precisa_de_expansao && (
                    <ToggleExpansao expandido={expandido} onToggle={() => setExpandido(v => !v)} />
                )}
            </div>

            <div className="flex flex-wrap gap-1 grow">
                {opcoes_visiveis.map(opcao => (
                    <FilterButton
                        key={opcao}
                        label={opcao}
                        estado={estadosOpcoes[opcao] ?? "neutro"}
                        onClick={() => toggleFiltro(config.id, opcao)}
                    />
                ))}
            </div>
        </div>
    );
}

function BotaoLimparFiltros({ onClick }: { onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="text-red-700 dark:text-red-400 text-xs font-bold cursor-pointer flex items-center gap-1 underline w-fit mt-1 hover:text-red-900 dark:hover:text-red-300 transition-colors"
        >
            <X className="size-3" /> Limpar todos os filtros
        </button>
    );
}


export default function FilterPanel({
    busca,
    setBusca,
    placeholder,
    opcoesResolvidas,
    filtrosAtivos,
    operadoresAtivos = {},
    toggleOperador,
    toggleFiltro,
    temFiltroAtivo,
    limparFiltros,
    idFiltroAtivo,
    limparIdFiltro,
    opcoesOrdenacao,
    ordenacao = "padrao",
    onOrdenacaoChange,
    modoVisualizacao,
    onModoVisualizacaoChange,
    totalItens,
    onCriarNovo,
}: FiltrosPainelProps) {
    const filtros_visiveis = useMemo(
        () =>
            opcoesResolvidas
                .filter(config => config.opcoes.length > 0)
                .map(config => {
                    const estados_opcoes = filtrosAtivos[config.id] ?? {};
                    return {
                        config,
                        estados_opcoes,
                        operador: operadoresAtivos[config.id] ?? "or",
                        possui_selecoes: Object.values(estados_opcoes).some(e => e === "incluir"),
                    };
                }),
        [opcoesResolvidas, filtrosAtivos, operadoresAtivos]
    );

    const [mostrar_filtros_mobile, setMostrarFiltrosMobile] = useState(false);

    const total_filtros_ativos = useMemo(() => {
        return Object.values(filtrosAtivos).reduce(
            (acc, opcoes) => acc + Object.values(opcoes).filter(e => e !== "neutro").length,
            0
        );
    }, [filtrosAtivos]);

    return (
        <div className="relative">
            <div className="relative p-3.5 sm:p-6 z-10 shadow-2xl bg-[linear-gradient(rgba(249,249,249,0.5),rgba(249,249,249,0.5)),url(/assets/paper.png)] dark:bg-[#1e2220] dark:bg-none dark:border dark:border-zinc-700/80 bg-repeat bg-size-[30%]">
                <div className="flex flex-col gap-3 sm:gap-4">
                    <div className="flex flex-wrap sm:flex-nowrap flex-row gap-1.5 sm:gap-2">
                        <div className="flex-1 min-w-44">
                            <BuscaInput
                                busca={busca}
                                setBusca={setBusca}
                                placeholder={placeholder ?? `Buscando entre ${totalItens} registros...`}
                            />
                        </div>
                        {opcoesOrdenacao && opcoesOrdenacao.length > 1 && onOrdenacaoChange && (
                            <label
                                title="Ordenar resultados"
                                className="relative flex items-center gap-1.5 border border-gray-600 bg-white/50 dark:bg-[#131615] px-2.5 py-1.5 shrink-0 cursor-pointer"
                            >
                                <ArrowUpDown className="size-3.5 text-gray-600 dark:text-emerald-400 shrink-0" />
                                <select
                                    value={ordenacao}
                                    onChange={(e) => onOrdenacaoChange(e.target.value)}
                                    aria-label="Ordenar resultados"
                                    className="appearance-none border-0 bg-transparent pr-4 font-special text-xs uppercase text-gray-900 dark:text-zinc-100 outline-none focus:ring-0 cursor-pointer"
                                >
                                    {opcoesOrdenacao.map((op) => (
                                        <option
                                            key={op.id}
                                            value={op.id}
                                            className="bg-white text-gray-900 dark:bg-[#141716] dark:text-zinc-100"
                                        >
                                            {op.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-gray-600 dark:text-zinc-400" />
                            </label>
                        )}
                        {modoVisualizacao && onModoVisualizacaoChange && (
                            <div
                                className="inline-flex border border-gray-600 bg-white/50 dark:bg-[#131615] shrink-0"
                                role="group"
                                aria-label="Modo de visualização"
                            >
                                <button
                                    type="button"
                                    onClick={() => onModoVisualizacaoChange("grade")}
                                    title="Visualização em Grade de Cards"
                                    aria-label="Grade"
                                    className={`flex items-center justify-center px-2 py-1.5 cursor-pointer transition-colors ${
                                        modoVisualizacao === "grade"
                                            ? "bg-gray-900 text-white"
                                            : "text-gray-600 hover:text-gray-900"
                                    }`}
                                >
                                    <LayoutGrid className="size-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onModoVisualizacaoChange("lista")}
                                    title="Visualização em Lista Compacta"
                                    aria-label="Lista compacta"
                                    className={`flex items-center justify-center px-2 py-1.5 cursor-pointer transition-colors ${
                                        modoVisualizacao === "lista"
                                            ? "bg-gray-900 text-white"
                                            : "text-gray-600 hover:text-gray-900"
                                    }`}
                                >
                                    <List className="size-4" />
                                </button>
                            </div>
                        )}
                        {filtros_visiveis.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setMostrarFiltrosMobile(v => !v)}
                                className={`sm:hidden flex items-center justify-center gap-1 px-2.5 py-2 border font-special uppercase text-xs tracking-wide transition-all cursor-pointer shrink-0 ${
                                    mostrar_filtros_mobile || total_filtros_ativos > 0
                                        ? "border-gray-900 bg-gray-900 text-white"
                                        : "border-gray-600 bg-white/60 text-gray-800"
                                }`}
                                aria-label="Mostrar filtros"
                            >
                                <SlidersHorizontal className="size-3.5 shrink-0" />
                                {total_filtros_ativos > 0 && (
                                    <span className="font-sans text-[11px] font-bold">
                                        {total_filtros_ativos}
                                    </span>
                                )}
                            </button>
                        )}
                        {onCriarNovo && <BotaoCriarNovo onClick={onCriarNovo} />}
                    </div>

                    <div className={`${mostrar_filtros_mobile ? "flex" : "hidden"} sm:flex flex-col gap-1`}>
                        {filtros_visiveis.map(({ config, estados_opcoes, operador, possui_selecoes }) => (
                            <LinhaFiltroExpansivel
                                key={config.id}
                                config={config}
                                estadosOpcoes={estados_opcoes}
                                operador={operador}
                                possuiSelecoes={possui_selecoes}
                                toggleOperador={toggleOperador}
                                toggleFiltro={toggleFiltro}
                            />
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {idFiltroAtivo && limparIdFiltro && (
                            <button
                                type="button"
                                onClick={limparIdFiltro}
                                className="inline-flex items-center gap-1.5 border border-dashed border-gray-700 bg-amber-200/40 dark:bg-emerald-500/15 dark:border-emerald-500/50 px-2.5 py-1 font-special text-xs uppercase text-gray-900 dark:text-emerald-300 hover:bg-amber-200/70 cursor-pointer"
                            >
                                <span>Exibindo registro direto</span>
                                <X className="size-3" />
                                <span className="underline">Mostrar todos</span>
                            </button>
                        )}
                        {temFiltroAtivo && <BotaoLimparFiltros onClick={limparFiltros} />}
                    </div>
                </div>
            </div>

            <div className="absolute top-1/2 left-1/2 z-0! h-full w-full -translate-x-1/2 -translate-y-1/2 rotate-[-0.5deg] p-1 bg-[linear-gradient(rgba(139,139,139,0.4),rgba(139,139,139,0.2)),url(/assets/paper.png)] shadow-[0_0_15px_rgba(0,0,0,0.15)] bg-repeat bg-size-[30%] pointer-events-none dark:hidden" />
        </div>
    );
}