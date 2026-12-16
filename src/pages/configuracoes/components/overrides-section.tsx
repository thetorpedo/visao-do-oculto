import { History, RotateCcw } from "lucide-react";
import { useData } from "@/context/data-context";
import { CATEGORIAS, ROTULO_PLURAL } from "@/lib/categorias";
import PaperDiv from "@/components/ui/paper-div";
import { toast } from "@/stores/use-toast";

interface ItemAlteracao {
    id: string;
    rotulo: string;
    subtitulo?: string;
}

interface ListaAlteracoesProps {
    titulo: string;
    itens: ItemAlteracao[];
    rotuloBotao: string;
    dicaBotao: string;
    onAcao: (id: string) => Promise<void>;
    className?: string;
}

function ListaAlteracoes({
    titulo,
    itens,
    rotuloBotao,
    dicaBotao,
    onAcao,
    className,
}: ListaAlteracoesProps) {
    if (itens.length === 0) return null;

    return (
        <div className={className}>
            <p className="font-special text-xs uppercase text-gray-500 dark:text-zinc-400 tracking-wider mb-1.5">
                {titulo} ({itens.length})
            </p>
            <div className="flex flex-col gap-1.5">
                {itens.map((item) => (
                    <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 bg-white/60 dark:bg-[#131715] border border-gray-300 dark:border-zinc-700 px-3 py-2"
                    >
                        <div className="min-w-0">
                            <span className="text-sm font-medium text-gray-900 dark:text-zinc-100 truncate block">
                                {item.rotulo}
                            </span>
                            {item.subtitulo && (
                                <span className="font-mono text-[10px] text-gray-500 dark:text-zinc-500 truncate block">
                                    {item.subtitulo}
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => void onAcao(item.id)}
                            className="inline-flex items-center gap-1 text-xs font-special uppercase cursor-pointer text-gray-700 hover:text-gray-950 border border-gray-400 bg-white/70 px-2.5 py-1 hover:border-gray-700 dark:border-zinc-600 dark:bg-[#1a201d] dark:text-zinc-200 dark:hover:border-emerald-500/70 dark:hover:text-emerald-300 shrink-0 transition-colors"
                            title={dicaBotao}
                        >
                            <RotateCcw className="size-3" />
                            {rotuloBotao}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function OverridesSection() {
    const {
        overrides,
        exclusoes,
        nomesExcluidos: nomes_excluidos,
        reverterOverride,
        reverterExclusao,
    } = useData();

    const tem_algum = CATEGORIAS.some(
        (cat) => (overrides[cat]?.length ?? 0) > 0 || (exclusoes[cat]?.length ?? 0) > 0
    );

    return (
        <div className="space-y-6">
            <PaperDiv>
                <h3 className="font-special uppercase tracking-wide text-gray-900 dark:text-zinc-100 flex items-center gap-2">
                    <History className="size-4" /> Overrides & Exclusões de Dados Estáticos
                </h3>
                <p className="text-xs text-gray-600 dark:text-zinc-400 mt-1">
                    Quando você edita ou exclui um registro da base estática, a alteração é salva localmente no navegador. Aqui você pode reverter qualquer mudança para voltar ao valor original.
                </p>
            </PaperDiv>

            {!tem_algum ? (
                <PaperDiv>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 italic text-center py-6">
                        Nenhum override ou exclusão registrado até o momento.
                    </p>
                </PaperDiv>
            ) : (
                CATEGORIAS.map((cat) => {
                    const lista_overrides: ItemAlteracao[] = (overrides[cat] ?? []).map((item) => ({
                        id: item.id,
                        rotulo: String(item.nome ?? item.id),
                    }));
                    const lista_exclusoes: ItemAlteracao[] = (exclusoes[cat] ?? []).map((id) => {
                        const nome_original = nomes_excluidos[cat]?.[id];
                        return {
                            id,
                            rotulo: nome_original ?? id,
                            subtitulo: nome_original && nome_original !== id ? id : undefined,
                        };
                    });
                    if (lista_overrides.length === 0 && lista_exclusoes.length === 0) return null;

                    return (
                        <PaperDiv key={cat}>
                            <h3 className="font-special uppercase tracking-wide text-gray-900 dark:text-zinc-100 mb-3">
                                {ROTULO_PLURAL[cat]}
                            </h3>

                            <ListaAlteracoes
                                titulo="Itens editados (overrides)"
                                itens={lista_overrides}
                                rotuloBotao="Reverter"
                                dicaBotao="Descartar edição e voltar ao valor original do arquivo"
                                className={lista_exclusoes.length > 0 ? "mb-4" : undefined}
                                onAcao={async (id) => {
                                    try {
                                        await reverterOverride(cat, id);
                                        toast.info("Edição revertida ao original.");
                                    } catch {
                                        toast.erro("Não foi possível reverter a edição.");
                                    }
                                }}
                            />

                            <ListaAlteracoes
                                titulo="Itens excluídos"
                                itens={lista_exclusoes}
                                rotuloBotao="Restaurar"
                                dicaBotao="Restaurar item excluído"
                                onAcao={async (id) => {
                                    try {
                                        await reverterExclusao(cat, id);
                                        toast.sucesso("Item excluído restaurado.");
                                    } catch {
                                        toast.erro("Não foi possível restaurar o item.");
                                    }
                                }}
                            />
                        </PaperDiv>
                    );
                })
            )}
        </div>
    );
}
