import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Dices, Minus, Plus, Search, Skull, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import FolderDiv from "@/components/ui/folder-div";
import PaperDiv from "@/components/ui/paper-div";
import { useData } from "@/context/data-context";
import type { Ameaca } from "@/lib/schemas";
import { normalizarTexto, compararNomesPtBr } from "@/utils/search-utils";

export interface ResultadoSelecaoAmeaca {
    ameaca: Ameaca;
    quantidade: number;
    rolarIniciativa: boolean;
    iniciativaIndividual: boolean;
}

interface AmeacaIniciativaPickerProps {
    onSelect: (res: ResultadoSelecaoAmeaca) => void;
    onClose: () => void;
}

export default function AmeacaIniciativaPicker({
    onSelect,
    onClose,
}: AmeacaIniciativaPickerProps) {
    const { ameacas } = useData();
    const [busca, setBusca] = useState("");
    const busca_diferida = useDeferredValue(busca);
    const [quantidade, setQuantidade] = useState(1);
    const [rolar_iniciativa, setRolarIniciativa] = useState(true);
    const [iniciativa_individual, setIniciativaIndividual] = useState(true);
    const input_ref = useRef<HTMLInputElement>(null);

    useEffect(() => {
        input_ref.current?.focus();
    }, []);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    const filtradas = useMemo(() => {
        const termo = normalizarTexto(busca_diferida.trim());
        const lista = termo
            ? ameacas.filter((a) => {
                  const alvo = normalizarTexto(
                      `${a.nome} vd ${a.vd} ${a.tipo} ${a.elementos.join(" ")}`
                  );
                  return alvo.includes(termo);
              })
            : ameacas;

        return [...lista].sort((a, b) => compararNomesPtBr(a.nome, b.nome));
    }, [ameacas, busca_diferida]);

    return createPortal(
        <div className="fixed inset-0 z-80 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4">
            <div className="absolute inset-0" onClick={onClose} />

            <FolderDiv className="relative flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                {/* Busca */}
                <div className="flex shrink-0 items-center border-2 border-dashed border-black/40 bg-black/5 px-3.5 py-2 text-black/90 dark:border-zinc-700 dark:bg-black/30 dark:text-zinc-100">
                    <Search className="mr-2.5 size-4 shrink-0 text-black/70 dark:text-emerald-400" />
                    <input
                        ref={input_ref}
                        type="text"
                        placeholder={`Buscar entre ${ameacas.length} ameaças por nome, VD ou elemento...`}
                        className="grow bg-transparent font-special text-sm text-black/90 outline-none placeholder:text-black/40 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                    />
                    <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={onClose}
                        title="Fechar (Esc)"
                    >
                        <X />
                    </Button>
                </div>

                {/* Controles de inserção */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-2 text-xs dark:border-zinc-800">
                    <div className="flex items-center gap-2">
                        <span className="font-special uppercase text-gray-700 dark:text-zinc-300">
                            Quantidade:
                        </span>
                        <div className="flex items-center border border-gray-500 bg-white/70 dark:bg-[#121514]">
                            <button
                                type="button"
                                onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
                                className="px-1.5 py-1 hover:bg-black/10 cursor-pointer"
                                aria-label="Diminuir quantidade"
                            >
                                <Minus className="size-3" />
                            </button>
                            <span className="w-7 text-center font-mono font-bold text-gray-900 dark:text-zinc-100">
                                {quantidade}
                            </span>
                            <button
                                type="button"
                                onClick={() => setQuantidade((q) => Math.min(10, q + 1))}
                                className="px-1.5 py-1 hover:bg-black/10 cursor-pointer"
                                aria-label="Aumentar quantidade"
                            >
                                <Plus className="size-3" />
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={rolar_iniciativa}
                                onChange={(e) => setRolarIniciativa(e.target.checked)}
                                className="accent-black dark:accent-emerald-500"
                            />
                            <Dices className="size-3.5 text-gray-600 dark:text-emerald-400" />
                            <span className="font-special uppercase text-gray-800 dark:text-zinc-200">
                                Rolar iniciativa
                            </span>
                        </label>

                        {rolar_iniciativa && quantidade > 1 && (
                            <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={iniciativa_individual}
                                    onChange={(e) => setIniciativaIndividual(e.target.checked)}
                                    className="accent-black dark:accent-emerald-500"
                                />
                                <span className="font-special uppercase text-gray-700 dark:text-zinc-300">
                                    Individual
                                </span>
                            </label>
                        )}
                    </div>
                </div>

                {/* Lista de Ameaças */}
                <div className="scrollbar-thin mt-2 flex max-h-96 min-h-[40vh] flex-col gap-1.5 overflow-y-auto p-1">
                    {ameacas.length === 0 ? (
                        <div className="p-8 text-center font-special text-sm text-black/60 dark:text-zinc-400">
                            Nenhuma ameaça carregada no banco de dados.
                        </div>
                    ) : filtradas.length === 0 ? (
                        <div className="p-8 text-center font-special text-sm text-black/60 dark:text-zinc-400">
                            Nenhuma ameaça encontrada para "{busca}".
                        </div>
                    ) : (
                        filtradas.slice(0, 80).map((ameaca) => (
                            <button
                                key={ameaca.id}
                                type="button"
                                onClick={() =>
                                    onSelect({
                                        ameaca,
                                        quantidade,
                                        rolarIniciativa: rolar_iniciativa,
                                        iniciativaIndividual: iniciativa_individual,
                                    })
                                }
                                className="text-left cursor-pointer"
                            >
                                <PaperDiv className="px-3 py-2! shadow-none! hover:bg-amber-200/30 dark:hover:border-emerald-400! transition-all">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-special text-sm font-bold text-gray-900 dark:text-zinc-100 truncate flex items-center gap-1.5">
                                            <Skull className="size-3.5 text-red-700 dark:text-red-400 shrink-0" />
                                            {ameaca.nome}
                                        </span>
                                        <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
                                            <span className="bg-black text-white px-1.5 py-0.5 font-special text-[10px]">
                                                VD {ameaca.vd}
                                            </span>
                                            <span className="border border-gray-400 px-1.5 py-0.5 text-gray-800 dark:text-zinc-200">
                                                PV {ameaca.pv}
                                            </span>
                                            {ameaca.defesa.valor !== null && (
                                                <span className="border border-gray-400 px-1.5 py-0.5 text-gray-700 dark:text-zinc-300">
                                                    DEF {ameaca.defesa.valor}
                                                </span>
                                            )}
                                            {ameaca.sentidos.iniciativa && (
                                                <span className="hidden sm:inline border border-dashed border-gray-400 px-1.5 py-0.5 text-gray-600 dark:text-zinc-400">
                                                    Inic {ameaca.sentidos.iniciativa}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </PaperDiv>
                            </button>
                        ))
                    )}
                </div>
            </FolderDiv>
        </div>,
        document.body
    );
}
