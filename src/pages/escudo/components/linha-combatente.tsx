import { memo, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    BookOpen,
    ChevronRight,
    Minus,
    Plus,
    Shield,
    Skull,
    User,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Ameaca, Regra } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { useReferencePopover } from "@/stores/use-reference-popover";
import { normalizarTexto } from "@/utils/search-utils";
import { selecionarAoFocar, tratarSubstituicaoZero } from "../escudo-utils";
import type { Combatente, CondicaoAtiva } from "./slot-iniciativa";

const SEM_SPINNER =
    "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";
const ESTILO_BOTAO_PRETO =
    "border-0 bg-black text-white hover:bg-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-black";
const LARGURA_INICIATIVA = "w-[4.75rem]";
const LARGURA_PV = "w-[9.25rem]";

function Passo({
    delta,
    onPasso,
    titulo,
}: {
    delta: 1 | -1;
    onPasso: (valor: number) => void;
    titulo: string;
}) {
    const sinal = delta > 0 ? "+" : "−";

    return (
        <Button
            className={cn(ESTILO_BOTAO_PRETO, "h-6 w-5 border-0!")}
            title={`${titulo} — clique: ${sinal}1 · direito/Shift: ${sinal}5`}
            aria-label={titulo}
            onClick={(e) => onPasso(e.shiftKey ? delta * 5 : delta)}
            onContextMenu={(e) => {
                e.preventDefault();
                onPasso(delta * 5);
            }}
        >
            {delta < 0 ? <Minus className="size-3" strokeWidth={3} /> : <Plus className="size-3" strokeWidth={3} />}
        </Button>
    );
}

function useCampoNumeroNaoNegativo(valorAtual: number, onCommit: (numero: number) => void) {
    const [estado, setEstado] = useState({ base: valorAtual, texto: String(valorAtual) });
    const texto = estado.base === valorAtual ? estado.texto : String(valorAtual);

    const alterar = (novoValor: string) => {
        const valor_ajustado = tratarSubstituicaoZero(novoValor, texto);
        if (valor_ajustado !== "") {
            const numero = Math.max(0, parseInt(valor_ajustado, 10) || 0);
            setEstado({ base: numero, texto: valor_ajustado });
            onCommit(numero);
        } else {
            setEstado({ base: valorAtual, texto: valor_ajustado });
        }
    };

    const salvar = () => {
        const numero = texto === "" ? 0 : Math.max(0, parseInt(texto, 10) || 0);
        setEstado({ base: numero, texto: String(numero) });
        onCommit(numero);
    };

    return { texto, alterar, salvar };
}

interface LinhaCombatenteProps {
    combatente: Combatente;
    ameaca?: Ameaca;
    condicoesDisponiveis: Regra[];
    condicoesPorId: Map<string, Regra>;
    isAtivo: boolean;
    mostrarPv: boolean;
    onSetTurno: (id: string) => void;
    onUpdate: (id: string, atualizacao: Partial<Combatente>) => void;
    onRemover: (id: string) => void;
}

const LinhaCombatente = memo(function LinhaCombatente({
    combatente,
    ameaca,
    condicoesDisponiveis,
    condicoesPorId,
    isAtivo,
    mostrarPv,
    onSetTurno,
    onUpdate,
    onRemover,
}: LinhaCombatenteProps) {
    const [delta, setDelta] = useState("");
    const [iniciativa_estado, setIniciativaEstado] = useState({
        base: combatente.iniciativa,
        texto: String(combatente.iniciativa),
    });
    const [adicionando_condicao, setAdicionandoCondicao] = useState(false);
    const [nova_cond_texto, setNovaCondTexto] = useState("");
    const [nova_cond_rodadas, setNovaCondRodadas] = useState("");
    const [indice_sugestao, setIndiceSugestao] = useState(-1);
    const cancelando_iniciativa_ref = useRef(false);

    const iniciativa_texto =
        iniciativa_estado.base === combatente.iniciativa
            ? iniciativa_estado.texto
            : String(combatente.iniciativa);

    const campo_pv = useCampoNumeroNaoNegativo(combatente.pv, (pv) => onUpdate(combatente.id, { pv }));
    const campo_pv_max = useCampoNumeroNaoNegativo(combatente.pvMax, (pvMax) =>
        onUpdate(combatente.id, { pvMax })
    );

    const is_morto = mostrarPv && combatente.pv <= 0;
    const limite_machucado =
        combatente.machucado ?? (combatente.pvMax > 0 ? Math.floor(combatente.pvMax / 2) : 0);
    const is_machucado =
        mostrarPv && !is_morto && combatente.pvMax > 0 && combatente.pv <= limite_machucado;
    const pct_pv =
        combatente.pvMax > 0 ? Math.max(0, Math.min(100, (combatente.pv / combatente.pvMax) * 100)) : 0;

    const cor_barra = pct_pv <= 25 ? "bg-red-500" : pct_pv <= 50 ? "bg-amber-500" : "bg-emerald-500";
    const condicoes_ativas = combatente.condicoes ?? [];

    const sugestoes_condicoes = useMemo(() => {
        if (!adicionando_condicao) return [];
        const termo = normalizarTexto(nova_cond_texto.trim());
        const lista = termo
            ? condicoesDisponiveis.filter((regra) => normalizarTexto(regra.nome).includes(termo))
            : condicoesDisponiveis;
        return lista.slice(0, 6);
    }, [adicionando_condicao, nova_cond_texto, condicoesDisponiveis]);

    const indice_sugestao_ativo =
        indice_sugestao >= 0 && indice_sugestao < sugestoes_condicoes.length ? indice_sugestao : -1;

    const mudarPv = (delta_pv: number) => {
        onUpdate(combatente.id, { pv: Math.max(0, combatente.pv + delta_pv) });
    };

    const mudarIniciativaPasso = (delta_iniciativa: number) => {
        onUpdate(combatente.id, { iniciativa: combatente.iniciativa + delta_iniciativa });
    };

    const alterarIniciativa = (novo_valor: string) => {
        setIniciativaEstado({
            base: combatente.iniciativa,
            texto: tratarSubstituicaoZero(novo_valor, iniciativa_texto),
        });
    };

    const salvarIniciativa = () => {
        if (cancelando_iniciativa_ref.current) {
            cancelando_iniciativa_ref.current = false;
            return;
        }
        const numero = parseInt(iniciativa_texto.trim(), 10);
        const valor_final = Number.isNaN(numero) ? combatente.iniciativa : numero;
        setIniciativaEstado({ base: valor_final, texto: String(valor_final) });
        if (valor_final !== combatente.iniciativa) {
            onUpdate(combatente.id, { iniciativa: valor_final });
        }
    };

    const aplicarDeltaPv = () => {
        const texto = delta.trim();
        if (!texto) return;
        const numero = parseInt(texto, 10);
        if (!Number.isNaN(numero)) mudarPv(numero);
        setDelta("");
    };

    const adicionarCondicao = (nome: string, regraId?: string) => {
        const nome_limpo = nome.trim();
        if (!nome_limpo) return;
        const rodadas_num = parseInt(nova_cond_rodadas.trim(), 10);
        const regra_match =
            regraId ??
            condicoesDisponiveis.find(
                (regra) => normalizarTexto(regra.nome) === normalizarTexto(nome_limpo)
            )?.id;

        const nova: CondicaoAtiva = {
            id: crypto.randomUUID(),
            nome: nome_limpo,
            regraId: regra_match,
            rodadas: !Number.isNaN(rodadas_num) && rodadas_num > 0 ? rodadas_num : null,
        };

        onUpdate(combatente.id, { condicoes: [...condicoes_ativas, nova] });
        setNovaCondTexto("");
        setNovaCondRodadas("");
        setIndiceSugestao(-1);
        setAdicionandoCondicao(false);
    };

    const removerCondicao = (cond_id: string) => {
        onUpdate(combatente.id, { condicoes: condicoes_ativas.filter((c) => c.id !== cond_id) });
    };

    const abrirPreviewAmeaca = (e: React.MouseEvent<HTMLButtonElement>) => {
        if (!ameaca) return;
        e.stopPropagation();
        useReferencePopover.getState().abrirClique(
            [
                {
                    id: ameaca.id,
                    nome: ameaca.nome,
                    categoria: "ameacas",
                    subcategoria: "ameacas",
                    item: ameaca as unknown as Record<string, unknown>,
                },
            ],
            e.currentTarget.getBoundingClientRect()
        );
    };

    const abrirPreviewCondicao = (cond: CondicaoAtiva, e: React.MouseEvent<HTMLButtonElement>) => {
        const regra =
            (cond.regraId ? condicoesPorId.get(cond.regraId) : undefined) ??
            condicoesDisponiveis.find((r) => normalizarTexto(r.nome) === normalizarTexto(cond.nome));
        if (!regra) return;
        e.stopPropagation();
        useReferencePopover.getState().abrirClique(
            [
                {
                    id: regra.id,
                    nome: regra.nome,
                    categoria: "regras",
                    subcategoria: "condicoes",
                    item: regra as unknown as Record<string, unknown>,
                },
            ],
            e.currentTarget.getBoundingClientRect()
        );
    };

    return (
        <div
            className={cn(
                "relative flex flex-col px-1.5 py-1 transition-colors",
                isAtivo ? "bg-amber-400/25 dark:bg-white/10" : "hover:bg-black/5 dark:hover:bg-white/5"
            )}
        >
            <div className="flex items-center gap-1.5">
                <Button
                    variant="ghost"
                    size="icon-xs"
                    className={cn(
                        "size-4 hover:bg-transparent",
                        isAtivo
                            ? "text-gray-950 dark:text-zinc-100"
                            : "text-black/20 hover:text-black/60 dark:text-zinc-700 dark:hover:text-zinc-400"
                    )}
                    title={isAtivo ? "Turno atual" : "Definir como turno atual"}
                    aria-label="Definir turno"
                    onClick={() => onSetTurno(combatente.id)}
                >
                    <ChevronRight className="size-4" strokeWidth={3} />
                </Button>

                <div className={cn("flex shrink-0 items-center", LARGURA_INICIATIVA)}>
                    <Passo delta={-1} onPasso={mudarIniciativaPasso} titulo="Iniciativa −" />
                    <input
                        type="number"
                        value={iniciativa_texto}
                        onChange={(e) => alterarIniciativa(e.target.value)}
                        onFocus={selecionarAoFocar}
                        onBlur={salvarIniciativa}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                salvarIniciativa();
                                e.currentTarget.blur();
                            } else if (e.key === "Escape") {
                                e.preventDefault();
                                cancelando_iniciativa_ref.current = true;
                                setIniciativaEstado({
                                    base: combatente.iniciativa,
                                    texto: String(combatente.iniciativa),
                                });
                                e.currentTarget.blur();
                            }
                        }}
                        aria-label="Iniciativa"
                        title="Iniciativa — pressione Enter ou clique fora para salvar"
                        className={cn(
                            "h-6 w-9 border border-black bg-white/80 text-center font-daisy text-base font-bold leading-none tracking-tighter text-gray-950 outline-none focus:border-black dark:border-zinc-600 dark:bg-[#121514] dark:text-zinc-100 dark:focus:border-zinc-300",
                            SEM_SPINNER
                        )}
                    />
                    <Passo delta={1} onPasso={mudarIniciativaPasso} titulo="Iniciativa +" />
                </div>

                <button
                    type="button"
                    onClick={() =>
                        onUpdate(combatente.id, {
                            tipo: combatente.tipo === "inimigo" ? "jogador" : "inimigo",
                        })
                    }
                    title={
                        combatente.tipo === "inimigo"
                            ? "Inimigo (clique para alternar para Jogador)"
                            : "Jogador (clique para alternar para Inimigo)"
                    }
                    className={cn(
                        "flex size-5 shrink-0 items-center justify-center border cursor-pointer transition-colors",
                        combatente.tipo === "inimigo"
                            ? "border-red-700/60 bg-red-600/15 text-red-800 dark:border-red-500/50 dark:text-red-400"
                            : "border-sky-700/50 bg-sky-600/10 text-sky-800 dark:border-emerald-500/40 dark:text-emerald-400"
                    )}
                >
                    {combatente.tipo === "inimigo" ? (
                        <Skull className="size-3" />
                    ) : (
                        <User className="size-3" />
                    )}
                </button>

                <div className="flex min-w-0 flex-1 items-center gap-1">
                    <input
                        value={combatente.nome}
                        onChange={(e) => onUpdate(combatente.id, { nome: e.target.value })}
                        onFocus={(e) => {
                            if (combatente.nome.startsWith("Participante ")) {
                                selecionarAoFocar(e);
                            }
                        }}
                        placeholder="Nome..."
                        className={cn(
                            "min-w-0 flex-1 truncate border-b border-transparent bg-transparent px-1 py-0.5 font-special text-sm font-bold text-gray-900 outline-none focus:border-gray-500 dark:text-zinc-100 dark:focus:border-zinc-600",
                            is_morto && "text-red-600 line-through opacity-50 dark:text-red-400"
                        )}
                    />

                    {typeof combatente.defesa === "number" && (
                        <span
                            title="Defesa"
                            className="hidden sm:inline-flex items-center gap-0.5 shrink-0 border border-gray-400 bg-white/60 px-1 py-px font-mono text-[10px] font-bold text-gray-700 dark:border-zinc-700 dark:bg-[#121514] dark:text-zinc-300"
                        >
                            <Shield className="size-2.5" />
                            {combatente.defesa}
                        </span>
                    )}

                    {is_machucado && (
                        <span
                            title={`Machucado (≤ ${limite_machucado} PV)`}
                            className="hidden sm:inline shrink-0 bg-amber-600/20 border border-amber-700/50 px-1 py-px font-special text-[9px] uppercase text-amber-900 dark:text-amber-300"
                        >
                            Mach.
                        </span>
                    )}

                    {ameaca && (
                        <button
                            type="button"
                            onClick={abrirPreviewAmeaca}
                            title="Ver ficha resumida da ameaça"
                            className="flex size-5 shrink-0 items-center justify-center text-gray-500 hover:text-gray-950 dark:text-zinc-400 dark:hover:text-emerald-300 cursor-pointer"
                        >
                            <BookOpen className="size-3.5" />
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setAdicionandoCondicao((atual) => !atual)}
                        title="Adicionar condição"
                        className={cn(
                            "flex size-5 shrink-0 items-center justify-center cursor-pointer transition-colors",
                            adicionando_condicao
                                ? "text-amber-800 dark:text-emerald-400"
                                : "text-gray-400 hover:text-gray-900 dark:text-zinc-500 dark:hover:text-zinc-200"
                        )}
                    >
                        <AlertCircle className="size-3.5" />
                    </button>
                </div>

                {mostrarPv && (
                    <div className={cn("flex shrink-0 items-center justify-center", LARGURA_PV)}>
                        <Passo delta={-1} onPasso={mudarPv} titulo="PV −" />
                        <div className="flex h-6 items-center border border-black bg-white/80 pr-0.5 dark:bg-[#121514]">
                            <input
                                type="number"
                                value={campo_pv.texto}
                                onChange={(e) => campo_pv.alterar(e.target.value)}
                                onFocus={selecionarAoFocar}
                                onBlur={campo_pv.salvar}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        campo_pv.salvar();
                                        e.currentTarget.blur();
                                    }
                                }}
                                aria-label="PV atual"
                                title="PV atual"
                                className={cn(
                                    "h-full w-8 bg-transparent text-center font-daisy text-base font-bold leading-none tracking-tighter outline-none",
                                    SEM_SPINNER
                                )}
                            />
                            <span className="text-xs leading-none text-black/60 dark:text-zinc-600">/</span>
                            <input
                                type="number"
                                value={campo_pv_max.texto}
                                onChange={(e) => campo_pv_max.alterar(e.target.value)}
                                onFocus={selecionarAoFocar}
                                onBlur={campo_pv_max.salvar}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        campo_pv_max.salvar();
                                        e.currentTarget.blur();
                                    }
                                }}
                                aria-label="PV máximo"
                                title="PV máximo"
                                className={cn(
                                    "h-full w-7 bg-transparent text-center font-daisy text-xs font-bold text-black/50 outline-none dark:text-zinc-400",
                                    SEM_SPINNER
                                )}
                            />
                        </div>
                        <Passo delta={1} onPasso={mudarPv} titulo="PV +" />

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                aplicarDeltaPv();
                            }}
                            className="ml-0.5 flex items-center"
                        >
                            <input
                                value={delta}
                                onChange={(e) => setDelta(tratarSubstituicaoZero(e.target.value, delta))}
                                onFocus={selecionarAoFocar}
                                onKeyDown={(e) => {
                                    if (e.key === "Escape") {
                                        setDelta("");
                                        e.currentTarget.blur();
                                    }
                                }}
                                placeholder="±"
                                title="Ajuste rápido: digite ex. -10 ou +5 e pressione Enter"
                                className="h-6 w-9 border border-dashed border-gray-500 bg-white/50 text-center font-mono text-[11px] text-gray-800 outline-none placeholder:text-gray-400 focus:border-solid focus:border-black dark:border-zinc-600 dark:bg-[#161a18] dark:text-zinc-200 dark:placeholder:text-zinc-600 dark:focus:border-zinc-300"
                            />
                        </form>
                    </div>
                )}

                <Button
                    variant="ghost"
                    size="icon-xs"
                    className="size-5 text-gray-400 hover:bg-transparent hover:text-gray-950 dark:text-zinc-500 dark:hover:bg-transparent dark:hover:text-zinc-100"
                    title="Remover participante"
                    aria-label="Remover participante"
                    onClick={() => onRemover(combatente.id)}
                >
                    <X className="size-3" />
                </Button>
            </div>

            {(condicoes_ativas.length > 0 || adicionando_condicao) && (
                <div className="mt-1 pl-6 pr-2 pb-0.5 space-y-1">
                    {condicoes_ativas.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1">
                            {condicoes_ativas.map((cond) => (
                                <span
                                    key={cond.id}
                                    className="inline-flex items-center gap-1 border border-amber-700/50 bg-amber-500/15 px-1.5 py-px text-[10px] font-special uppercase text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200"
                                >
                                    <button
                                        type="button"
                                        onClick={(e) => abrirPreviewCondicao(cond, e)}
                                        className="cursor-pointer hover:underline"
                                        title="Ver efeito da condição"
                                    >
                                        {cond.nome}
                                    </button>
                                    {typeof cond.rodadas === "number" && (
                                        <span
                                            title="Rodadas restantes (decrementa no turno deste participante)"
                                            className="font-mono text-[9px] font-bold opacity-80"
                                        >
                                            ({cond.rodadas}r)
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => removerCondicao(cond.id)}
                                        className="opacity-60 hover:opacity-100 hover:text-red-700 cursor-pointer"
                                        title="Remover condição"
                                    >
                                        <X className="size-2.5" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}

                    {adicionando_condicao && (
                        <div className="space-y-1 border border-dashed border-gray-400 bg-white/70 p-1.5 dark:border-zinc-700 dark:bg-[#121514]">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    adicionarCondicao(nova_cond_texto);
                                }}
                                className="flex items-center gap-1"
                            >
                                <input
                                    type="text"
                                    autoFocus
                                    value={nova_cond_texto}
                                    onChange={(e) => {
                                        setNovaCondTexto(e.target.value);
                                        setIndiceSugestao(-1);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "ArrowDown") {
                                            if (sugestoes_condicoes.length === 0) return;
                                            e.preventDefault();
                                            setIndiceSugestao((i) =>
                                                i < 0 || i >= sugestoes_condicoes.length - 1 ? 0 : i + 1
                                            );
                                        } else if (e.key === "ArrowUp") {
                                            if (sugestoes_condicoes.length === 0) return;
                                            e.preventDefault();
                                            setIndiceSugestao((i) =>
                                                i <= 0 ? sugestoes_condicoes.length - 1 : i - 1
                                            );
                                        } else if (e.key === "Enter" && indice_sugestao_ativo >= 0) {
                                            e.preventDefault();
                                            const escolhida = sugestoes_condicoes[indice_sugestao_ativo];
                                            if (escolhida) adicionarCondicao(escolhida.nome, escolhida.id);
                                        } else if (e.key === "Escape") {
                                            e.preventDefault();
                                            setIndiceSugestao(-1);
                                            setAdicionandoCondicao(false);
                                        }
                                    }}
                                    placeholder="Condição (ex.: Abalado, Sangrando...)"
                                    className="h-6 min-w-0 flex-1 border border-gray-400 bg-white px-1.5 text-xs outline-none dark:border-zinc-700 dark:bg-[#161a18]"
                                />
                                <input
                                    type="number"
                                    min={1}
                                    value={nova_cond_rodadas}
                                    onChange={(e) => setNovaCondRodadas(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Escape") {
                                            e.preventDefault();
                                            setIndiceSugestao(-1);
                                            setAdicionandoCondicao(false);
                                        }
                                    }}
                                    placeholder="Rod."
                                    title="Duração em rodadas (opcional)"
                                    className={cn(
                                        "h-6 w-12 border border-gray-400 bg-white text-center font-mono text-xs outline-none dark:border-zinc-700 dark:bg-[#161a18]",
                                        SEM_SPINNER
                                    )}
                                />
                                <Button type="submit" size="xs" className="h-6 px-2 uppercase">
                                    OK
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    onClick={() => {
                                        setIndiceSugestao(-1);
                                        setAdicionandoCondicao(false);
                                    }}
                                >
                                    <X className="size-3" />
                                </Button>
                            </form>

                            {sugestoes_condicoes.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                    {sugestoes_condicoes.map((regra, idx) => {
                                        const selecionada = idx === indice_sugestao_ativo;
                                        return (
                                            <button
                                                key={regra.id}
                                                type="button"
                                                onMouseEnter={() => setIndiceSugestao(idx)}
                                                onClick={() => adicionarCondicao(regra.nome, regra.id)}
                                                className={cn(
                                                    "border px-1.5 py-0.5 text-[10px] font-special uppercase cursor-pointer transition-colors",
                                                    selecionada
                                                        ? "border-gray-900 bg-gray-900 text-white dark:border-emerald-500 dark:bg-emerald-950/70 dark:text-emerald-200"
                                                        : "border-gray-300 bg-white/80 text-gray-800 hover:bg-amber-200/40 dark:border-zinc-700 dark:bg-[#191e1b] dark:text-zinc-200"
                                                )}
                                            >
                                                + {regra.nome}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {mostrarPv && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-black/10 dark:bg-white/10">
                    <div className={cn("h-full transition-all", cor_barra)} style={{ width: `${pct_pv}%` }} />
                </div>
            )}
        </div>
    );
});

export default LinhaCombatente;
