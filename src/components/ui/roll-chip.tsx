import { memo, type MouseEvent } from "react";
import { useDiceTray } from "@/stores/use-dice-tray";
import { cn } from "@/lib/utils";

interface RollChipProps {
    formula: string;
    label?: string;
    origem?: string;
    className?: string;
}

const RollChip = memo(function RollChip({ formula, label, origem, className }: RollChipProps) {
    const handleClick = (e: MouseEvent<HTMLSpanElement>) => {
        e.stopPropagation();
        useDiceTray.getState().rolar(formula, { label, origem });
    };

    return (
        <span
            role="button"
            tabIndex={0}
            onClick={handleClick}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    useDiceTray.getState().rolar(formula, { label, origem });
                }
            }}
            title={`Rolar ${formula}${label ? ` (${label})` : ""}`}
            className={cn(
                "cursor-pointer underline decoration-dotted underline-offset-2 transition-colors rounded-[2px] px-px -mx-px decoration-sky-800/75 hover:bg-sky-400/25 dark:decoration-emerald-400/70 dark:hover:bg-emerald-500/20",
                className
            )}
        >
            {formula}
        </span>
    );
});

export default RollChip;
