import { useMemo, useRef, useState, type DragEvent } from "react";
import {
    Download,
    FileJson,
    Plus,
    Trash2,
    Upload,
    X,
} from "lucide-react";
import {
    useData,
    type ErroImportacaoDetalhe,
} from "@/context/data-context";
import { CATEGORIAS, ROTULO_PLURAL, type Categoria } from "@/lib/categorias";
import { inspecionarBackupTexto } from "@/lib/backup";
import { baixarTemplate } from "@/lib/templates";
import { Button } from "@/components/ui/button";
import PaperDiv from "@/components/ui/paper-div";
import PainelErrosImportacao from "@/components/ui/painel-erros-importacao";
import { confirmarAcao, toast } from "@/stores/use-toast";
import { cn } from "@/lib/utils";

interface FeedbackImportacao {
    ok: boolean;
    mensagem: string;
    erros: ErroImportacaoDetalhe[];
}

interface JsonSectionProps {
    onAbrirBackup?: (file: File) => void;
}

function BlocoFeedback({
    feedback,
    onFecharErros,
    className,
}: {
    feedback: FeedbackImportacao | null | undefined;
    onFecharErros: () => void;
    className: string;
}) {
    if (!feedback) return null;
    return (
        <div className={className}>
            <p
                className={cn(
                    "text-xs font-bold",
                    feedback.ok
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-red-700 dark:text-red-400"
                )}
            >
                {feedback.mensagem}
            </p>
            <PainelErrosImportacao erros={feedback.erros} onFechar={onFecharErros} />
        </div>
    );
}

export default function JsonSection({ onAbrirBackup }: JsonSectionProps) {
    const {
        poderes,
        rituais,
        equipamentos,
        origens,
        trilhas,
        regras,
        ameacas,
        arquivosImportados: arquivos_importados,
        importarJson,
        removerArquivo,
        limparCategoria,
        exportarArquivo,
        exportarCategoria,
    } = useData();
    const input_refs = useRef<Record<string, HTMLInputElement | null>>({});
    const drop_input_ref = useRef<HTMLInputElement | null>(null);

    const [is_loading, setIsLoading] = useState<string | null>(null);
    const [is_dragging_global, setIsDraggingGlobal] = useState(false);
    const [categoria_arrastando, setCategoriaArrastando] = useState<Categoria | null>(null);
    const [feedback_global, setFeedbackGlobal] = useState<FeedbackImportacao | null>(null);
    const [feedback, setFeedback] = useState<Record<string, FeedbackImportacao | null>>({});

    const contagem_ativa = useMemo<Record<Categoria, number>>(
        () => ({
            poderes: poderes.length,
            rituais: rituais.length,
            equipamentos: equipamentos.length,
            origens: origens.length,
            trilhas: trilhas.length,
            regras: regras.length,
            ameacas: ameacas.length,
        }),
        [poderes, rituais, equipamentos, origens, trilhas, regras, ameacas]
    );

    const arquivos_por_categoria = useMemo(() => {
        const mapa = new Map<Categoria, typeof arquivos_importados>();
        for (const cat of CATEGORIAS) mapa.set(cat, []);
        for (const arq of arquivos_importados) {
            mapa.get(arq.categoria)?.push(arq);
        }
        return mapa;
    }, [arquivos_importados]);

    const handleImport = async (category: Categoria | null, files: File[]) => {
        if (category === null && files.length === 1 && onAbrirBackup) {
            const texto = await files[0].text();
            const inspecao = inspecionarBackupTexto(texto);
            if (inspecao.tipo === "completo") {
                toast.info("Arquivo reconhecido como Backup Completo — abrindo assistente de restauração.");
                onAbrirBackup(files[0]);
                return;
            }
        }

        const key = category ?? "__global__";
        setIsLoading(key);
        try {
            const result = await importarJson(category, files);

            const resumo: FeedbackImportacao = {
                ok: result.ok,
                mensagem: result.ok
                    ? `✓ ${result.itens} item(ns) importado(s)${result.erros > 0 ? ` (${result.erros} com erro)` : ""}`
                    : result.erros > 0
                      ? `Nenhum item válido importado (${result.erros} erro(s)).`
                      : "Nenhum registro encontrado no arquivo.",
                erros: result.detalhesErros,
            };

            if (category === null) {
                setFeedbackGlobal(resumo);
            } else {
                setFeedback((prev) => ({ ...prev, [category]: resumo }));
            }
            if (resumo.ok) {
                toast.sucesso(resumo.mensagem.replace(/^✓\s*/, ""));
            } else {
                toast.erro(resumo.mensagem);
            }
        } catch {
            toast.erro("Falha ao importar o arquivo JSON.");
        } finally {
            setIsLoading(null);
        }
    };

    const handleLimparCategoria = async (cat_id: Categoria, label: string) => {
        const confirmado = await confirmarAcao({
            titulo: `Limpar arquivos locais de ${label}`,
            mensagem: `Deseja remover todos os arquivos JSON locais importados na categoria ${label}?`,
            textoConfirmar: "Limpar",
            variante: "destructive",
        });
        if (!confirmado) return;
        await limparCategoria(cat_id);
        toast.info(`Arquivos locais de ${label} removidos.`);
    };

    const handleRemoverArquivo = async (nome: string, categoria: Categoria) => {
        await removerArquivo(nome, categoria);
        toast.info(`Arquivo "${nome}" removido.`);
    };

    const handleDropGlobal = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDraggingGlobal(false);
        const files = Array.from(e.dataTransfer.files).filter((f) =>
            f.name.toLowerCase().endsWith(".json")
        );
        if (files.length > 0) void handleImport(null, files);
    };

    const handleDropCategoria = (cat_id: Categoria, e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setCategoriaArrastando(null);
        const files = Array.from(e.dataTransfer.files).filter((f) =>
            f.name.toLowerCase().endsWith(".json")
        );
        if (files.length > 0) void handleImport(cat_id, files);
    };

    return (
        <div className="space-y-6">
            <PaperDiv className="p-2!"
            >
                <div
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingGlobal(true);
                    }}
                    onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            setIsDraggingGlobal(false);
                        }
                    }}
                    onDrop={handleDropGlobal}
                    className={cn("flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-1 border-2 border-dashed p-4",
                        is_dragging_global
                        ? "border-emerald-600 bg-emerald-50/50 dark:border-emerald-400 dark:bg-emerald-950/30"
                        : "border-gray-400 dark:border-zinc-600"
                    )}
                >
                    <div className="min-w-0 space-y-1">
                        <h3 className="font-special uppercase tracking-wide text-gray-900 dark:text-zinc-100 flex items-center gap-2">
                            <Upload className="size-4" /> Importar Pacote ou Backup JSON
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-zinc-300 leading-relaxed">
                            Arraste ou selecione um <strong>JSON multi-categoria</strong> ou um <strong>Backup Completo</strong>.<br/> Para listas de uma única categoria, arraste ou clique no card dela abaixo.
                        </p>
                    </div>
                    <div className="shrink-0">
                        <input
                            ref={drop_input_ref}
                            type="file"
                            accept=".json"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                                const selected_files = Array.from(e.target.files ?? []);
                                if (selected_files.length > 0) void handleImport(null, selected_files);
                                e.target.value = "";
                            }}
                        />
                        <Button
                            onClick={() => drop_input_ref.current?.click()}
                            disabled={is_loading === "__global__"}
                            size="sm"
                            className="uppercase"
                        >
                            <Upload className="size-3.5" />
                            {is_loading === "__global__" ? "Importando..." : "Selecionar JSON"}
                        </Button>
                    </div>
                </div>

                <BlocoFeedback
                    feedback={feedback_global}
                    onFecharErros={() =>
                        setFeedbackGlobal((prev) => (prev ? { ...prev, erros: [] } : null))
                    }
                    className="mt-3"
                />
            </PaperDiv>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {CATEGORIAS.map((cat_id) => {
                    const label = ROTULO_PLURAL[cat_id];
                    const files = arquivos_por_categoria.get(cat_id) ?? [];
                    const total_cat = contagem_ativa[cat_id];
                    const tem_local = files.some((f) => f.origem !== "estatico");
                    const fb = feedback[cat_id];
                    const arrastando = categoria_arrastando === cat_id;

                    return (
                        <PaperDiv
                            key={cat_id}
                            className={cn(
                                "transition-colors",
                                arrastando && "border-2 border-dashed border-emerald-600 dark:border-emerald-400"
                            )}
                        >
                            <div
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setCategoriaArrastando(cat_id);
                                }}
                                onDragLeave={(e) => {
                                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                        setCategoriaArrastando((atual) => (atual === cat_id ? null : atual));
                                    }
                                }}
                                onDrop={(e) => handleDropCategoria(cat_id, e)}
                                className="flex flex-col h-full"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-dashed border-gray-300 dark:border-zinc-700">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-special uppercase tracking-wide text-gray-900 dark:text-zinc-100">
                                            {label}
                                        </h3>
                                        <span className="font-mono text-xs bg-black/10 dark:bg-zinc-800 px-1.5 py-0.5 text-gray-800 dark:text-zinc-200">
                                            {total_cat} {total_cat === 1 ? "registro" : "registros"}
                                        </span>
                                    </div>

                                    <div className="flex gap-1.5 flex-wrap">
                                        <input
                                            ref={(el) => {
                                                input_refs.current[cat_id] = el;
                                            }}
                                            type="file"
                                            accept=".json"
                                            multiple
                                            className="hidden"
                                            onChange={(e) => {
                                                const selected_files = Array.from(e.target.files ?? []);
                                                if (selected_files.length > 0)
                                                    void handleImport(cat_id, selected_files);
                                                e.target.value = "";
                                            }}
                                        />
                                        <Button
                                            onClick={() => input_refs.current[cat_id]?.click()}
                                            disabled={is_loading === cat_id}
                                            variant="default"
                                            size="xs"
                                        >
                                            <Plus className="size-3" />
                                            Importar
                                        </Button>
                                        <Button
                                            onClick={() => {
                                                exportarCategoria(cat_id);
                                                toast.sucesso(`Categoria ${label} exportada.`);
                                            }}
                                            variant="outline"
                                            size="xs"
                                            disabled={total_cat === 0}
                                            title={`Exportar todos os registros de ${label}`}
                                        >
                                            <Download className="size-3" /> Exportar
                                        </Button>
                                        <Button
                                            onClick={() => {
                                                baixarTemplate(cat_id);
                                                toast.info(`Template de ${label} baixado.`);
                                            }}
                                            variant="outline"
                                            size="xs"
                                            title="Baixar arquivo JSON de exemplo"
                                        >
                                            <FileJson className="size-3" /> Template
                                        </Button>

                                        {tem_local && (
                                            <Button
                                                onClick={() => void handleLimparCategoria(cat_id, label)}
                                                variant="destructive"
                                                size="xs"
                                                title="Remover arquivos locais desta categoria"
                                            >
                                                <Trash2 className="size-3" />
                                                Limpar
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                <BlocoFeedback
                                    feedback={fb}
                                    onFecharErros={() =>
                                        setFeedback((prev) => ({
                                            ...prev,
                                            [cat_id]: fb ? { ...fb, erros: [] } : null,
                                        }))
                                    }
                                    className="mb-3"
                                />

                                {files.length === 0 ? (
                                    <p className="text-xs text-gray-500 dark:text-zinc-500 italic py-2">
                                        Nenhum arquivo carregado - arraste um JSON de {label.toLowerCase()} aqui ou clique em Adicionar.
                                    </p>
                                ) : (
                                    <div className="flex flex-col gap-1.5">
                                        {files.map((file) => {
                                            const is_estatico = file.origem === "estatico";
                                            return (
                                                <div
                                                    key={`${file.origem ?? "local"}:${file.nome}`}
                                                    className="flex items-center justify-between gap-2 bg-white/60 dark:bg-[#131715] border border-gray-300 dark:border-zinc-700 px-3 py-1.5"
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <FileJson className="size-3.5 text-gray-500 dark:text-zinc-400 shrink-0" />
                                                        <span className="text-xs sm:text-sm font-medium text-gray-900 dark:text-zinc-100 truncate">
                                                            {file.nome}
                                                        </span>
                                                        <span className="text-[11px] font-mono text-gray-500 dark:text-zinc-400 shrink-0">
                                                            ({file.itens})
                                                        </span>
                                                    </div>

                                                    {!is_estatico && (
                                                        <div className="flex items-center gap-2.5 shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    void exportarArquivo(file.nome, file.categoria)
                                                                }
                                                                className="text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                                                                title="Baixar este arquivo"
                                                            >
                                                                <Download className="size-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    void handleRemoverArquivo(file.nome, file.categoria)
                                                                }
                                                                className="text-gray-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 transition-colors cursor-pointer"
                                                                title="Remover arquivo local"
                                                            >
                                                                <X className="size-3.5" />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </PaperDiv>
                    );
                })}
            </div>
        </div>
    );
}
