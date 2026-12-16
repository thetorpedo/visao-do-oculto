import { useEffect, useState } from "react";
import type { FonteConfig } from "@/context/data-context";

export function useFonteMedia(
    fonteId: string | null,
    fontes: Record<string, FonteConfig>,
    getBlobUrlFonte: (id: string) => Promise<string | null>
) {
    const [resultado, setResultado] = useState<{ fonteId: string; url: string } | null>(null);
    const nome_arquivo = fonteId ? fontes[fonteId]?.nomeArquivo : undefined;

    useEffect(() => {
        if (!fonteId) return;

        let blob_url_criado: string | null = null;
        let cancelado = false;

        const carregarFonte = async () => {
            const url_resolvida =
                (await getBlobUrlFonte(fonteId)) ?? `/files/${nome_arquivo ?? `${fonteId}.pdf`}`;

            if (url_resolvida.startsWith("blob:")) {
                blob_url_criado = url_resolvida;
            }

            if (cancelado) {
                if (blob_url_criado) URL.revokeObjectURL(blob_url_criado);
                return;
            }

            setResultado({ fonteId, url: url_resolvida });
        };

        carregarFonte();

        return () => {
            cancelado = true;
            if (blob_url_criado) URL.revokeObjectURL(blob_url_criado);
        };
    }, [fonteId, nome_arquivo, getBlobUrlFonte]);

    const media_url = fonteId && resultado?.fonteId === fonteId ? resultado.url : "";
    const is_loading = Boolean(fonteId) && resultado?.fonteId !== fonteId;

    return { mediaUrl: media_url, isLoading: is_loading };
}
