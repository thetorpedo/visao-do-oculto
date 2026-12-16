import { Scale } from "lucide-react";
import { memo } from "react";
import type { Categoria } from "@/context/data-context";
import {
    chaveComparacao,
    MAX_ITENS_COMPARADOR,
    useComparador,
} from "@/stores/use-comparador";
import { cn } from "@/lib/utils";

interface CompareButtonProps {
    item: Record<string, unknown>;
    categoria: Categoria;
}

const CompareButton = memo(function CompareButton({ item, categoria }: CompareButtonProps) {
    const id = String(item.id ?? "");
    const chave = chaveComparacao(categoria, id);
    const selecionado = useComparador((s) => s.itens.some((i) => i.chave === chave));
    const cheio = useComparador((s) => s.itens.length >= MAX_ITENS_COMPARADOR);
    const toggleItem = useComparador((s) => s.toggleItem);

    const desabilitado = !selecionado && cheio;

    return (
        <button
            type="button"
            disabled={desabilitado}
            onClick={(e) => {
                e.stopPropagation();
                toggleItem(categoria, item);
            }}
            className={cn(
                "flex items-center justify-center p-1.5 transition-colors rounded",
                desabilitado
                    ? "opacity-35 cursor-not-allowed"
                    : selecionado
                      ? "bg-amber-300/40 dark:bg-emerald-500/20 cursor-pointer"
                      : "hover:bg-gray-200 dark:hover:bg-zinc-800 cursor-pointer"
            )}
            title={
                selecionado
                    ? "Remover da comparação"
                    : desabilitado
                      ? `Limite de ${MAX_ITENS_COMPARADOR} itens na comparação`
                      : "Adicionar à comparação lado a lado"
            }
            aria-label="Comparar"
            aria-pressed={selecionado}
        >
            <Scale
                className={cn(
                    "size-5 transition-all",
                    selecionado
                        ? "text-gray-950 dark:text-emerald-300"
                        : "text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                )}
            />
        </button>
    );
});

export default CompareButton;
