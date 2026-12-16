import { Dices, Moon, RotateCcw, Sparkles, Sun } from "lucide-react";
import PaperDiv from "@/components/ui/paper-div";
import { Button } from "@/components/ui/button";
import { useUI } from "@/context/ui-context";
import { CATEGORIAS_TOOLTIP_META, type CategoriaTooltip } from "@/lib/preferencias";
import { cn } from "@/lib/utils";

export default function PreferenciasSection() {
    const { tema, setTema, preferencias, atualizarPreferencias, resetarPreferencias } = useUI();
    const { tooltips } = preferencias;

    const toggleHabilitado = () => {
        atualizarPreferencias((prev) => ({
            ...prev,
            tooltips: { ...prev.tooltips, habilitado: !prev.tooltips.habilitado },
        }));
    };

    const setModoAbertura = (modo: "hover" | "clique") => {
        atualizarPreferencias((prev) => ({
            ...prev,
            tooltips: { ...prev.tooltips, modoAbertura: modo },
        }));
    };

    const toggleCategoria = (cat: CategoriaTooltip) => {
        atualizarPreferencias((prev) => ({
            ...prev,
            tooltips: {
                ...prev.tooltips,
                categorias: {
                    ...prev.tooltips.categorias,
                    [cat]: !prev.tooltips.categorias[cat],
                },
            },
        }));
    };

    return (
        <div className="space-y-6">
            {/* Aparência */}
            <PaperDiv>
                <h3 className="font-special uppercase tracking-wide text-gray-900 mb-1">Aparência</h3>
                <p className="text-xs text-gray-600 mb-4">
                    Escolha o estilo visual do dossiê. A preferência fica salva neste navegador.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={() => setTema("claro")}
                        className={cn(
                            "flex items-start gap-3 border p-3 text-left transition-all cursor-pointer",
                            tema === "claro"
                                ? "border-gray-900 bg-white/80 shadow-xs dark:border-emerald-500 dark:bg-emerald-950/30"
                                : "border-dashed border-gray-400 bg-white/40 hover:bg-white/60 dark:border-zinc-700 dark:bg-[#131715] dark:hover:border-zinc-500 dark:hover:bg-[#1b211e]"
                        )}
                    >
                        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center border border-amber-500/60 bg-amber-100/80 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/60 dark:text-amber-300">
                            <Sun className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="font-special text-sm font-bold uppercase text-gray-900 dark:text-zinc-100">
                                Claro
                            </p>
                            <p className="text-xs text-gray-600 dark:text-zinc-400 mt-0.5">
                                Estilo dossiê de investigação.
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setTema("estrangeiro")}
                        className={cn(
                            "flex items-start gap-3 border p-3 text-left transition-all cursor-pointer",
                            tema === "estrangeiro"
                                ? "border-emerald-500 bg-white/80 shadow-xs dark:border-emerald-500 dark:bg-emerald-950/30"
                                : "border-dashed border-gray-400 bg-white/40 hover:bg-white/60 dark:border-zinc-700 dark:bg-[#131715] dark:hover:border-zinc-500 dark:hover:bg-[#1b211e]"
                        )}
                    >
                        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center border border-zinc-700 bg-zinc-900 text-emerald-400 dark:border-emerald-500/50 dark:bg-emerald-950/80">
                            <Moon className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="font-special text-sm font-bold uppercase text-gray-900 dark:text-zinc-100">
                                Escuro
                            </p>
                            <p className="text-xs text-gray-600 dark:text-zinc-400 mt-0.5">
                                Estilo terminal do estrangeiro.
                            </p>
                        </div>
                    </button>
                </div>
            </PaperDiv>

            {/* Click-to-Roll */}
            <PaperDiv>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h3 className="font-special uppercase tracking-wide text-gray-900 flex items-center gap-2">
                            <Dices className="size-4" /> Click-to-Roll em Fichas e Descrições
                        </h3>
                        <p className="text-xs text-gray-600 mt-1 max-w-2xl">
                            Transforma fórmulas de teste e dano (como <strong>3d20+15</strong> ou{" "}
                            <strong>2d8+6</strong>) em botões clicáveis nas fichas de ameaças, armas, rituais e textos.
                        </p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        variant={preferencias.clickToRoll ? "default" : "outline"}
                        onClick={() =>
                            atualizarPreferencias((prev) => ({
                                ...prev,
                                clickToRoll: !prev.clickToRoll,
                            }))
                        }
                        className="uppercase shrink-0"
                    >
                        {preferencias.clickToRoll ? "Ativado" : "Desativado"}
                    </Button>
                </div>
            </PaperDiv>

            {/* Tooltips Automáticos */}
            <PaperDiv>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4 pb-3 border-b border-dashed border-gray-400">
                    <div>
                        <h3 className="font-special uppercase tracking-wide text-gray-900 flex items-center gap-2">
                            <Sparkles className="size-4" /> Tooltips Automáticos de Referência
                        </h3>
                        <p className="text-xs text-gray-600 mt-1 max-w-2xl">
                            Detecta automaticamente condições, rituais, poderes, equipamentos e outros registros citados dentro das descrições para consulta rápida sem sair do card.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <Button
                            type="button"
                            size="sm"
                            variant={tooltips.habilitado ? "default" : "outline"}
                            onClick={toggleHabilitado}
                            className="uppercase"
                        >
                            {tooltips.habilitado ? "Ativado" : "Desativado"}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={resetarPreferencias}
                            title="Restaurar preferências padrão"
                        >
                            <RotateCcw className="size-3.5" />
                            Padrão
                        </Button>
                    </div>
                </div>

                <div className={cn("space-y-5 transition-opacity", !tooltips.habilitado && "opacity-50 pointer-events-none")}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white/50 dark:bg-[#131715] border border-dashed border-gray-400 dark:border-zinc-700 px-3 py-2.5">
                        <div>
                            <p className="font-special text-sm uppercase text-gray-900 dark:text-zinc-100">Modo de abertura</p>
                            <p className="text-xs text-gray-600 dark:text-zinc-400">
                                No celular/touch, o tooltip sempre abre ao tocar no termo.
                            </p>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                            <Button
                                type="button"
                                size="xs"
                                variant={tooltips.modoAbertura === "hover" ? "default" : "outline"}
                                onClick={() => setModoAbertura("hover")}
                                className=""
                            >
                                Passar o mouse + Clique
                            </Button>
                            <Button
                                type="button"
                                size="xs"
                                variant={tooltips.modoAbertura === "clique" ? "default" : "outline"}
                                onClick={() => setModoAbertura("clique")}
                                className=""
                            >
                                Apenas Clique
                            </Button>
                        </div>
                    </div>

                    {/* Categorias ativas */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <p className="font-special text-xs uppercase tracking-wider text-gray-700">
                                Quais categorias detectar
                            </p>
                           
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                            {CATEGORIAS_TOOLTIP_META.map((cat) => {
                                const ativo = tooltips.categorias[cat.id];
                                return (
                                    <label
                                        key={cat.id}
                                        className={cn(
                                            "flex items-start gap-2.5 border p-2.5 cursor-pointer transition-colors select-none",
                                            ativo
                                                ? "border-gray-700 bg-white/75 dark:border-emerald-500/60 dark:bg-emerald-950/25"
                                                : "border-dashed border-gray-400 bg-white/30 opacity-75 hover:opacity-100 dark:border-zinc-700 dark:bg-[#131715] dark:hover:border-zinc-500"
                                        )}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={ativo}
                                            onChange={() => toggleCategoria(cat.id)}
                                            className="mt-0.5 size-4 accent-black dark:accent-emerald-500 cursor-pointer shrink-0"
                                        />
                                        <div className="min-w-0">
                                            <span className="font-special text-sm uppercase text-gray-900 dark:text-zinc-100 block">
                                                {cat.label}
                                            </span>
                                            <span className="text-xs text-gray-600 dark:text-zinc-400 leading-snug block mt-0.5">
                                                {cat.descricao}
                                            </span>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </PaperDiv>
        </div>
    );
}
