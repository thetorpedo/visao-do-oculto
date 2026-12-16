import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface TooltipEstado {
    texto: string;
    rect: DOMRect;
}

const DELAY_HOVER_MS = 220;
const MARGEM = 8;
const GAP = 7;

function calcularPosicaoTooltip(
    rect: DOMRect,
    largura: number,
    altura: number
): { top: number; left: number } {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const max_left = Math.max(MARGEM, vw - largura - MARGEM);
    const max_top = Math.max(MARGEM, vh - altura - MARGEM);

    const central_left = Math.max(
        MARGEM,
        Math.min(max_left, rect.left + rect.width / 2 - largura / 2)
    );

    if (rect.top - altura - GAP >= MARGEM) {
        return { top: rect.top - altura - GAP, left: central_left };
    }
    if (rect.bottom + altura + GAP <= vh - MARGEM) {
        return { top: rect.bottom + GAP, left: central_left };
    }

    const central_top = Math.max(
        MARGEM,
        Math.min(max_top, rect.top + rect.height / 2 - altura / 2)
    );
    if (rect.right + largura + GAP <= vw - MARGEM) {
        return { top: central_top, left: rect.right + GAP };
    }
    if (rect.left - largura - GAP >= MARGEM) {
        return { top: central_top, left: rect.left - largura - GAP };
    }

    return {
        top: Math.max(MARGEM, Math.min(max_top, rect.bottom + GAP)),
        left: central_left,
    };
}

function encontrarAlvoTooltip(node: EventTarget | null): HTMLElement | null {
    if (!(node instanceof Element)) return null;
    const el = node.closest<HTMLElement>("[title], [data-tooltip]");
    if (!el) return null;
    const texto = el.getAttribute("data-tooltip") || el.getAttribute("title");
    return texto && texto.trim() ? el : null;
}

export default function UiTooltip() {
    const [estado, setEstado] = useState<TooltipEstado | null>(null);
    const [posicao, setPosicao] = useState<{ top: number; left: number } | null>(null);
    const tip_ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let elemento_ativo: HTMLElement | null = null;
        let title_original: string | null = null;
        let timer_mostrar: ReturnType<typeof setTimeout> | null = null;
        let observer: MutationObserver | null = null;

        const restaurarTitle = () => {
            if (observer) {
                observer.disconnect();
                observer = null;
            }
            if (elemento_ativo && title_original !== null) {
                if (!elemento_ativo.hasAttribute("title") && elemento_ativo.isConnected) {
                    elemento_ativo.setAttribute("title", title_original);
                }
            }
            elemento_ativo = null;
            title_original = null;
        };

        const limparTimer = () => {
            if (timer_mostrar) {
                clearTimeout(timer_mostrar);
                timer_mostrar = null;
            }
        };

        const esconder = () => {
            limparTimer();
            restaurarTitle();
            setEstado(null);
            setPosicao(null);
        };

        const ativar = (alvo: HTMLElement, imediato: boolean) => {
            if (alvo === elemento_ativo) return;
            limparTimer();
            restaurarTitle();

            const attr_title = alvo.getAttribute("title");
            const texto = (alvo.getAttribute("data-tooltip") || attr_title || "").trim();
            if (!texto) return;

            elemento_ativo = alvo;
            if (attr_title !== null) {
                title_original = attr_title;
                alvo.removeAttribute("title");
            }

            observer = new MutationObserver(() => {
                if (!elemento_ativo) return;
                const novo_title = elemento_ativo.getAttribute("title");
                const novo_data = elemento_ativo.getAttribute("data-tooltip");
                if (novo_title !== null) {
                    title_original = novo_title;
                    elemento_ativo.removeAttribute("title");
                    const texto_novo = (novo_data || novo_title).trim();
                    if (texto_novo) {
                        setEstado((prev) =>
                            prev ? { texto: texto_novo, rect: elemento_ativo!.getBoundingClientRect() } : prev
                        );
                    } else {
                        esconder();
                    }
                }
            });
            observer.observe(alvo, { attributes: true, attributeFilter: ["title", "data-tooltip"] });

            const exibir = () => {
                if (!elemento_ativo || !elemento_ativo.isConnected) {
                    esconder();
                    return;
                }
                const texto_atual = (
                    elemento_ativo.getAttribute("data-tooltip") ||
                    title_original ||
                    ""
                ).trim();
                if (!texto_atual) return;
                setEstado({ texto: texto_atual, rect: elemento_ativo.getBoundingClientRect() });
            };

            if (imediato) {
                exibir();
            } else {
                timer_mostrar = setTimeout(exibir, DELAY_HOVER_MS);
            }
        };

        const onMouseOver = (e: MouseEvent) => {
            const alvo = encontrarAlvoTooltip(e.target);
            if (!alvo) {
                if (elemento_ativo) esconder();
                return;
            }
            ativar(alvo, false);
        };

        const onMouseOut = (e: MouseEvent) => {
            if (!elemento_ativo) return;
            const destino = e.relatedTarget;
            if (destino instanceof Node && elemento_ativo.contains(destino)) return;
            const proximo_alvo = encontrarAlvoTooltip(destino);
            if (proximo_alvo && proximo_alvo !== elemento_ativo) {
                ativar(proximo_alvo, false);
            } else {
                esconder();
            }
        };

        const onFocusIn = (e: FocusEvent) => {
            const alvo = encontrarAlvoTooltip(e.target);
            if (!alvo) return;
            if (alvo.matches(":focus-visible")) {
                ativar(alvo, true);
            }
        };

        const onFocusOut = () => {
            if (elemento_ativo) esconder();
        };

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && elemento_ativo) esconder();
        };

        document.addEventListener("mouseover", onMouseOver, true);
        document.addEventListener("mouseout", onMouseOut, true);
        document.addEventListener("focusin", onFocusIn, true);
        document.addEventListener("focusout", onFocusOut, true);
        document.addEventListener("mousedown", esconder, true);
        window.addEventListener("scroll", esconder, true);
        window.addEventListener("keydown", onKeyDown);

        return () => {
            esconder();
            document.removeEventListener("mouseover", onMouseOver, true);
            document.removeEventListener("mouseout", onMouseOut, true);
            document.removeEventListener("focusin", onFocusIn, true);
            document.removeEventListener("focusout", onFocusOut, true);
            document.removeEventListener("mousedown", esconder, true);
            window.removeEventListener("scroll", esconder, true);
            window.removeEventListener("keydown", onKeyDown);
        };
    }, []);

    useLayoutEffect(() => {
        if (!estado || !tip_ref.current) return;
        const frame_id = requestAnimationFrame(() => {
            if (!tip_ref.current) return;
            const largura = tip_ref.current.offsetWidth;
            const altura = tip_ref.current.offsetHeight;
            setPosicao(calcularPosicaoTooltip(estado.rect, largura, altura));
        });
        return () => cancelAnimationFrame(frame_id);
    }, [estado]);

    if (typeof document === "undefined" || !estado) return null;

    const coords = posicao ?? calcularPosicaoTooltip(estado.rect, 180, 28);

    return createPortal(
        <div
            ref={tip_ref}
            role="tooltip"
            style={{ top: coords.top, left: coords.left }}
            className="pointer-events-none fixed z-100 max-w-64 border border-gray-700 bg-gray-950 px-2.5 py-1 font-special text-[11px] leading-snug tracking-wide text-zinc-100 shadow-lg dark:border-emerald-500/60 dark:bg-[#101613] dark:text-emerald-200 animate-in fade-in zoom-in-95 duration-100 print:hidden"
        >
            {estado.texto}
        </div>,
        document.body
    );
}
