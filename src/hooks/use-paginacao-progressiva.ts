import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";

interface PaginacaoProgressivaOpcoes {
    lote?: number;
    rootRef?: RefObject<Element | null>;
    rootMargin?: string;
}

export function usePaginacaoProgressiva<T>(
    itens: readonly T[],
    opcoes: PaginacaoProgressivaOpcoes = {}
) {
    const { lote = 24, rootRef: root_ref, rootMargin: root_margin = "400px" } = opcoes;
    const [paginacao, setPaginacao] = useState<{ origem: readonly T[]; limite: number }>({
        origem: itens,
        limite: lote,
    });
    const sentinel_ref = useRef<HTMLDivElement | null>(null);

    const limite = paginacao.origem === itens ? paginacao.limite : lote;
    const tem_mais = limite < itens.length;
    const restantes = Math.max(0, itens.length - limite);

    const carregarMais = useCallback(() => {
        setPaginacao((atual) => {
            const limite_atual = atual.origem === itens ? atual.limite : lote;
            return {
                origem: itens,
                limite: Math.min(itens.length, limite_atual + lote),
            };
        });
    }, [itens, lote]);

    useEffect(() => {
        if (!tem_mais) return;
        const el = sentinel_ref.current;
        if (!el || typeof IntersectionObserver === "undefined") return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setPaginacao((atual) => {
                        const limite_atual = atual.origem === itens ? atual.limite : lote;
                        return {
                            origem: itens,
                            limite: Math.min(itens.length, limite_atual + lote),
                        };
                    });
                }
            },
            {
                root: root_ref?.current ?? null,
                rootMargin: root_margin,
            }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [tem_mais, itens, lote, root_ref, root_margin]);

    const itens_visiveis = useMemo(
        () => (tem_mais ? itens.slice(0, limite) : itens),
        [itens, limite, tem_mais]
    );

    return {
        itensVisiveis: itens_visiveis,
        temMais: tem_mais,
        restantes,
        carregarMais,
        sentinelRef: sentinel_ref,
    };
}
