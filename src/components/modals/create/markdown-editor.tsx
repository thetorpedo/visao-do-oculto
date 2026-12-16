import { useRef, useState, type ReactNode } from "react";
import { Bold, Code, Eye, Heading, Italic, List, Link, Pencil } from "lucide-react";
import MarkdownRenderer from "@/components/ui/markdown-renderer";
import { TEXTAREA_CLS } from "./form-layout";

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
};

type ToolbarButtonProps = {
  label: string;
  icon: ReactNode;
  onClick: () => void;
};

function ToolbarButton({ label, icon, onClick }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="inline-flex size-7 cursor-pointer items-center justify-center border border-gray-400/70 bg-white/50 dark:bg-[#141716] dark:border-zinc-700 text-gray-700 dark:text-zinc-200 transition-colors hover:bg-gray-900 hover:text-white dark:hover:bg-emerald-950/70 dark:hover:text-emerald-200"
    >
      {icon}
    </button>
  );
}

export default function MarkdownEditor({
  value,
  onChange,
  placeholder,
  rows = 6,
}: MarkdownEditorProps) {
  const [preview, setPreview] = useState(false);
  const textarea_ref = useRef<HTMLTextAreaElement>(null);

  const wrapSelection = (before: string, after = before, fallback = "texto") => {
    const textarea = textarea_ref.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || fallback;
    const next_value = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next_value);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const prefixLines = (prefix: string) => {
    const textarea = textarea_ref.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || "texto";
    const formatted = selected
      .split("\n")
      .map((line) => `${prefix}${line}`)
      .join("\n");
    const next_value = `${value.slice(0, start)}${formatted}${value.slice(end)}`;
    onChange(next_value);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start + formatted.length);
    });
  };

  return (
    <div className="border-2 border-dashed border-gray-400/50 bg-gray-600/10">
      <div className="flex flex-wrap items-center gap-1 border-dashed border-gray-400/70 p-1">
        <ToolbarButton label="Negrito" icon={<Bold className="size-3.5" />} onClick={() => wrapSelection("**")} />
        <ToolbarButton label="Itálico" icon={<Italic className="size-3.5" />} onClick={() => wrapSelection("*")} />
        <ToolbarButton label="Código" icon={<Code className="size-3.5" />} onClick={() => wrapSelection("`")} />
        <ToolbarButton label="Título" icon={<Heading className="size-3.5" />} onClick={() => prefixLines("## ")} />
        <ToolbarButton label="Lista" icon={<List className="size-3.5" />} onClick={() => prefixLines("- ")} />
        <ToolbarButton label="Link" icon={<Link className="size-3.5" />} onClick={() => wrapSelection("[", "](url)", "texto")} />
        <button
          type="button"
          onClick={() => setPreview((current) => !current)}
          className="ml-auto inline-flex h-7 cursor-pointer border font-special items-center gap-1 border-gray-400/70 bg-white/50 dark:bg-[#141716] dark:border-zinc-700 px-2 text-[10px] uppercase tracking-wide text-gray-700 dark:text-zinc-200 transition-colors hover:bg-gray-900 hover:text-white dark:hover:bg-emerald-950/70 dark:hover:text-emerald-200"
        >
          {preview ? <Pencil className="size-3" /> : <Eye className="size-3" />}
          {preview ? "Editar" : "Prévia"}
        </button>
      </div>

      {preview ? (
        <div className="min-h-36 bg-white/30 dark:bg-[#141716] p-2 text-sm">
          {value ? (
            <MarkdownRenderer content={value} isCompact />
          ) : (
            <span className="text-gray-500 italic">A prévia aparecerá aqui.</span>
          )}
        </div>
      ) : (
        <textarea
          ref={textarea_ref}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={rows}
          placeholder={placeholder}
          className={`${TEXTAREA_CLS} min-h-36 resize-y border-0! bg-transparent`}
        />
      )}
    </div>
  );
}
