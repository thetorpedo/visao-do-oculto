import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { ExternalLink, X } from "lucide-react";
import PaperDiv from "@/components/ui/paper-div";
import { Button } from "@/components/ui/button";
import { CardBody } from "@/components/ui/item-card";
import CopyButton from "@/components/ui/copy-button";
import { AutoLinkProvider } from "@/context/auto-link-context";
import type { Categoria } from "@/context/data-context";
import { useReferencePopover } from "@/stores/use-reference-popover";
import { obterLinkDiretoItem, registrarRecenteGlobal } from "@/lib/recentes";

const ROTULO_CATEGORIA: Record<Categoria, string> = {
    poderes: "Poder",
    rituais: "Ritual",
    equipamentos: "Equipamento",
    origens: "Origem",
    trilhas: "Trilha",
    regras: "Regra",
    ameacas: "Ameaça",
};

type LadoPopover = "baixo" | "cima" | "direita" | "esquerda";

const MARGEM_VIEWPORT = 12;
const GAP_VERTICAL = 8;
const GAP_LATERAL = 10;

function clamp(valor: number, min: number, max: number): number {
    if (max < min) return min;
    return Math.max(min, Math.min(max, valor));
}

function posicionarNoLado(
    lado: LadoPopover,
    rect: DOMRect,
    largura_popover: number,
    altura_popover: number,
    vw: number,
    vh: number
): { top: number; left: number; lado: LadoPopover } {
    const max_left = vw - largura_popover - MARGEM_VIEWPORT;
    const max_top = vh - altura_popover - MARGEM_VIEWPORT;

    if (lado === "baixo") {
        return {
            lado,
            top: clamp(rect.bottom + GAP_VERTICAL, MARGEM_VIEWPORT, max_top),
            left: clamp(rect.left + rect.width / 2 - largura_popover / 2, MARGEM_VIEWPORT, max_left),
        };
    }
    if (lado === "cima") {
        return {
            lado,
            top: clamp(rect.top - altura_popover - GAP_VERTICAL, MARGEM_VIEWPORT, max_top),
            left: clamp(rect.left + rect.width / 2 - largura_popover / 2, MARGEM_VIEWPORT, max_left),
        };
    }
    if (lado === "direita") {
        return {
            lado,
            top: clamp(rect.top + rect.height / 2 - altura_popover / 2, MARGEM_VIEWPORT, max_top),
            left: clamp(rect.right + GAP_LATERAL, MARGEM_VIEWPORT, max_left),
        };
    }
    return {
        lado,
        top: clamp(rect.top + rect.height / 2 - altura_popover / 2, MARGEM_VIEWPORT, max_top),
        left: clamp(rect.left - largura_popover - GAP_LATERAL, MARGEM_VIEWPORT, max_left),
    };
}

function calcularPosicao(
    rect: DOMRect,
    largura_popover: number,
    altura_popover: number,
    lado_fixo?: LadoPopover
): { top: number; left: number; lado: LadoPopover } {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (lado_fixo) {
        return posicionarNoLado(lado_fixo, rect, largura_popover, altura_popover, vw, vh);
    }

    const espaco_abaixo = vh - rect.bottom - MARGEM_VIEWPORT;
    const espaco_acima = rect.top - MARGEM_VIEWPORT;
    const espaco_direita = vw - rect.right - MARGEM_VIEWPORT;
    const espaco_esquerda = rect.left - MARGEM_VIEWPORT;

    if (espaco_abaixo >= altura_popover + GAP_VERTICAL) {
        return posicionarNoLado("baixo", rect, largura_popover, altura_popover, vw, vh);
    }
    if (espaco_acima >= altura_popover + GAP_VERTICAL) {
        return posicionarNoLado("cima", rect, largura_popover, altura_popover, vw, vh);
    }
    if (espaco_direita >= largura_popover + GAP_LATERAL) {
        return posicionarNoLado("direita", rect, largura_popover, altura_popover, vw, vh);
    }
    if (espaco_esquerda >= largura_popover + GAP_LATERAL) {
        return posicionarNoLado("esquerda", rect, largura_popover, altura_popover, vw, vh);
    }

    const melhor_vertical = espaco_abaixo >= espaco_acima ? "baixo" : "cima";
    const melhor_lateral = espaco_direita >= espaco_esquerda ? "direita" : "esquerda";
    const ratio_vertical = Math.max(espaco_abaixo, espaco_acima) / Math.max(1, altura_popover);
    const ratio_lateral = Math.max(espaco_direita, espaco_esquerda) / Math.max(1, largura_popover);

    return posicionarNoLado(
        ratio_lateral > ratio_vertical ? melhor_lateral : melhor_vertical,
        rect,
        largura_popover,
        altura_popover,
        vw,
        vh
    );
}

export default function ReferencePopover() {
    const aberto = useReferencePopover((s) => s.aberto);
    const travado = useReferencePopover((s) => s.travado);
    const matches = useReferencePopover((s) => s.matches);
    const indice_ativo = useReferencePopover((s) => s.indiceAtivo);
    const anchor_rect = useReferencePopover((s) => s.anchorRect);
    const fechar = useReferencePopover((s) => s.fechar);
    const setIndiceAtivo = useReferencePopover((s) => s.setIndiceAtivo);
    const agendarFechar = useReferencePopover((s) => s.agendarFechar);
    const cancelarTimers = useReferencePopover((s) => s.cancelarTimers);

    const location = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        fechar();
    }, [location.pathname, location.search, fechar]);

    const popover_ref = useRef<HTMLDivElement>(null);
    const [posicao_medida, setPosicaoMedida] = useState<{
        chaveAncora: string;
        chaveMedicao: string;
        lado: LadoPopover;
        top: number;
        left: number;
    } | null>(null);

    const ativo = matches[indice_ativo] ?? matches[0] ?? null;
    const chave_ancora = anchor_rect
        ? `${anchor_rect.left}:${anchor_rect.top}:${anchor_rect.right}:${anchor_rect.bottom}`
        : "";
    const chave_medicao = anchor_rect
        ? `${chave_ancora}:${ativo?.id ?? ""}:${indice_ativo}`
        : "";

    useLayoutEffect(() => {
        if (!aberto || !anchor_rect) return;

        const atualizar = () => {
            const largura_popover = popover_ref.current?.offsetWidth || 384;
            const altura_popover = popover_ref.current?.offsetHeight || 280;
            setPosicaoMedida((prev) => {
                const lado_mantido =
                    prev && prev.chaveAncora === chave_ancora ? prev.lado : undefined;
                const pos = calcularPosicao(
                    anchor_rect,
                    largura_popover,
                    altura_popover,
                    lado_mantido
                );
                return {
                    chaveAncora: chave_ancora,
                    chaveMedicao: chave_medicao,
                    lado: pos.lado,
                    top: pos.top,
                    left: pos.left,
                };
            });
        };

        const frame_id = requestAnimationFrame(atualizar);
        window.addEventListener("resize", atualizar);
        return () => {
            cancelAnimationFrame(frame_id);
            window.removeEventListener("resize", atualizar);
        };
    }, [aberto, anchor_rect, chave_ancora, chave_medicao]);

    const posicao =
        posicao_medida && posicao_medida.chaveAncora === chave_ancora
            ? { top: posicao_medida.top, left: posicao_medida.left }
            : anchor_rect
              ? calcularPosicao(anchor_rect, 384, 300)
              : { top: 0, left: 0 };

    useEffect(() => {
        if (!aberto) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") fechar();
        };
        const onPointerDown = (e: MouseEvent) => {
            if (popover_ref.current && !popover_ref.current.contains(e.target as Node)) {
                fechar();
            }
        };
        const onScroll = (e: Event) => {
            if (popover_ref.current && popover_ref.current.contains(e.target as Node)) return;
            if (!travado) fechar();
        };

        window.addEventListener("keydown", onKeyDown);
        document.addEventListener("mousedown", onPointerDown);
        window.addEventListener("scroll", onScroll, true);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("mousedown", onPointerDown);
            window.removeEventListener("scroll", onScroll, true);
        };
    }, [aberto, travado, fechar]);

    if (typeof document === "undefined" || !aberto || !ativo || !anchor_rect) {
        return null;
    }

    const handleAbrir = () => {
        const link = obterLinkDiretoItem(ativo.categoria, ativo.id);
        registrarRecenteGlobal({
            id: ativo.id,
            categoria: ativo.categoria,
            nome: ativo.nome,
            globalType: ROTULO_CATEGORIA[ativo.categoria],
            link,
        });
        fechar();
        navigate(link);
    };

    return createPortal(
        <div
            ref={popover_ref}
            onMouseEnter={cancelarTimers}
            onMouseLeave={agendarFechar}
            style={{ top: posicao.top, left: posicao.left }}
            className="fixed z-80 w-[min(24rem,calc(100vw-24px))] animate-in fade-in zoom-in-95 duration-120"
        >
            <PaperDiv className="p-3.5! shadow-2xl border-2 border-gray-800 dark:border-emerald-500/60 flex flex-col max-h-[65vh]">
                {matches.length > 1 && (
                    <div className="mb-2 flex flex-wrap gap-1 border-b border-dashed border-gray-400 pb-1.5">
                        {matches.map((m, idx) => (
                            <button
                                key={`${m.categoria}-${m.id}`}
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIndiceAtivo(idx);
                                }}
                                className={`px-1.5 py-0.5 font-daisy text-[10px] uppercase cursor-pointer border transition-colors ${
                                    idx === indice_ativo
                                        ? "bg-black text-white border-black dark:border-emerald-400"
                                        : "bg-white/60 text-gray-700 border-gray-400 hover:bg-white dark:hover:bg-zinc-800"
                                }`}
                            >
                                {m.subcategoria === "condicoes"
                                    ? "Condição"
                                    : ROTULO_CATEGORIA[m.categoria]}
                            </button>
                        ))}
                    </div>
                )}

                <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-dashed border-gray-400 shrink-0">
                    <div className="min-w-0">
                        <h4 className="font-special text-lg leading-tight text-gray-950 dark:text-zinc-100 underline wrap-break-word">
                            {ativo.nome}
                        </h4>
                        <span className="inline-block mt-1 text-[10px] uppercase font-daisy bg-black text-white px-1.5 py-0.5">
                            {ativo.subcategoria === "condicoes"
                                ? "Condição"
                                : ROTULO_CATEGORIA[ativo.categoria]}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={fechar}
                        className="p-1 text-gray-500 hover:text-gray-950 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer shrink-0"
                        title="Fechar (Esc)"
                        aria-label="Fechar"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="overflow-y-auto scrollbar-thin pr-1 text-sm flex-1 min-h-0">
                    <AutoLinkProvider disableAutoLinks>
                        <CardBody item={ativo.item} categoria={ativo.categoria} expandAll />
                    </AutoLinkProvider>
                </div>

                <div className="mt-2.5 pt-2 border-t border-dashed border-gray-400 flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1">
                        <CopyButton item={ativo.item} categoria={ativo.categoria} compact />
                    </div>

                    <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={handleAbrir}
                        className="uppercase gap-1"
                    >
                        Abrir
                        <ExternalLink className="size-3" />
                    </Button>
                </div>
            </PaperDiv>
        </div>,
        document.body
    );
}
