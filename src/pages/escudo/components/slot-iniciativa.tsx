import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Heart, Plus, RotateCcw, Skull, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useData } from "@/context/data-context";
import { filtrarRegrasCondicoes } from "@/lib/categorias";
import type { Ameaca, Regra } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { confirmarAcao } from "@/stores/use-toast";
import { rolarIniciativaExpressao } from "../escudo-utils";
import AmeacaIniciativaPicker, { type ResultadoSelecaoAmeaca } from "./ameaca-iniciativa-picker";
import LinhaCombatente from "./linha-combatente";

export type TipoCombatente = "jogador" | "inimigo";

export interface CondicaoAtiva {
    id: string;
    nome: string;
    regraId?: string;
    rodadas?: number | null;
}

export interface Combatente {
    id: string;
    tipo: TipoCombatente;
    nome: string;
    iniciativa: number;
    pv: number;
    pvMax: number;
    ameacaId?: string;
    machucado?: number;
    defesa?: number;
    condicoes?: CondicaoAtiva[];
}

export interface DadosIniciativa {
    rodada: number;
    turnoId: string | null;
    combatentes: Combatente[];
    mostrarPv?: boolean;
}

const VAZIO: DadosIniciativa = { rodada: 1, turnoId: null, combatentes: [], mostrarPv: true };
const ESTILO_BOTAO_PRETO =
    "border-0 bg-black text-white hover:bg-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-black";
const ESTILO_ROTULO_BOTAO = "h-7 px-2 font-special text-[11px] uppercase tracking-wider";
const ESTILO_ROTULO_COLUNA = "font-daisy text-xs uppercase tracking-tight text-black/60 dark:text-zinc-400";
const LARGURA_INICIATIVA = "w-[4.75rem]";
const LARGURA_PV = "w-[9.25rem]";

const SlotIniciativa = memo(function SlotIniciativa({
    dados,
    onChange,
}: {
    dados?: DadosIniciativa;
    onChange: (d: DadosIniciativa) => void;
}) {
    const { ameacas, regras } = useData();
    const [picker_ameaca_aberto, setPickerAmeacaAberto] = useState(false);

    const estado_atual = dados ?? VAZIO;
    const mostrar_pv = estado_atual.mostrarPv ?? true;

    const estado_ref = useRef(estado_atual);
    const on_change_ref = useRef(onChange);

    useEffect(() => {
        estado_ref.current = estado_atual;
        on_change_ref.current = onChange;
    }, [estado_atual, onChange]);

    const ameacas_por_id = useMemo(() => {
        const mapa = new Map<string, Ameaca>();
        for (const ameaca of ameacas) mapa.set(ameaca.id, ameaca);
        return mapa;
    }, [ameacas]);

    const condicoes_regras = useMemo(() => filtrarRegrasCondicoes(regras), [regras]);

    const condicoes_por_id = useMemo(() => {
        const mapa = new Map<string, Regra>();
        for (const regra of condicoes_regras) mapa.set(regra.id, regra);
        return mapa;
    }, [condicoes_regras]);

    // Desempate estável por ID evita que a linha mude de posição ao digitar o nome do combatente
    const combatentes_ordenados = useMemo(
        () =>
            [...estado_atual.combatentes].sort((a, b) =>
                b.iniciativa !== a.iniciativa ? b.iniciativa - a.iniciativa : a.id.localeCompare(b.id)
            ),
        [estado_atual.combatentes]
    );

    const combatentes_ordenados_ref = useRef(combatentes_ordenados);
    useEffect(() => {
        combatentes_ordenados_ref.current = combatentes_ordenados;
    }, [combatentes_ordenados]);

    const turno_atual =
        combatentes_ordenados.find((c) => c.id === estado_atual.turnoId) ?? combatentes_ordenados[0] ?? null;

    const adicionarCombatente = () => {
        const novo_combatente: Combatente = {
            id: crypto.randomUUID(),
            tipo: "jogador",
            nome: `Participante ${estado_atual.combatentes.length + 1}`,
            iniciativa: 10,
            pv: 20,
            pvMax: 20,
        };
        onChange({
            ...estado_atual,
            combatentes: [...estado_atual.combatentes, novo_combatente],
            turnoId: estado_atual.turnoId ?? novo_combatente.id,
        });
    };

    const adicionarAmeacas = ({
        ameaca,
        quantidade,
        rolarIniciativa,
        iniciativaIndividual,
    }: ResultadoSelecaoAmeaca) => {
        const existentes_mesmo_nome = estado_atual.combatentes.filter(
            (c) => c.ameacaId === ameaca.id
        ).length;
        const iniciativa_grupo = rolarIniciativa
            ? rolarIniciativaExpressao(ameaca.sentidos.iniciativa)
            : 10;
        const machucado_valor = ameaca.machucado ?? Math.floor(ameaca.pv / 2);

        const novos: Combatente[] = Array.from({ length: quantidade }, (_, idx) => {
            const numero = existentes_mesmo_nome + idx + 1;
            const precisa_numerar = quantidade > 1 || existentes_mesmo_nome > 0;
            const inic = rolarIniciativa
                ? iniciativaIndividual
                    ? rolarIniciativaExpressao(ameaca.sentidos.iniciativa)
                    : iniciativa_grupo
                : 10;

            return {
                id: crypto.randomUUID(),
                tipo: "inimigo",
                nome: precisa_numerar ? `${ameaca.nome} #${numero}` : ameaca.nome,
                iniciativa: inic,
                pv: ameaca.pv,
                pvMax: ameaca.pv,
                ameacaId: ameaca.id,
                machucado: machucado_valor,
                defesa: ameaca.defesa.valor ?? undefined,
                condicoes: [],
            };
        });

        onChange({
            ...estado_atual,
            combatentes: [...estado_atual.combatentes, ...novos],
            turnoId: estado_atual.turnoId ?? novos[0]?.id ?? null,
        });
        setPickerAmeacaAberto(false);
    };

    const definirTurno = useCallback((combatente_id: string) => {
        on_change_ref.current({ ...estado_ref.current, turnoId: combatente_id });
    }, []);

    const atualizarCombatente = useCallback(
        (combatente_id: string, atualizacao: Partial<Combatente>) => {
            const atual = estado_ref.current;
            on_change_ref.current({
                ...atual,
                combatentes: atual.combatentes.map((c) =>
                    c.id === combatente_id ? { ...c, ...atualizacao } : c
                ),
            });
        },
        []
    );

    const removerCombatente = useCallback((combatente_id: string) => {
        const atual = estado_ref.current;
        const ordenados = combatentes_ordenados_ref.current;
        const restantes = atual.combatentes.filter((c) => c.id !== combatente_id);

        let proximo_turno_id = atual.turnoId;
        if (atual.turnoId === combatente_id) {
            const idx_atual = ordenados.findIndex((c) => c.id === combatente_id);
            const ordenados_restantes = ordenados.filter((c) => c.id !== combatente_id);
            proximo_turno_id =
                ordenados_restantes[idx_atual % Math.max(1, ordenados_restantes.length)]?.id ?? null;
        }

        on_change_ref.current({
            ...atual,
            combatentes: restantes,
            turnoId: proximo_turno_id,
        });
    }, []);

    const avancarProximoTurno = () => {
        if (!turno_atual) return;
        const indice_proximo =
            (combatentes_ordenados.findIndex((c) => c.id === turno_atual.id) + 1) %
            combatentes_ordenados.length;
        const proximo_id = combatentes_ordenados[indice_proximo].id;

        // Decrementa a duração (em rodadas) das condições do combatente cujo turno começou
        const combatentes_atualizados = estado_atual.combatentes.map((c) => {
            if (c.id !== proximo_id || !c.condicoes || c.condicoes.length === 0) return c;
            const novas_condicoes = c.condicoes
                .map((cond) =>
                    typeof cond.rodadas === "number"
                        ? { ...cond, rodadas: cond.rodadas - 1 }
                        : cond
                )
                .filter((cond) => typeof cond.rodadas !== "number" || cond.rodadas > 0);
            return { ...c, condicoes: novas_condicoes };
        });

        onChange({
            ...estado_atual,
            combatentes: combatentes_atualizados,
            turnoId: proximo_id,
            rodada: indice_proximo === 0 ? estado_atual.rodada + 1 : estado_atual.rodada,
        });
    };

    const reiniciarRodada = () => {
        onChange({ ...estado_atual, rodada: 1, turnoId: combatentes_ordenados[0]?.id ?? null });
    };

    const alternarExibicaoPv = () => {
        onChange({ ...estado_atual, mostrarPv: !mostrar_pv });
    };

    const limparParticipantes = async () => {
        const confirmado = await confirmarAcao({
            titulo: "Limpar iniciativa",
            mensagem: "Deseja remover todos os participantes e reiniciar o combate?",
            textoConfirmar: "Limpar",
            variante: "destructive",
        });
        if (!confirmado) return;
        onChange({ ...VAZIO, mostrarPv: mostrar_pv });
    };

    return (
        <div className="flex h-full min-h-0 flex-col text-gray-900 dark:text-zinc-100">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-black/20 bg-black/5 px-2 py-1.5 dark:border-zinc-800 dark:bg-[#151917]">
                <div className="flex h-full items-center gap-1">
                    <div className="flex h-full items-end gap-1 border border-dashed border-black/40 bg-white/50 px-1.5 py-px dark:border-zinc-600 dark:bg-[#121514]">
                        <span className="-mt-0.5 font-daisy text-xs uppercase tracking-tight text-black/80 dark:text-zinc-400">
                            Rodada
                        </span>
                        <span className="font-special text-lg font-bold leading-none text-gray-950 pb-0.5 dark:text-zinc-100">
                            {estado_atual.rodada}
                        </span>
                    </div>

                    <Button
                        className={cn(ESTILO_BOTAO_PRETO, "size-7")}
                        title="Reiniciar rodada para 1"
                        aria-label="Reiniciar rodada"
                        onClick={reiniciarRodada}
                    >
                        <RotateCcw className="size-3" />
                    </Button>

                    {combatentes_ordenados.length > 0 && (
                        <Button
                            className={cn(ESTILO_BOTAO_PRETO, ESTILO_ROTULO_BOTAO, "gap-0.5")}
                            onClick={avancarProximoTurno}
                        >
                            Próx <ChevronRight className="size-3.5" />
                        </Button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                    <Button
                        variant={mostrar_pv ? "default" : "outline"}
                        className={cn(
                            ESTILO_ROTULO_BOTAO,
                            "gap-1",
                            mostrar_pv
                                ? ESTILO_BOTAO_PRETO
                                : "border-solid border-black/40 text-gray-500 hover:bg-black/10 dark:border-zinc-700 dark:text-zinc-500 dark:hover:bg-white/10"
                        )}
                        title={mostrar_pv ? "Desligar contador de vida" : "Ligar contador de vida"}
                        aria-pressed={mostrar_pv}
                        onClick={alternarExibicaoPv}
                    >
                        <Heart className="size-3" fill={mostrar_pv ? "currentColor" : "none"} />
                        PV
                    </Button>

                    <Button
                        className={cn(ESTILO_BOTAO_PRETO, ESTILO_ROTULO_BOTAO, "gap-1 border-0")}
                        title="Importar ameaça da base"
                        onClick={() => setPickerAmeacaAberto(true)}
                    >
                        <Skull className="size-3" />
                        Ameaça
                    </Button>

                    <Button
                        className={cn(ESTILO_BOTAO_PRETO, ESTILO_ROTULO_BOTAO, "gap-1 border-0")}
                        title="Adicionar participante"
                        onClick={adicionarCombatente}
                    >
                        <Plus className="size-3" strokeWidth={3} />
                        Participante
                    </Button>

                    {estado_atual.combatentes.length > 0 && (
                        <Button
                            className="size-7"
                            variant="outline"
                            title="Limpar todos os participantes"
                            aria-label="Limpar todos"
                            onClick={() => void limparParticipantes()}
                        >
                            <Trash2 className="size-3" />
                        </Button>
                    )}
                </div>
            </div>

            <div className="min-h-0 flex-1 divide-y divide-black/10 overflow-y-auto dark:divide-zinc-800/80">
                {combatentes_ordenados.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                        <p className="mb-1.5 font-special text-xs uppercase tracking-wider text-gray-500 dark:text-zinc-500">
                            Nenhum participante
                        </p>
                        <p className="max-w-xs text-[11px] text-gray-600 dark:text-zinc-400">
                            Clique em <strong>+ Participante</strong> ou <strong>Ameaça</strong> para iniciar o combate.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="flex items-end gap-1.5 px-1.5 py-0.5">
                            <span className="w-4 shrink-0" />
                            <span className={cn(ESTILO_ROTULO_COLUNA, LARGURA_INICIATIVA, "shrink-0 text-center")}>
                                Iniciativa
                            </span>
                            <span className={cn(ESTILO_ROTULO_COLUNA, "min-w-0 flex-1 px-1")}>Nome</span>
                            {mostrar_pv && (
                                <span className={cn(ESTILO_ROTULO_COLUNA, LARGURA_PV, "shrink-0 text-center")}>
                                    Vida
                                </span>
                            )}
                            <span className="w-5 shrink-0" />
                        </div>

                        {combatentes_ordenados.map((combatente_item) => (
                            <LinhaCombatente
                                key={combatente_item.id}
                                combatente={combatente_item}
                                ameaca={
                                    combatente_item.ameacaId
                                        ? ameacas_por_id.get(combatente_item.ameacaId)
                                        : undefined
                                }
                                condicoesDisponiveis={condicoes_regras}
                                condicoesPorId={condicoes_por_id}
                                isAtivo={turno_atual?.id === combatente_item.id}
                                mostrarPv={mostrar_pv}
                                onSetTurno={definirTurno}
                                onUpdate={atualizarCombatente}
                                onRemover={removerCombatente}
                            />
                        ))}
                    </>
                )}
            </div>

            {picker_ameaca_aberto && (
                <AmeacaIniciativaPicker
                    onSelect={adicionarAmeacas}
                    onClose={() => setPickerAmeacaAberto(false)}
                />
            )}
        </div>
    );
});

export default SlotIniciativa;
