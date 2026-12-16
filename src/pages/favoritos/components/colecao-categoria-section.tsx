import { ChevronDown } from "lucide-react";
import ItemCard from "@/components/ui/item-card";
import PaperDiv from "@/components/ui/paper-div";
import type { Categoria, Favorito } from "@/lib/categorias";
import { classesGridCards, cn } from "@/lib/utils";

interface ItemResolvido {
    favorito: Favorito;
    item: Record<string, unknown>;
}

interface ColecaoCategoriaSectionProps {
    categoria: Categoria;
    label: string;
    itens: ItemResolvido[];
    expandida: boolean;
    expandAll?: boolean;
    onToggle: () => void;
}

export default function ColecaoCategoriaSection({
    categoria,
    label,
    itens,
    expandida,
    expandAll = false,
    onToggle,
}: ColecaoCategoriaSectionProps) {
    if (itens.length === 0) return null;

    return (
        <section id={`colecao-cat-${categoria}`} className="scroll-mt-20 space-y-4">
            <PaperDiv className="p-0! print:border-0 print:border-b-2 print:border-gray-900 print:shadow-none">
                <button
                    type="button"
                    onClick={onToggle}
                    className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer print:px-0 print:py-1.5"
                >
                    <div className="flex items-center gap-2.5">
                        <h3 className="font-special text-lg sm:text-xl uppercase tracking-wider text-gray-950 dark:text-zinc-100">
                            {label}
                        </h3>
                        <span className="bg-black text-white px-2 py-0.5 font-mono text-xs">
                            {itens.length}
                        </span>
                    </div>
                    <ChevronDown
                        className={cn(
                            "size-4 text-gray-800 dark:text-zinc-300 transition-transform print:hidden",
                            expandida && "rotate-180"
                        )}
                    />
                </button>
            </PaperDiv>

            <div
                className={cn(
                    classesGridCards(itens.length),
                    itens.length <= 1 ? "print:grid-cols-1" : "print:grid-cols-2 print:gap-4",
                    !expandida && "hidden print:grid"
                )}
            >
                {itens.map(({ favorito, item }) => (
                    <div key={favorito.id} className="print:break-inside-avoid">
                        <ItemCard item={item} categoria={categoria} expandAll={expandAll} />
                    </div>
                ))}
            </div>
        </section>
    );
}
