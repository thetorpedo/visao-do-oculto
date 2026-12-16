import { Check, Copy } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import type { Categoria } from "@/context/data-context";
import { copiarTextoClipboard, formatarRegistroParaCopia } from "@/lib/format-copy";
import { toast } from "@/stores/use-toast";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
    item: Record<string, unknown>;
    categoria: Categoria;
    compact?: boolean;
    className?: string;
}

const CopyButton = memo(function CopyButton({
    item,
    categoria,
    compact = false,
    className,
}: CopyButtonProps) {
    const [copiado, setCopiado] = useState(false);
    const timer_ref = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (timer_ref.current) clearTimeout(timer_ref.current);
        };
    }, []);

    const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        e.preventDefault();
        const texto = formatarRegistroParaCopia(categoria, item);
        const ok = await copiarTextoClipboard(texto);
        if (ok) {
            setCopiado(true);
            toast.sucesso("Resumo copiado para a área de transferência.");
            if (timer_ref.current) clearTimeout(timer_ref.current);
            timer_ref.current = setTimeout(() => setCopiado(false), 1500);
        } else {
            toast.erro("Não foi possível copiar o texto.");
        }
    };

    return (
        <button
            type="button"
            onClick={handleCopy}
            className={cn(
                "flex items-center justify-center transition-colors hover:bg-gray-200 dark:hover:bg-zinc-800 cursor-pointer rounded",
                compact ? "p-1" : "p-1.5",
                className
            )}
            title={copiado ? "Copiado!" : "Copiar registro formatado"}
            aria-label="Copiar resumo formatado"
        >
            {copiado ? (
                <Check
                    className={cn(
                        "text-emerald-700 dark:text-emerald-400",
                        compact ? "size-3.5" : "size-5"
                    )}
                />
            ) : (
                <Copy
                    className={cn(
                        "text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100",
                        compact ? "size-3.5" : "size-5"
                    )}
                />
            )}
        </button>
    );
});

export default CopyButton;
