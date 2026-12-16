import { memo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { capitalizeFirst } from "@/lib/categorias";
import MarkdownRenderer from "./markdown-renderer";

export function ExpandableTextToggle({
  expanded,
  onClick,
}: {
  expanded: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      className="inline-flex cursor-pointer items-center bg-black/5 dark:bg-emerald-500/15 gap-0.5 px-1.5 py-0.5 font-special text-[11px] text-black/80 dark:text-emerald-300 transition-colors hover:bg-black/10 dark:hover:bg-emerald-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-800 print:hidden"
    >
      {expanded ? "Recolher" : "Expandir"}
      <ChevronDown className={`size-2.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
    </button>
  );
}

const ExpandableText = memo(function ExpandableText({
  text,
  limit = 160,
  forceExpand = false,
}: {
  text: string;
  limit?: number;
  forceExpand?: boolean;
}) {
  const [is_expanded, setIsExpanded] = useState(false);

  const texto_completo = capitalizeFirst(text);
  const cabe = forceExpand || texto_completo.length <= limit;
  const is_collapsed_excerpt = !forceExpand && !is_expanded && !cabe;
  const texto_exibido = is_collapsed_excerpt ? `${texto_completo.substring(0, limit)}...` : texto_completo;

  if (!text) return null;

  return (
    <div className="text-sm text-justify text-gray-800 dark:text-zinc-300 leading-relaxed [&_.prose]:text-sm [&_p]:mb-2 last:[&_p]:mb-0">
      {is_collapsed_excerpt ? (
        <>
          <span className="print:hidden">
            <MarkdownRenderer content={texto_exibido} isCompact inline />
          </span>
          <div className="hidden print:block">
            <MarkdownRenderer content={texto_completo} isCompact />
          </div>
        </>
      ) : (
        <MarkdownRenderer content={texto_completo} isCompact />
      )}
      {!cabe && !forceExpand && (
        <div className={is_collapsed_excerpt ? "inline print:hidden" : "mt-1 print:hidden"}>
          <ExpandableTextToggle
            expanded={is_expanded}
            onClick={() => setIsExpanded(!is_expanded)}
          />
        </div>
      )}
    </div>
  );
});

export default ExpandableText;