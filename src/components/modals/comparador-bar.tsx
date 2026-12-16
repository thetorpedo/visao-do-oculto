import { createPortal } from "react-dom";
import { Scale, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import FolderDiv from "@/components/ui/folder-div";
import { MAX_ITENS_COMPARADOR, useComparador } from "@/stores/use-comparador";

export default function ComparadorBar() {
    const itens = useComparador((s) => s.itens);
    const modal_aberto = useComparador((s) => s.modalAberto);
    const removerItem = useComparador((s) => s.removerItem);
    const abrirModal = useComparador((s) => s.abrirModal);

    if (typeof document === "undefined" || itens.length === 0 || modal_aberto) return null;

    return createPortal(
        <div className="fixed -bottom-14 left-4 z-70 max-w-[min(28rem,calc(100vw-2rem))] print:hidden animate-in slide-in-from-bottom fade-in duration-300 ease-out">
            <FolderDiv className="p-2! sm:p-4! lg:p-4!">
                <div className="flex items-center justify-between gap-6 mb-2">
                    <span className="font-special text-xs uppercase font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-1.5">
                        <Scale className="size-3.5 dark:text-emerald-400" />
                        Comparador ({itens.length}/{MAX_ITENS_COMPARADOR})
                    </span>

                    <div className="flex items-center gap-1">
                        <Button
                            size="xs"
                            disabled={itens.length < 2}
                            onClick={abrirModal}
                            className="uppercase"
                        >
                            Comparar
                        </Button>
                    </div>
                </div>

                <div className="flex flex-wrap gap-1 pb-10!">
                    {itens.map((it) => (
                        <span
                            key={it.chave}
                            className="inline-flex items-center gap-1 border border-dashed border-gray-500 bg-white/70 dark:bg-[#121514] px-2 py-0.5 text-xs font-special text-gray-900 dark:text-zinc-200 max-w-44"
                        >
                            <span className="truncate">{it.nome}</span>
                            <button
                                type="button"
                                onClick={() => removerItem(it.chave)}
                                className="opacity-60 hover:opacity-100 hover:text-red-700 cursor-pointer shrink-0 p-1"
                                title="Remover"
                            >
                                <X className="size-3" />
                            </button>
                        </span>
                    ))}
                </div>
            </FolderDiv>
        </div>,
        document.body
    );
}
