import { useRef, useState } from "react";
import {
    Check,
    ChevronsDownUp,
    ChevronsUpDown,
    Download,
    LayoutGrid,
    Layers,
    Pencil,
    Plus,
    Printer,
    Search,
    Trash2,
    Upload,
    X,
} from "lucide-react";
import PaperDiv from "@/components/ui/paper-div";
import { Button } from "@/components/ui/button";
import type { Grupo } from "@/lib/categorias";
import { confirmarAcao } from "@/stores/use-toast";
import { cn } from "@/lib/utils";

export type ModoVisualizacaoColecao = "categorias" | "grade";

interface ColecoesHeaderProps {
    grupos: Grupo[];
    grupoAtivoId: string;
    grupoAtivoObj: Grupo | null;
    totalTodos: number;
    contagemPorGrupo: Map<string, number>;
    totalVisivel: number;
    busca: string;
    onBuscaChange: (valor: string) => void;
    modoVisualizacao: ModoVisualizacaoColecao;
    onModoChange: (modo: ModoVisualizacaoColecao) => void;
    totalCategoriasPresentes: number;
    todasExpandidas: boolean;
    onToggleTodasSecoes: () => void;
    onSelecionarGrupo: (id: string) => void;
    onCriarGrupo: (nome: string) => Promise<void>;
    onRenomearGrupo: (id: string, novoNome: string) => Promise<void>;
    onRemoverGrupo: (id: string) => Promise<void>;
    onExportar: () => void;
    onImportarArquivo: (file: File) => void;
    onImprimir: () => void;
}

export default function ColecoesHeader({
    grupos,
    grupoAtivoId,
    grupoAtivoObj,
    totalTodos,
    contagemPorGrupo,
    totalVisivel,
    busca,
    onBuscaChange,
    modoVisualizacao,
    onModoChange,
    totalCategoriasPresentes,
    todasExpandidas,
    onToggleTodasSecoes,
    onSelecionarGrupo,
    onCriarGrupo,
    onRenomearGrupo,
    onRemoverGrupo,
    onExportar,
    onImportarArquivo,
    onImprimir,
}: ColecoesHeaderProps) {
    const [criando_grupo, setCriandoGrupo] = useState(false);
    const [novo_grupo_nome, setNovoGrupoNome] = useState("");
    const [editando_nome, setEditandoNome] = useState(false);
    const [nome_edicao, setNomeEdicao] = useState("");
    const input_import_ref = useRef<HTMLInputElement | null>(null);

    const handleConfirmarCriar = async () => {
        if (!novo_grupo_nome.trim()) return;
        await onCriarGrupo(novo_grupo_nome.trim());
        setNovoGrupoNome("");
        setCriandoGrupo(false);
    };

    const iniciarRenomear = () => {
        if (!grupoAtivoObj) return;
        setNomeEdicao(grupoAtivoObj.nome);
        setEditandoNome(true);
    };

    const handleConfirmarRenomear = async () => {
        if (!grupoAtivoObj || !nome_edicao.trim()) {
            setEditandoNome(false);
            return;
        }
        await onRenomearGrupo(grupoAtivoObj.id, nome_edicao.trim());
        setEditandoNome(false);
    };

    const handleExcluirGrupo = async () => {
        if (!grupoAtivoObj) return;
        const confirmado = await confirmarAcao({
            titulo: `Excluir "${grupoAtivoObj.nome}"`,
            mensagem:
                "A pasta será removida. Itens que estejam apenas nesta coleção também serão removidos dos favoritos.",
            textoConfirmar: "Excluir",
            variante: "destructive",
        });
        if (confirmado) await onRemoverGrupo(grupoAtivoObj.id);
    };

    const handleSelecionar = (id: string) => {
        setEditandoNome(false);
        onSelecionarGrupo(id);
    };

    const total_no_grupo =
        grupoAtivoId === "todos" ? totalTodos : (contagemPorGrupo.get(grupoAtivoId) ?? 0);

    return (
        <PaperDiv className="p-4! sm:p-5! space-y-3 print:hidden">
            {/* Linha 1: Título + Ações essenciais */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                    {editando_nome && grupoAtivoObj ? (
                        <div className="flex items-center gap-1.5 max-w-sm">
                            <input
                                type="text"
                                autoFocus
                                value={nome_edicao}
                                onChange={(e) => setNomeEdicao(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") void handleConfirmarRenomear();
                                    if (e.key === "Escape") setEditandoNome(false);
                                }}
                                className="flex-1 border-b-2 border-gray-900 dark:border-emerald-400 bg-transparent px-1 py-0.5 font-special text-xl sm:text-2xl text-gray-900 dark:text-zinc-100 outline-none"
                            />
                            <Button size="icon-xs" onClick={() => void handleConfirmarRenomear()} title="Salvar nome">
                                <Check className="size-3.5" />
                            </Button>
                            <Button
                                size="icon-xs"
                                variant="outline"
                                onClick={() => setEditandoNome(false)}
                                title="Cancelar"
                            >
                                <X className="size-3.5" />
                            </Button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 min-w-0">
                            <h2 className="text-2xl sm:text-4xl font-special text-gray-900 dark:text-zinc-100 leading-tight truncate">
                                {grupoAtivoObj ? grupoAtivoObj.nome : "Coleções"}
                            </h2>
                            {grupoAtivoObj && (
                                <button
                                    type="button"
                                    onClick={iniciarRenomear}
                                    className="p-2 text-gray-500 hover:text-gray-900 hover:bg-black/5 dark:text-zinc-400 dark:hover:text-zinc-100 rounded cursor-pointer shrink-0"
                                    title="Renomear coleção"
                                    aria-label="Renomear coleção"
                                >
                                    <Pencil className="size-4.5" />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <input
                        ref={input_import_ref}
                        type="file"
                        accept=".json"
                        className="hidden"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) onImportarArquivo(file);
                            e.target.value = "";
                        }}
                    />
                    <Button
                        size="icon-sm"
                        variant="outline"
                        onClick={() => input_import_ref.current?.click()}
                        title="Importar coleção (.json)"
                        aria-label="Importar coleção"
                    >
                        <Upload className="size-3.5" />
                    </Button>
                    <Button
                        size="icon-sm"
                        variant="outline"
                        disabled={total_no_grupo === 0}
                        onClick={onExportar}
                        title="Exportar coleção (.json)"
                        aria-label="Exportar coleção"
                    >
                        <Download className="size-3.5" />
                    </Button>
                    <Button
                        size="icon-sm"
                        variant="outline"
                        disabled={totalVisivel === 0}
                        onClick={onImprimir}
                        title="Imprimir / salvar em PDF"
                        aria-label="Imprimir"
                    >
                        <Printer className="size-3.5" />
                    </Button>
                    {grupoAtivoObj && (
                        <Button
                            size="icon-sm"
                            variant="destructive"
                            onClick={() => void handleExcluirGrupo()}
                            title="Excluir esta coleção"
                            aria-label="Excluir coleção"
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    )}
                </div>
            </div>

            {/* Linha 2: Pastas + botão Nova inline */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-dashed border-gray-400 dark:border-zinc-700 pt-2.5">
                <Button
                    onClick={() => handleSelecionar("todos")}
                    variant={grupoAtivoId === "todos" ? "default" : "outline"}
                    size="sm"
                    className="font-sans gap-1.5"
                >
                    <span>Todas</span>
                    <span className="opacity-70 font-mono text-[10px]">{totalTodos}</span>
                </Button>

                {grupos.map((grupo) => {
                    const qtd = contagemPorGrupo.get(grupo.id) ?? 0;
                    const ativo = grupoAtivoId === grupo.id;
                    return (
                        <Button
                            key={grupo.id}
                            onClick={() => handleSelecionar(grupo.id)}
                            variant={ativo ? "default" : "outline"}
                            size="sm"
                            className="font-sans gap-1.5"
                        >
                            <span>{grupo.nome}</span>
                            <span className="opacity-70 font-mono text-[10px]">{qtd}</span>
                        </Button>
                    );
                })}

                {criando_grupo ? (
                    <div className="flex items-center gap-1">
                        <input
                            type="text"
                            autoFocus
                            placeholder="Nome da pasta..."
                            className="h-6 border border-gray-600 bg-white/70 dark:border-zinc-600 dark:bg-[#121514] dark:text-zinc-100 px-2 text-xs outline-none focus:border-gray-900 dark:focus:border-emerald-400 w-36"
                            value={novo_grupo_nome}
                            onChange={(e) => setNovoGrupoNome(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") void handleConfirmarCriar();
                                if (e.key === "Escape") setCriandoGrupo(false);
                            }}
                        />
                        <Button size="icon-sm" onClick={() => void handleConfirmarCriar()} title="Criar">
                            <Check className="size-3" />
                        </Button>
                        <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={() => setCriandoGrupo(false)}
                            title="Cancelar"
                        >
                            <X className="size-3" />
                        </Button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setCriandoGrupo(true)}
                        className="inline-flex h-7.5 items-center gap-1 border border-dashed border-gray-500 px-2 font-special text-[11px] uppercase text-gray-700 hover:border-gray-900 hover:text-gray-950 dark:border-zinc-600 dark:text-zinc-300 dark:hover:border-emerald-400 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                        title="Criar nova pasta de coleção"
                    >
                        <Plus className="size-3" />
                        Nova
                    </button>
                )}
            </div>

            {/* Linha 3: Busca + modo de visualização */}
            <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-gray-400 dark:border-zinc-700 pt-2.5">
                <div className="relative flex-1 min-w-44">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-gray-500" />
                    <input
                        type="text"
                        value={busca}
                        onChange={(e) => onBuscaChange(e.target.value)}
                        placeholder="Filtrar nesta coleção..."
                        className="h-8 w-full border border-gray-500 bg-white/60 dark:border-zinc-700 dark:bg-[#131615] dark:text-zinc-100 pl-8 pr-7 text-xs font-medium text-gray-900 outline-none focus:border-gray-900 dark:focus:border-emerald-500"
                    />
                    {busca && (
                        <button
                            type="button"
                            onClick={() => onBuscaChange("")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                            title="Limpar filtro"
                            aria-label="Limpar filtro"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    {modoVisualizacao === "categorias" && totalCategoriasPresentes > 1 && (
                        <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            onClick={onToggleTodasSecoes}
                            title={todasExpandidas ? "Recolher todas as seções" : "Expandir todas as seções"}
                            aria-label={todasExpandidas ? "Recolher todas" : "Expandir todas"}
                        >
                            {todasExpandidas ? (
                                <ChevronsDownUp className="size-3.5" />
                            ) : (
                                <ChevronsUpDown className="size-3.5" />
                            )}
                        </Button>
                    )}

                    <div
                        className="inline-flex border border-gray-500 bg-white/50 dark:border-zinc-700 dark:bg-[#131615]"
                        role="group"
                        aria-label="Modo de visualização"
                    >
                        <button
                            type="button"
                            onClick={() => onModoChange("categorias")}
                            title="Agrupar por categoria"
                            className={cn(
                                "flex items-center gap-1 px-2.5 py-1.5 font-special text-[11px] uppercase cursor-pointer transition-colors",
                                modoVisualizacao === "categorias"
                                    ? "bg-gray-900 text-white dark:bg-emerald-950/80 dark:text-emerald-300"
                                    : "text-gray-700 hover:text-gray-950 dark:text-zinc-400 dark:hover:text-zinc-100"
                            )}
                        >
                            <Layers className="size-3.5" />
                            <span className="hidden sm:inline">Categorias</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onModoChange("grade")}
                            title="Grade única"
                            className={cn(
                                "flex items-center gap-1 px-2.5 py-1.5 font-special text-[11px] uppercase cursor-pointer transition-colors border-l border-gray-400 dark:border-zinc-700",
                                modoVisualizacao === "grade"
                                    ? "bg-gray-900 text-white dark:bg-emerald-950/80 dark:text-emerald-300"
                                    : "text-gray-700 hover:text-gray-950 dark:text-zinc-400 dark:hover:text-zinc-100"
                            )}
                        >
                            <LayoutGrid className="size-3.5" />
                            <span className="hidden sm:inline">Grade</span>
                        </button>
                    </div>
                </div>
            </div>
        </PaperDiv>
    );
}
