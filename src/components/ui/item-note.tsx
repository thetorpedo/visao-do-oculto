import { Check, NotebookText, Trash2 } from "lucide-react";
import { memo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Categoria } from "@/context/data-context";
import { chaveNota, useNotas } from "@/stores/use-notas";
import { toast } from "@/stores/use-toast";
import { cn } from "@/lib/utils";

const POST_IT_CLIP_STYLE = {
    clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%)",
};

const POST_IT_BASE_CLS =
    "relative border border-amber-700/20 bg-[url(/assets/paper.png)] bg-blend-overlay bg-size-[200%] bg-yellow-400/45 dark:border-amber-500/40 dark:bg-amber-950/30 dark:bg-none";

function DobrinhaPostIt() {
    return (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 size-3.5 border-t border-l border-amber-800/30 bg-amber-500/45 dark:border-amber-400/45 dark:bg-amber-500/30"
            style={{ clipPath: "polygon(0 0, 100% 0, 0 100%)" }}
        />
    );
}

interface NoteButtonProps {
    categoria: Categoria;
    itemId: string;
    onClick: () => void;
}

export const NoteButton = memo(function NoteButton({
    categoria,
    itemId,
    onClick,
}: NoteButtonProps) {
    const tem_nota = useNotas((s) => Boolean(s.notas[chaveNota(categoria, itemId)]));

    return (
        <button
            type="button"
            onClick={(e) => {
                e.stopPropagation();
                onClick();
            }}
            className={cn(
                "flex items-center justify-center p-1.5 transition-colors rounded cursor-pointer",
                tem_nota
                    ? "bg-amber-300/40 dark:bg-amber-500/20 hover:bg-amber-300/60 dark:hover:bg-amber-900/40"
                    : "hover:bg-gray-200 dark:hover:bg-zinc-800"
            )}
            title={tem_nota ? "Editar anotação pessoal" : "Adicionar anotação pessoal"}
            aria-label="Anotação pessoal"
        >
            <NotebookText
                className={cn(
                    "size-5 transition-all",
                    tem_nota
                        ? "text-amber-800 dark:text-amber-300"
                        : "text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                )}
            />
        </button>
    );
});

interface ItemNoteBoxProps {
    categoria: Categoria;
    itemId: string;
    editando: boolean;
    onIniciarEdicao: () => void;
    onFecharEdicao: () => void;
}

export const ItemNoteBox = memo(function ItemNoteBox({
    categoria,
    itemId,
    editando,
    onIniciarEdicao,
    onFecharEdicao,
}: ItemNoteBoxProps) {
    const chave = chaveNota(categoria, itemId);
    const nota = useNotas((s) => s.notas[chave]);
    const salvarNota = useNotas((s) => s.salvarNota);
    const removerNota = useNotas((s) => s.removerNota);

    const [rascunho_state, setRascunhoState] = useState({
        chaveBase: chave,
        editandoBase: false,
        texto: nota?.texto ?? "",
    });

    const texto_atual =
        rascunho_state.chaveBase === chave && rascunho_state.editandoBase === editando
            ? rascunho_state.texto
            : nota?.texto ?? "";

    if (!editando && !nota) return null;

    const handleSalvar = () => {
        salvarNota(categoria, itemId, texto_atual);
        toast.sucesso(texto_atual.trim() ? "Nota de mesa salva." : "Nota de mesa removida.");
        onFecharEdicao();
    };

    const handleRemover = () => {
        removerNota(categoria, itemId);
        toast.info("Nota de mesa removida.");
        onFecharEdicao();
    };

    if (!editando && nota) {
        return (
            <div className="mt-3 drop-shadow-[0_1px_2px_rgba(0,0,0,0.16)]">
                <div
                    onClick={onIniciarEdicao}
                    title="Clique para editar esta anotação"
                    style={POST_IT_CLIP_STYLE}
                    className={cn(
                        POST_IT_BASE_CLS,
                        "px-3 py-2 pr-4 text-xs cursor-pointer transition-colors hover:bg-amber-200/55 dark:hover:bg-amber-950/45"
                    )}
                >
                    <p className="whitespace-pre-wrap text-gray-800 dark:text-zinc-200 leading-relaxed font-special">
                        {nota.texto}
                    </p>
                    <DobrinhaPostIt />
                </div>
            </div>
        );
    }

    return (
        <div className="mt-3 drop-shadow-[0_1px_2px_rgba(0,0,0,0.16)] print:hidden">
            <div
                style={POST_IT_CLIP_STYLE}
                className={cn(POST_IT_BASE_CLS, "px-3 py-2.5 pb-3.5 space-y-2")}
            >
                <textarea
                    autoFocus
                    rows={3}
                    value={texto_atual}
                    onChange={(e) =>
                        setRascunhoState({
                            chaveBase: chave,
                            editandoBase: editando,
                            texto: e.target.value,
                        })
                    }
                    onKeyDown={(e) => {
                        if (e.key === "Escape") {
                            e.stopPropagation();
                            onFecharEdicao();
                        } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                            e.preventDefault();
                            handleSalvar();
                        }
                    }}
                    placeholder="Ex.: House rule da mesa, observação de campanha, fraqueza descoberta..."
                    className="w-full resize-y border-b border-dashed border-amber-800/35 bg-transparent pb-1.5 text-xs text-gray-900 placeholder:text-amber-950/45 dark:border-amber-500/35 dark:text-zinc-100 dark:placeholder:text-zinc-500 outline-none focus:border-amber-900 dark:focus:border-amber-400 leading-relaxed font-special"
                />

                <div className="flex items-center justify-between gap-2 pr-3">
                    <div>
                        {nota && (
                            <Button
                                type="button"
                                size="xs"
                                variant="ghost"
                                onClick={handleRemover}
                                className="text-red-700 hover:bg-red-900/10 dark:text-red-400 uppercase gap-1"
                            >
                                <Trash2 className="size-3" />
                                Remover
                            </Button>
                        )}
                    </div>

                    <div className="flex items-center gap-1.5">
                        <Button type="button" size="xs" variant="outline" onClick={onFecharEdicao}>
                            Cancelar
                        </Button>
                        <Button type="button" size="xs" onClick={handleSalvar} className="uppercase gap-1">
                            <Check className="size-3" />
                            Salvar
                        </Button>
                    </div>
                </div>

                <DobrinhaPostIt />
            </div>
        </div>
    );
});
