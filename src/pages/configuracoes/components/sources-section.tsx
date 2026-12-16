import { useMemo, useRef, useState, type DragEvent } from "react";
import { Download, FileText, Image as ImageIcon, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { useData, type FonteConfig } from "@/context/data-context";
import { Button } from "@/components/ui/button";
import PaperDiv from "@/components/ui/paper-div";
import { confirmarAcao, toast } from "@/stores/use-toast";
import { cn } from "@/lib/utils";

export default function SourcesSection() {
    const {
        fontes,
        fontesLocaisIds: fontes_locais_ids,
        fontesSalvasIds: fontes_salvas_ids,
        fontesEstaticasIds: fontes_estaticas_ids,
        salvarFonte,
        removerFonte,
        getBlobUrlFonte,
    } = useData();
    const [nova_fonte, setNovaFonte] = useState<Partial<FonteConfig>>({});
    const [arquivo_selecionado, setArquivoSelecionado] = useState<File | null>(null);
    const [is_dragging, setIsDragging] = useState(false);
    const [editing_id, setEditingId] = useState<string | null>(null);
    const [edit_offset, setEditOffset] = useState<string>("0");
    const [novo_offset_texto, setNovoOffsetTexto] = useState<string>("");

    const input_pdf_ref = useRef<HTMLInputElement | null>(null);
    const input_pdf_edit_ref = useRef<Record<string, HTMLInputElement | null>>({});

    const locais_set = useMemo(() => new Set(fontes_locais_ids), [fontes_locais_ids]);
    const salvas_set = useMemo(() => new Set(fontes_salvas_ids), [fontes_salvas_ids]);
    const estaticas_set = useMemo(() => new Set(fontes_estaticas_ids), [fontes_estaticas_ids]);

    const selecionarArquivoNovo = (file: File | null) => {
        setArquivoSelecionado(file);
        if (file && !nova_fonte.id) {
            const base = file.name
                .replace(/\.[^.]+$/, "")
                .toUpperCase()
                .replace(/[^A-Z0-9_-]/g, "");
            if (base) setNovaFonte((prev) => ({ ...prev, id: base }));
        }
    };

    const handleDropArquivo = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const file = Array.from(e.dataTransfer.files).find((f) =>
            /\.(pdf|png|jpe?g)$/i.test(f.name)
        );
        if (file) selecionarArquivoNovo(file);
    };

    const handleSaveNew = async () => {
        if (!nova_fonte.id?.trim()) return;
        const file = arquivo_selecionado ?? input_pdf_ref.current?.files?.[0] ?? undefined;
        const type: "dados" | "visual" = file?.name.match(/\.(png|jpg|jpeg)$/i)
            ? "visual"
            : "dados";

        const id_normalizado = nova_fonte.id.trim().toUpperCase();
        const offset_numerico = parseInt(novo_offset_texto, 10);
        await salvarFonte(
            {
                id: id_normalizado,
                offset: Number.isNaN(offset_numerico) ? 0 : offset_numerico,
                tipo: type,
                nomeArquivo: file?.name,
            },
            file
        );

        setNovaFonte({});
        setNovoOffsetTexto("");
        setArquivoSelecionado(null);
        if (input_pdf_ref.current) input_pdf_ref.current.value = "";
        toast.sucesso(`Fonte "${id_normalizado}" adicionada.`);
    };

    const handleSaveEdit = async (id: string) => {
        try {
            const file = input_pdf_edit_ref.current[id]?.files?.[0];
            const offset_numerico = parseInt(edit_offset, 10);
            await salvarFonte(
                {
                    ...fontes[id],
                    offset: Number.isNaN(offset_numerico) ? 0 : offset_numerico,
                    nomeArquivo: file?.name ?? fontes[id].nomeArquivo,
                },
                file
            );
            setEditingId(null);
            toast.sucesso(`Fonte "${id}" atualizada.`);
        } catch {
            toast.erro(`Não foi possível atualizar a fonte "${id}".`);
        }
    };

    const handleRemoverFonte = async (source: FonteConfig, is_sobrescrita_estatica: boolean) => {
        const confirmado = await confirmarAcao({
            titulo: is_sobrescrita_estatica
                ? `Restaurar padrão de "${source.label ?? source.id}"`
                : `Remover fonte "${source.label ?? source.id}"`,
            mensagem: is_sobrescrita_estatica
                ? "O offset e o arquivo local personalizados serão removidos, voltando para a versão estática."
                : "O vínculo e o arquivo local desta fonte serão removidos deste navegador.",
            textoConfirmar: is_sobrescrita_estatica ? "Restaurar" : "Remover",
            variante: "destructive",
        });
        if (!confirmado) return;
        await removerFonte(source.id);
        toast.info(
            is_sobrescrita_estatica
                ? `Fonte "${source.label ?? source.id}" restaurada ao padrão.`
                : `Fonte "${source.label ?? source.id}" removida.`
        );
    };

    const handleDownloadSource = async (source: FonteConfig) => {
        if (!source.nomeArquivo) return;
        const url = await getBlobUrlFonte(source.id);
        if (!url) return;
        const a = document.createElement("a");
        a.href = url;
        a.download = source.nomeArquivo;
        a.click();
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    };

    const { fontes_ordenadas, fontes_pdf, fontes_imagem } = useMemo(() => {
        const ordenadas = Object.values(fontes).sort((a, b) => a.id.localeCompare(b.id));
        return {
            fontes_ordenadas: ordenadas,
            fontes_pdf: ordenadas.filter((f) => f.tipo === "dados"),
            fontes_imagem: ordenadas.filter((f) => f.tipo === "visual"),
        };
    }, [fontes]);

    const renderSource = (source: FonteConfig) => {
        const tem_pdf_local = locais_set.has(source.id);
        const salva_no_idb = salvas_set.has(source.id) || tem_pdf_local;
        const tem_arquivo = Boolean(source.nomeArquivo);
        const pode_remover = salva_no_idb;
        const is_sobrescrita_estatica = estaticas_set.has(source.id) && salva_no_idb;

        return (
            <div
                key={source.id}
                className="border border-gray-300 bg-white/50 dark:border-zinc-700 dark:bg-[#131715] px-4 py-3 mb-2 last:mb-0"
            >
                {editing_id === source.id ? (
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 pb-1 border-b border-dashed border-gray-300 dark:border-zinc-700">
                            <span className="font-special text-sm font-bold uppercase text-gray-900 dark:text-zinc-100">
                                Editando: {source.label ?? source.id}
                            </span>
                            {source.label && (
                                <span className="font-mono text-[11px] text-gray-500 dark:text-zinc-400">
                                    ({source.id})
                                </span>
                            )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {source.tipo === "dados" && (
                                <div>
                                    <label className="text-xs font-special uppercase text-gray-600 dark:text-zinc-300 block mb-1">
                                        Offset de Páginas
                                    </label>
                                    <input
                                        type="number"
                                        value={edit_offset}
                                        onChange={(e) => setEditOffset(e.target.value)}
                                        className="w-full border border-gray-400 bg-white/70 dark:border-zinc-600 dark:bg-[#1a201d] dark:text-zinc-100 px-2.5 py-1.5 text-sm outline-none"
                                    />
                                </div>
                            )}
                            <div>
                                <label className="text-xs font-special uppercase text-gray-600 dark:text-zinc-300 block mb-1">
                                    Substituir arquivo (opcional)
                                </label>
                                <input
                                    ref={(el) => {
                                        input_pdf_edit_ref.current[source.id] = el;
                                    }}
                                    type="file"
                                    accept=".pdf,.png,.jpg,.jpeg"
                                    className="w-full text-xs text-gray-700 dark:text-zinc-300 file:mr-2 file:py-1 file:px-2.5 file:border file:border-gray-400 file:bg-gray-100 file:text-xs file:cursor-pointer dark:file:border-zinc-600 dark:file:bg-[#1c221f] dark:file:text-zinc-200"
                                />
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button onClick={() => void handleSaveEdit(source.id)} size="sm">
                                Salvar
                            </Button>
                            <Button
                                onClick={() => setEditingId(null)}
                                variant="outline"
                                size="sm"
                            >
                                Cancelar
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                            {source.tipo === "visual" ? (
                                <ImageIcon className="size-4 text-gray-500 dark:text-zinc-400 shrink-0" />
                            ) : (
                                <FileText className="size-4 text-gray-500 dark:text-zinc-400 shrink-0" />
                            )}
                            <span className="font-special font-bold text-gray-900 dark:text-zinc-100 shrink-0">
                                {source.label ?? source.id}
                            </span>
                            {source.tipo === "dados" && (
                                <span className="text-xs font-mono text-gray-600 dark:text-zinc-400">
                                    offset: {source.offset}
                                </span>
                            )}
                            {tem_pdf_local ? (
                                <span className="text-[10px] font-special uppercase px-1.5 py-0.5 border border-emerald-600/50 bg-emerald-500/10 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300">
                                    Local
                                </span>
                            ) : tem_arquivo ? (
                                <span className="text-[10px] font-special uppercase px-1.5 py-0.5 border border-sky-600/40 bg-sky-500/10 text-sky-800 dark:border-sky-500/40 dark:bg-sky-950/50 dark:text-sky-300">
                                    Estático
                                </span>
                            ) : (
                                <span className="text-[10px] font-special uppercase px-1.5 py-0.5 border border-amber-600/40 bg-amber-500/10 text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-300">
                                    Sem arquivo
                                </span>
                            )}
                            {source.nomeArquivo && (
                                <span className="text-xs text-gray-500 dark:text-zinc-400 truncate">
                                    {source.nomeArquivo}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setEditingId(source.id);
                                    setEditOffset(String(source.offset));
                                }}
                                className="text-xs font-special uppercase cursor-pointer text-gray-700 hover:text-gray-950 border border-gray-400 bg-white/70 px-2 py-0.5 hover:border-gray-700 dark:border-zinc-600 dark:bg-[#1a201d] dark:text-zinc-200 dark:hover:border-emerald-500/70 dark:hover:text-emerald-300 transition-colors"
                            >
                                Editar
                            </button>
                            {tem_arquivo && (
                                <button
                                    type="button"
                                    onClick={() => void handleDownloadSource(source)}
                                    className="text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                                    title="Baixar arquivo"
                                >
                                    <Download className="size-4" />
                                </button>
                            )}
                            {pode_remover && (
                                <button
                                    type="button"
                                    onClick={() => void handleRemoverFonte(source, is_sobrescrita_estatica)}
                                    className="text-gray-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 transition-colors cursor-pointer"
                                    title={is_sobrescrita_estatica ? "Restaurar versão estática" : "Remover fonte"}
                                >
                                    {is_sobrescrita_estatica ? (
                                        <RotateCcw className="size-4" />
                                    ) : (
                                        <Trash2 className="size-4" />
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <PaperDiv>
                <h3 className="font-special uppercase tracking-wide text-gray-900 dark:text-zinc-100 mb-1 flex items-center gap-2">
                    <Plus className="size-4" /> Vincular Fonte (PDF ou Imagem)
                </h3>
                <p className="text-xs text-gray-600 dark:text-zinc-400 mb-4">
                    Associe arquivos locais às siglas de livros exibidas nos cards (ex.: <strong>OPRPG</strong>, <strong>SAH</strong>). O offset corrige a diferença entre a página impressa no livro e a página real do PDF.
                </p>

                <div className="space-y-3">
                    <div
                        onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                        }}
                        onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                setIsDragging(false);
                            }
                        }}
                        onDrop={handleDropArquivo}
                        onClick={() => input_pdf_ref.current?.click()}
                        className={cn(
                            "border-2 border-dashed p-4 text-center cursor-pointer transition-colors",
                            is_dragging
                                ? "border-emerald-600 bg-emerald-50/40 dark:border-emerald-400 dark:bg-emerald-950/30"
                                : "border-gray-400 bg-white/40 hover:bg-white/60 dark:border-zinc-600 dark:bg-[#131715] dark:hover:border-zinc-400 dark:hover:bg-[#1a201d]"
                        )}
                    >
                        <input
                            ref={input_pdf_ref}
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg"
                            className="hidden"
                            onChange={(e) =>
                                selecionarArquivoNovo(e.target.files?.[0] ?? null)
                            }
                        />
                        <p className="font-special text-xs uppercase text-gray-800 dark:text-zinc-200">
                            {arquivo_selecionado
                                ? `Arquivo selecionado: ${arquivo_selecionado.name}`
                                : "Clique ou arraste um PDF ou imagem (.pdf, .png, .jpg)"}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
                        <div>
                            <label className="text-xs font-special uppercase text-gray-600 dark:text-zinc-300 block mb-1">
                                Sigla / ID da Fonte
                            </label>
                            <input
                                type="text"
                                placeholder="Ex: OPRPG, SAH, AS7"
                                value={nova_fonte.id ?? ""}
                                onChange={(e) =>
                                    setNovaFonte((prev) => ({
                                        ...prev,
                                        id: e.target.value.toUpperCase(),
                                    }))
                                }
                                className="w-full border border-gray-400 bg-white/70 dark:border-zinc-600 dark:bg-[#131715] dark:text-zinc-100 dark:placeholder:text-zinc-500 px-2.5 py-1.5 text-sm outline-none font-medium"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-special uppercase text-gray-600 dark:text-zinc-300 block mb-1">
                                Offset de Páginas{" "}
                                <span className="normal-case text-gray-500 dark:text-zinc-500">(só PDFs)</span>
                            </label>
                            <input
                                type="number"
                                placeholder="0"
                                value={novo_offset_texto}
                                onChange={(e) => setNovoOffsetTexto(e.target.value)}
                                className="w-full border border-gray-400 bg-white/70 dark:border-zinc-600 dark:bg-[#131715] dark:text-zinc-100 dark:placeholder:text-zinc-500 px-2.5 py-1.5 text-sm outline-none font-medium"
                            />
                        </div>

                        <Button
                            onClick={() => void handleSaveNew()}
                            disabled={!nova_fonte.id?.trim()}
                            size="sm"
                            className="uppercase h-9"
                        >
                            <Upload className="size-3.5" /> Salvar Fonte
                        </Button>
                    </div>
                </div>
            </PaperDiv>

            {fontes_ordenadas.length === 0 ? (
                <PaperDiv>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 italic text-center py-4">
                        Nenhuma fonte configurada ainda.
                    </p>
                </PaperDiv>
            ) : (
                <PaperDiv>
                    {fontes_pdf.length > 0 && (
                        <>
                            <p className="font-special text-xs uppercase text-gray-600 dark:text-zinc-400 tracking-wider mb-2">
                                PDFs ({fontes_pdf.length})
                            </p>
                            {fontes_pdf.map(renderSource)}
                        </>
                    )}
                    {fontes_imagem.length > 0 && (
                        <>
                            <p
                                className={`font-special text-xs uppercase text-gray-600 dark:text-zinc-400 tracking-wider mb-2 ${fontes_pdf.length > 0 ? "mt-5" : ""}`}
                            >
                                Imagens ({fontes_imagem.length})
                            </p>
                            {fontes_imagem.map(renderSource)}
                        </>
                    )}
                </PaperDiv>
            )}
        </div>
    );
}
