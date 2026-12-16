import { memo } from "react";
import { Pencil } from "lucide-react";
import type { Categoria } from "@/lib/categorias";
import { NoteButton } from "./item-note";
import CopyButton from "./copy-button";
import CompareButton from "./compare-button";
import PinEscudoButton from "./pin-escudo-button";
import SaveButton from "./save-button";

interface ItemActionsBarProps {
    categoria: Categoria;
    itemId: string;
    nome: string;
    item: Record<string, unknown>;
    onToggleNota: () => void;
    onEditar: () => void;
    hideEscudoPin?: boolean;
    className?: string;
}

const ItemActionsBar = memo(function ItemActionsBar({
    categoria,
    itemId,
    nome,
    item,
    onToggleNota,
    onEditar,
    hideEscudoPin = false,
    className = "flex flex-row gap-1 print:hidden",
}: ItemActionsBarProps) {
    return (
        <div className={className}>
            <NoteButton categoria={categoria} itemId={itemId} onClick={onToggleNota} />
            <CopyButton item={item} categoria={categoria} />
            {!hideEscudoPin && (
                <>
                    <CompareButton item={item} categoria={categoria} />
                    <PinEscudoButton itemId={itemId} categoria={categoria} nome={nome} />
                </>
            )}
            <button
                type="button"
                onClick={onEditar}
                aria-label={`Editar ${nome}`}
                className="flex items-center justify-center p-1.5 transition-colors hover:bg-gray-200 dark:hover:bg-zinc-800 cursor-pointer rounded"
                title="Editar"
            >
                <Pencil className="size-5 transition-all text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100" />
            </button>
            <SaveButton itemId={itemId} categoria={categoria} />
        </div>
    );
});

export default ItemActionsBar;
