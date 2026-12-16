import { ShieldPlus } from "lucide-react";
import { memo } from "react";
import type { Categoria } from "@/context/data-context";
import { useUI } from "@/context/ui-context";

interface PinEscudoButtonProps {
    itemId: string;
    categoria: Categoria;
    nome: string;
}

const PinEscudoButton = memo(function PinEscudoButton({
    itemId,
    categoria,
    nome,
}: PinEscudoButtonProps) {
    const { abrirPinEscudo } = useUI();

    return (
        <button
            type="button"
            onClick={(e) => {
                e.stopPropagation();
                abrirPinEscudo(categoria, itemId, nome);
            }}
            className="flex items-center justify-center p-1.5 transition-colors hover:bg-gray-200 dark:hover:bg-zinc-800 cursor-pointer rounded"
            title="Fixar no Escudo do Mestre"
            aria-label="Fixar no Escudo do Mestre"
        >
            <ShieldPlus className="size-5 transition-all text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-emerald-300" />
        </button>
    );
});

export default PinEscudoButton;
