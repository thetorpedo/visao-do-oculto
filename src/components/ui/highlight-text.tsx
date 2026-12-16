import { Fragment, memo } from "react";
import { criarRegexSemAcento } from "@/utils/search-utils";

interface HighlightTextProps {
    text: string;
    regex?: RegExp | null;
    termo?: string;
    markClassName?: string;
}

const DEFAULT_MARK_CLASS = "bg-amber-300/70 text-inherit rounded-xs px-0.5";

const HighlightText = memo(function HighlightText({
    text,
    regex,
    termo,
    markClassName = DEFAULT_MARK_CLASS,
}: HighlightTextProps) {
    if (!text) return null;

    const padrao = regex ?? (termo ? criarRegexSemAcento(termo) : null);
    if (!padrao) return <>{text}</>;

    const regex_global = new RegExp(padrao.source, padrao.flags.includes("g") ? padrao.flags : `${padrao.flags}g`);
    const partes: Array<{ texto: string; destaque: boolean }> = [];
    let ultimo_indice = 0;

    for (const match of text.matchAll(regex_global)) {
        const inicio = match.index ?? 0;
        const trecho = match[0];
        if (!trecho) break;

        if (inicio > ultimo_indice) {
            partes.push({ texto: text.slice(ultimo_indice, inicio), destaque: false });
        }
        partes.push({ texto: trecho, destaque: true });
        ultimo_indice = inicio + trecho.length;
    }

    if (partes.length === 0) return <>{text}</>;
    if (ultimo_indice < text.length) {
        partes.push({ texto: text.slice(ultimo_indice), destaque: false });
    }

    return (
        <>
            {partes.map((parte, indice) =>
                parte.destaque ? (
                    <mark key={indice} className={markClassName}>
                        {parte.texto}
                    </mark>
                ) : (
                    <Fragment key={indice}>{parte.texto}</Fragment>
                )
            )}
        </>
    );
});

export default HighlightText;
