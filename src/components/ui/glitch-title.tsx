import { memo, useEffect, useRef, useState } from "react";
import { useUI } from "@/context/ui-context";

const GLITCH_MIN_INTERVAL = 2000;
const GLITCH_MAX_INTERVAL = 6000;
const GLITCH_MIN_DURATION = 300;
const GLITCH_DURATION_SPREAD = 150;

const GlitchChar = memo(function GlitchChar({ char, isEstrangeiro }: { char: string; isEstrangeiro: boolean }) {
    const [is_glitching, setIsGlitching] = useState(false);
    const span_ref = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        if (char === " ") return;
        const reduz_movimento = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (reduz_movimento) return;

        let timeout_id: ReturnType<typeof setTimeout> | undefined;
        let ativo = true;

        const estaVisivel = () => {
            if (document.hidden) return false;
            const el = span_ref.current;
            return Boolean(el && el.offsetParent !== null);
        };

        const agendarProximo = () => {
            const atraso = GLITCH_MIN_INTERVAL + Math.random() * (GLITCH_MAX_INTERVAL - GLITCH_MIN_INTERVAL);
            timeout_id = setTimeout(() => {
                if (!ativo) return;
                if (!estaVisivel()) {
                    agendarProximo();
                    return;
                }
                setIsGlitching(true);
                const duracao = GLITCH_MIN_DURATION + Math.random() * GLITCH_DURATION_SPREAD;
                timeout_id = setTimeout(() => {
                    if (!ativo) return;
                    setIsGlitching(false);
                    agendarProximo();
                }, duracao);
            }, atraso);
        };

        agendarProximo();
        return () => {
            ativo = false;
            if (timeout_id !== undefined) clearTimeout(timeout_id);
        };
    }, [char]);

    if (char === " ") return <span>&nbsp;</span>;

    const char_exibido = char === "Ã" && is_glitching ? "a" : char;
    const classe_glitch = isEstrangeiro
        ? "font-estrangeiro lowercase -mt-2 text-emerald-300 [text-shadow:0_0_10px_#4ade80,0_0_30px_#16a34a]"
        : "font-sigilos -mt-2 text-amber-950/60 [text-shadow:0_0_10px_#fde047,0_0_30px_#ca8a04]";

    return (
        <span ref={span_ref} className="relative inline-block">
            <span className="pointer-events-none font-special opacity-0">{char}</span>
            <span
                className={`absolute inset-0 flex items-center justify-center transition-all duration-75 ${
                    is_glitching
                        ? classe_glitch
                        : "font-typewriter-bad text-black dark:text-emerald-50"
                }`}
            >
                {char_exibido}
            </span>
        </span>
    );
});

interface GlitchTitleProps {
    text: string;
    inline?: boolean;
    className?: string;
}

export default function GlitchTitle({ text, inline = false, className }: GlitchTitleProps) {
    const { tema } = useUI();
    const is_estrangeiro = tema === "estrangeiro";
    const palavras = text.split(" ");

    const conteudo = palavras.map((palavra, indice_palavra) => (
        <span key={indice_palavra} className="inline-flex whitespace-nowrap">
            {palavra.split("").map((caractere, indice_char) => (
                <GlitchChar key={indice_char} char={caractere} isEstrangeiro={is_estrangeiro} />
            ))}
        </span>
    ));

    if (inline) {
        return <span className={`inline-flex flex-wrap justify-center gap-x-2 ${className ?? ""}`}>{conteudo}</span>;
    }

    return (
        <h1 className={className ?? "flex flex-wrap justify-center gap-x-3 pt-2 pb-2 text-3xl select-none sm:text-5xl md:text-7xl"}>
            {conteudo}
        </h1>
    );
}
