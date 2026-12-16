import { useRef, useState, type DragEvent } from "react";
import {
    Archive,
    ArrowRight,
    Moon,
    PenLine,
    Sun,
    Upload,
} from "lucide-react";
import GlitchTitle from "@/components/ui/glitch-title";
import PaperDiv from "@/components/ui/paper-div";
import { Button } from "@/components/ui/button";
import PainelErrosImportacao from "@/components/ui/painel-erros-importacao";
import SigilRain from "@/pages/folder-layout/components/sigil-rain";
import RestoreBackupModal from "@/pages/configuracoes/components/restore-backup-modal";
import { useData, type ErroImportacaoDetalhe } from "@/context/data-context";
import { useFavoritos } from "@/context/favoritos-context";
import { useUI } from "@/context/ui-context";
import { useNotas } from "@/stores/use-notas";
import { toast } from "@/stores/use-toast";
import {
    criarSelecaoRestauracaoPadrao,
    inspecionarBackupTexto,
    type ResumoBackup,
    type SelecaoRestauracao,
} from "@/lib/backup";
import { restaurarEstadoEscudo } from "@/lib/escudo-storage";
import { cn } from "@/lib/utils";

interface FeedbackImportacao {
    ok: boolean;
    mensagem: string;
    erros: ErroImportacaoDetalhe[];
}

export default function TelaImportacao() {
    const { importarJson, restaurarDadosBackup, entrarSemDados } = useData();
    const { restaurarFavoritos } = useFavoritos();
    const { tema, toggleTema, setTema, atualizarPreferencias } = useUI();
    const restaurarNotas = useNotas((s) => s.restaurarNotas);

    const drop_input_ref = useRef<HTMLInputElement | null>(null);

    const [is_loading, setIsLoading] = useState(false);
    const [is_dragging, setIsDragging] = useState(false);
    const [feedback, setFeedback] = useState<FeedbackImportacao | null>(null);

    const [resumo_backup, setResumoBackup] = useState<ResumoBackup | null>(null);
    const [modo_restauracao, setModoRestauracao] = useState<"mesclar" | "substituir">("mesclar");
    const [selecao_estado, setSelecaoEstado] = useState<{
        chave: string;
        valor: SelecaoRestauracao;
    } | null>(null);
    const [restaurando, setRestaurando] = useState(false);

    const is_estrangeiro = tema === "estrangeiro";

    const chave_resumo = resumo_backup
        ? `${resumo_backup.tipo}:${resumo_backup.exportadoEm ?? ""}:${resumo_backup.totalRegistros}`
        : "";

    const selecao: SelecaoRestauracao =
        resumo_backup && selecao_estado && selecao_estado.chave === chave_resumo
            ? selecao_estado.valor
            : resumo_backup
              ? criarSelecaoRestauracaoPadrao(resumo_backup)
              : { dados: true, colecoes: true, escudo: true, notas: true, preferencias: true };

    const atualizarSelecao = (atualizador: (prev: SelecaoRestauracao) => SelecaoRestauracao) => {
        setSelecaoEstado({ chave: chave_resumo, valor: atualizador(selecao) });
    };

    const fecharModalRestauracao = () => {
        setResumoBackup(null);
        setSelecaoEstado(null);
    };

    const handleImport = async (files: File[]) => {
        if (files.length === 1) {
            try {
                const texto = await files[0].text();
                const inspecao = inspecionarBackupTexto(texto);
                if (inspecao.tipo === "completo") {
                    toast.info("Backup completo detectado — escolha o que restaurar.");
                    setResumoBackup(inspecao);
                    setModoRestauracao("mesclar");
                    setSelecaoEstado(null);
                    return;
                }
            } catch {
                // Segue para validação padrão de JSON
            }
        }

        setIsLoading(true);
        try {
            const result = await importarJson(null, files);
            const resumo: FeedbackImportacao = {
                ok: result.ok,
                mensagem: result.ok
                    ? `✓ ${result.itens} item(ns) importado(s)${result.erros > 0 ? ` (${result.erros} com erro)` : ""}`
                    : result.erros > 0
                      ? `Nenhum item válido importado (${result.erros} erro(s)).`
                      : "Nenhum registro encontrado no arquivo.",
                erros: result.detalhesErros,
            };

            setFeedback(resumo);
            if (resumo.ok) {
                toast.sucesso(resumo.mensagem.replace(/^✓\s*/, ""));
            } else {
                toast.erro(resumo.mensagem);
            }
        } catch {
            toast.erro("Falha ao ler o arquivo JSON.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleConfirmarRestauracao = async () => {
        if (!resumo_backup || resumo_backup.tipo !== "completo" || !resumo_backup.backup) return;
        setRestaurando(true);
        try {
            const b = resumo_backup.backup;
            const partes: string[] = [];

            if (selecao.dados && b.dados) {
                await restaurarDadosBackup(b.dados, modo_restauracao);
                partes.push("dados");
            }
            if (selecao.colecoes && b.colecoes) {
                await restaurarFavoritos(b.colecoes.grupos, b.colecoes.favoritos, modo_restauracao);
                partes.push("coleções");
            }
            if (selecao.escudo && b.escudo) {
                restaurarEstadoEscudo(b.escudo, modo_restauracao);
                partes.push("escudo");
            }
            if (selecao.notas && b.notas) {
                restaurarNotas(b.notas, modo_restauracao);
                partes.push("notas");
            }
            if (selecao.preferencias && b.preferencias) {
                setTema(b.preferencias.tema);
                atualizarPreferencias(b.preferencias.preferencias);
                partes.push("preferências");
            }

            if (partes.length > 0) {
                toast.sucesso(`Backup restaurado (${partes.join(", ")}).`);
                entrarSemDados();
            } else {
                toast.info("Nenhuma seção selecionada para restaurar.");
            }
        } catch {
            toast.erro("Ocorreu um erro ao restaurar o backup.");
        } finally {
            setRestaurando(false);
            fecharModalRestauracao();
        }
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const files = Array.from(e.dataTransfer.files).filter((f) =>
            f.name.toLowerCase().endsWith(".json")
        );
        if (files.length > 0) void handleImport(files);
    };

    return (
        <div className="relative min-h-screen overflow-x-hidden bg-[#453b13] dark:bg-[#0b371b] bg-[radial-gradient(#5b4f21_1px,transparent_1px)] dark:bg-[radial-gradient(#114926_1px,transparent_1px)] bg-size-[16px_16px] flex flex-col items-center justify-center p-3 sm:p-6 py-8 sm:py-10">
            <SigilRain />

            <button
                type="button"
                onClick={toggleTema}
                data-tooltip={
                    is_estrangeiro ? "Alternar para Modo Claro" : "Alternar para Modo Escuro"
                }
                aria-label="Alternar tema"
                className="fixed top-4 right-4 z-30 flex size-10 items-center justify-center border border-black/30 bg-[#f4efe4] text-gray-900 shadow-md hover:bg-white transition-colors cursor-pointer dark:border-zinc-700 dark:bg-[#121514] dark:text-emerald-400 dark:hover:bg-[#1a1e1c]"
            >
                {is_estrangeiro ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>

            <div className="relative z-10 w-full max-w-3xl">
                <div className="relative rounded-md dark:rounded-none bg-[#837156] dark:bg-[#141716] bg-[url(/assets/folder.jpg)] dark:bg-none bg-size-[30%] bg-blend-overlay dark:border dark:border-zinc-800 p-3 sm:p-5 lg:p-6 shadow-2xl/90 space-y-4">
                    <PaperDiv className="p-5! sm:p-7! text-center space-y-3">
                        <GlitchTitle
                            text="VISÃO DO OCULTO"
                            className="text-3xl xs:text-4xl sm:text-5xl flex flex-wrap justify-center gap-x-3 pointer-events-none select-none w-fit mx-auto px-2"
                        />
                        <p className="font-special text-gray-700 dark:text-zinc-300 text-xs sm:text-sm tracking-wide max-w-xl mx-auto leading-relaxed">
                            O Visão do Oculto não distribui conteúdo de Ordem Paranormal RPG, tudo fica salvo apenas no seu navegador.
                            Você pode{" "}<strong>criar seus registros direto pelo site</strong> ou importar um arquivo pronto.
                        </p>
                    </PaperDiv>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <PaperDiv className="p-5! flex flex-col justify-between gap-4">
                            <div className="space-y-2">
                                <h3 className="font-special uppercase tracking-wide text-gray-900 dark:text-zinc-100 flex items-center gap-2 text-sm sm:text-base">
                                    <PenLine className="size-4 shrink-0" /> Começar pelo site
                                </h3>
                                <p className="text-xs text-gray-600 dark:text-zinc-300 leading-relaxed">
                                    Entre agora e cadastre poderes, rituais, equipamentos, ameaças, regras e PDFs usando formulários visuais simples direto pelo Visão do Oculto.
                                </p>
                            </div>

                            <Button
                                onClick={entrarSemDados}
                                className="w-full justify-center uppercase tracking-wider"
                            >
                                Entrar e criar do zero
                                <ArrowRight className="size-4" />
                            </Button>
                        </PaperDiv>

                        <PaperDiv className="p-2.5! flex flex-col">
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
                                onDrop={handleDrop}
                                className={cn(
                                    "flex flex-col justify-between gap-4 h-full border-2 border-dashed p-3.5 transition-colors",
                                    is_dragging
                                        ? "border-emerald-600 bg-emerald-50/50 dark:border-emerald-400 dark:bg-emerald-950/30"
                                        : "border-gray-400 dark:border-zinc-600"
                                )}
                            >
                                <div className="space-y-2">
                                    <h3 className="font-special uppercase tracking-wide text-gray-900 dark:text-zinc-100 flex items-center gap-2 text-sm sm:text-base">
                                        <Archive className="size-4 shrink-0" /> Já tem um arquivo?
                                    </h3>
                                    <p className="text-xs text-gray-600 dark:text-zinc-300 leading-relaxed">
                                        Arraste aqui ou selecione um <strong>Backup Completo</strong> (restaura registros, coleções, escudo, notas e preferências) ou um <strong>pacote JSON</strong>.
                                    </p>
                                </div>

                                <div>
                                    <input
                                        ref={drop_input_ref}
                                        type="file"
                                        accept=".json"
                                        multiple
                                        className="hidden"
                                        onChange={(e) => {
                                            const selected_files = Array.from(e.target.files ?? []);
                                            if (selected_files.length > 0) {
                                                void handleImport(selected_files);
                                            }
                                            e.target.value = "";
                                        }}
                                    />
                                    <Button
                                        onClick={() => drop_input_ref.current?.click()}
                                        disabled={is_loading}
                                        variant="outline"
                                        className="w-full justify-center uppercase"
                                    >
                                        <Upload className="size-3.5" />
                                        {is_loading ? "Importando..." : "Selecionar Backup / JSON"}
                                    </Button>
                                </div>
                            </div>
                        </PaperDiv>
                    </div>

                    {feedback && (
                        <PaperDiv className="p-3.5!">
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
                            <PainelErrosImportacao
                                erros={feedback.erros}
                                onFechar={() =>
                                    setFeedback((prev) => (prev ? { ...prev, erros: [] } : null))
                                }
                            />
                        </PaperDiv>
                    )}

                    <p className="text-center text-[11px] text-amber-50/85 dark:text-zinc-400 leading-relaxed px-2">
                        Precisa importar uma categoria individual ou baixar templates JSON?<br/>Você encontra todas as opções avançadas em{" "}
                        <strong className="text-white dark:text-zinc-200">Configurações → Dados JSON</strong> depois de entrar.
                    </p>
                </div>
            </div>

            {resumo_backup && (
                <RestoreBackupModal
                    resumo={resumo_backup}
                    selecao={selecao}
                    onChangeSelecao={atualizarSelecao}
                    modoRestauracao={modo_restauracao}
                    onChangeModo={setModoRestauracao}
                    restaurando={restaurando}
                    onFechar={fecharModalRestauracao}
                    onConfirmar={() => void handleConfirmarRestauracao()}
                />
            )}
        </div>
    );
}
