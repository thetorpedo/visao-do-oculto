import { useMemo, useState } from "react";
import { Book, Image as ImageIcon } from "lucide-react";
import { useData, type FonteConfig } from "@/context/data-context";
import PaperDiv from "@/components/ui/paper-div";
import FonteLeitor from "@/pages/fontes/components/fonte-leitor";
import { useFonteMedia } from "@/hooks/use-fonte-media";
import { BADGE_CLASS, estiloBadgeTipo } from "@/utils/badge-utils";

function FonteCard({ fonte, onClick }: { fonte: FonteConfig; onClick: () => void }) {
    const is_dados = fonte.tipo === "dados";
    const extensao_padrao = is_dados ? "pdf" : "jpg";

    return (
        <button type="button" className="cursor-pointer h-full text-left w-full" onClick={onClick}>
            <PaperDiv className="transition-all duration-300 hover:-translate-y-1">
                <div className="flex justify-between items-start mb-4">
                    <span className={`${BADGE_CLASS} ${estiloBadgeTipo("default")} gap-1 text-xs`}>
                        {is_dados ? <Book className="size-3" /> : <ImageIcon className="size-3" />}
                        {is_dados ? "PDF" : "IMAGEM"}
                    </span>
                </div>

                <h3 className="text-2xl font-special underline leading-tight mb-2 text-gray-900 dark:text-zinc-100">
                    {fonte.label || fonte.id}
                </h3>

                <div className="mt-auto pt-4 border-t border-gray-400 dark:border-zinc-700 border-dashed text-xs text-gray-600 dark:text-zinc-400 font-daisy break-all">
                    {fonte.nomeArquivo || `${fonte.id}.${extensao_padrao}`}
                </div>
            </PaperDiv>
        </button>
    );
}

export default function Fontes() {
    const { fontes, getBlobUrlFonte } = useData();
    const [fonte_aberta, setFonteAberta] = useState<string | null>(null);

    const lista_fontes = useMemo(
        () =>
            Object.values(fontes).sort((a, b) => {
                if (a.tipo !== b.tipo) return a.tipo === "dados" ? -1 : 1;
                return a.id.localeCompare(b.id);
            }),
        [fontes]
    );

    const { mediaUrl, isLoading } = useFonteMedia(fonte_aberta, fontes, getBlobUrlFonte);
    const fonte_atual = fonte_aberta ? fontes[fonte_aberta] : null;

    return (
        <div className="min-h-[85vh] flex flex-col h-full">
            {!fonte_aberta ? (
                <div className="space-y-6 flex-1 pb-10">
                    <PaperDiv>
                        <h2 className="text-3xl sm:text-4xl font-special text-gray-900 dark:text-zinc-100 leading-tight mb-2">Fontes</h2>
                        <p className="text-gray-700 dark:text-zinc-300 max-w-3xl">
                            Navegue diretamente pelos arquivos de fonte.
                            <br />
                            Se estiver usando celular, talvez seu navegador não suporte a leitura de PDFs diretamente no site.
                        </p>
                    </PaperDiv>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {lista_fontes.map((fonte) => (
                            <FonteCard key={fonte.id} fonte={fonte} onClick={() => setFonteAberta(fonte.id)} />
                        ))}
                    </div>
                </div>
            ) : (
                <FonteLeitor
                    fonte={fonte_atual}
                    mediaUrl={mediaUrl}
                    isLoading={isLoading}
                    onVoltar={() => setFonteAberta(null)}
                />
            )}
        </div>
    );
}
