import { useRef, useState, type DragEvent } from "react";
import {
    AlertTriangle,
    Archive,
    Download,
    FileCode2,
    Package,
    Trash2,
    Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PaperDiv from "@/components/ui/paper-div";
import { useData } from "@/context/data-context";
import { useFavoritos } from "@/context/favoritos-context";
import { useUI } from "@/context/ui-context";
import { useNotas } from "@/stores/use-notas";
import { toast } from "@/stores/use-toast";
import { cn } from "@/lib/utils";
import {
    carregarEstadoEscudo,
    resetarEscudo,
    restaurarEstadoEscudo,
} from "@/lib/escudo-storage";
import {
    baixarJson,
    inspecionarBackupTexto,
    montarBackupCompleto,
    type ResumoBackup,
} from "@/lib/backup";
import RestoreBackupModal, { type SelecaoRestauracao } from "./restore-backup-modal";

type AcaoPerigo = "dados" | "colecoes" | "escudo" | "tudo" | null;

interface BackupSectionProps {
    resumoExterno?: ResumoBackup | null;
    onLimparResumoExterno?: () => void;
}

function selecaoPadraoParaResumo(resumo: ResumoBackup): SelecaoRestauracao {
    return {
        dados:
            resumo.totalRegistros > 0 ||
            resumo.totalOverrides > 0 ||
            resumo.totalExclusoes > 0 ||
            resumo.totalFontes > 0,
        colecoes: resumo.totalGrupos > 0 || resumo.totalFavoritos > 0,
        escudo: resumo.totalPaineisEscudo > 0,
        notas: resumo.totalNotas > 0,
        preferencias: resumo.temPreferencias,
    };
}

export default function BackupSection({
    resumoExterno = null,
    onLimparResumoExterno,
}: BackupSectionProps) {
    const {
        temDadosEstaticos: tem_dados_estaticos,
        coletarDadosBackup,
        restaurarDadosBackup,
        importarJson,
        exportarPacote,
        exportarHomebrews,
        limparApenasDados,
        limparTudo,
    } = useData();
    const { grupos, favoritos, restaurarFavoritos, limparFavoritos } = useFavoritos();
    const { tema, setTema, preferencias, atualizarPreferencias } = useUI();
    const restaurarNotas = useNotas((s) => s.restaurarNotas);
    const limparNotas = useNotas((s) => s.limparNotas);

    const input_backup_ref = useRef<HTMLInputElement | null>(null);

    const [resumo_local, setResumoLocal] = useState<ResumoBackup | null>(null);
    const [arquivo_legado, setArquivoLegado] = useState<File | null>(null);
    const [is_dragging, setIsDragging] = useState(false);
    const [modo_restauracao, setModoRestauracao] = useState<"mesclar" | "substituir">("mesclar");
    const [selecao_estado, setSelecaoEstado] = useState<{
        chave: string;
        valor: SelecaoRestauracao;
    } | null>(null);
    const [restaurando, setRestaurando] = useState(false);
    const [confirm_perigo, setConfirmPerigo] = useState<AcaoPerigo>(null);

    const is_publico = import.meta.env.VITE_MODO === "publico";
    const mostrar_exportar_homebrew = tem_dados_estaticos && !is_publico;

    const resumo_import = resumo_local ?? resumoExterno;
    const chave_resumo = resumo_import
        ? `${resumo_import.tipo}:${resumo_import.exportadoEm ?? ""}:${resumo_import.totalRegistros}`
        : "";
    const selecao: SelecaoRestauracao =
        resumo_import && selecao_estado && selecao_estado.chave === chave_resumo
            ? selecao_estado.valor
            : resumo_import
              ? selecaoPadraoParaResumo(resumo_import)
              : { dados: true, colecoes: true, escudo: true, notas: true, preferencias: true };

    const atualizarSelecao = (atualizador: (prev: SelecaoRestauracao) => SelecaoRestauracao) => {
        setSelecaoEstado({ chave: chave_resumo, valor: atualizador(selecao) });
    };

    const fecharModalRestauracao = () => {
        setResumoLocal(null);
        setArquivoLegado(null);
        setSelecaoEstado(null);
        onLimparResumoExterno?.();
    };

    const handleExportarCompleto = async () => {
        try {
            const dados = await coletarDadosBackup();
            const escudo = carregarEstadoEscudo();
            const notas_atuais = useNotas.getState().notas;
            const backup = montarBackupCompleto({
                dados,
                grupos,
                favoritos,
                escudo,
                notas: notas_atuais,
                tema,
                preferencias,
            });
            const data = new Date().toISOString().slice(0, 10);
            baixarJson(backup, `visao-do-oculto-backup-${data}.json`);
            toast.sucesso(
                "Backup completo exportado (todos os registros, coleções, escudo, notas e preferências)."
            );
        } catch {
            toast.erro("Não foi possível exportar o backup completo.");
        }
    };

    const handleExportarHomebrews = async () => {
        try {
            const qtd = await exportarHomebrews();
            if (qtd === 0) {
                toast.info("Nenhum registro homebrew encontrado para exportar.");
            } else {
                toast.sucesso(`${qtd} registro(s) homebrew exportado(s).`);
            }
        } catch {
            toast.erro("Não foi possível exportar os registros homebrew.");
        }
    };

    const handleExportarPacote = async () => {
        await exportarPacote();
        toast.sucesso("Pacote de dados JSON exportado.");
    };

    const handleSelecionarArquivoBackup = async (file: File) => {
        const texto = await file.text();
        const resumo = inspecionarBackupTexto(texto);
        if (resumo.tipo === "invalido") {
            toast.erro(resumo.erro ?? "Arquivo inválido.");
            return;
        }

        setArquivoLegado(resumo.tipo === "legado-multi" ? file : null);
        setResumoLocal(resumo);
        setModoRestauracao("mesclar");
        setSelecaoEstado(null);
    };

    const handleDropBackup = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const file = Array.from(e.dataTransfer.files).find((f) =>
            f.name.toLowerCase().endsWith(".json")
        );
        if (file) void handleSelecionarArquivoBackup(file);
    };

    const handleConfirmarRestauracao = async () => {
        if (!resumo_import) return;
        setRestaurando(true);
        try {
            if (resumo_import.tipo === "legado-multi" && arquivo_legado) {
                const res = await importarJson(null, arquivo_legado);
                if (res.ok) {
                    toast.sucesso(
                        `Pacote legado importado: ${res.itens} item(ns) restaurados${res.erros > 0 ? ` (${res.erros} com erro)` : ""}.`
                    );
                } else {
                    toast.erro("Não foi possível importar o pacote legado.");
                }
            } else if (resumo_import.tipo === "completo" && resumo_import.backup) {
                const b = resumo_import.backup;
                const partes: string[] = [];

                if (selecao.dados && b.dados) {
                    await restaurarDadosBackup(b.dados, modo_restauracao);
                    partes.push("dados");
                }
                if (selecao.colecoes && b.colecoes) {
                    await restaurarFavoritos(
                        b.colecoes.grupos,
                        b.colecoes.favoritos,
                        modo_restauracao
                    );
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
                    toast.sucesso(
                        `Backup restaurado (${partes.join(", ")} — modo ${modo_restauracao}).`
                    );
                } else {
                    toast.info("Nenhuma seção selecionada para restaurar.");
                }
            }
        } catch {
            toast.erro("Ocorreu um erro ao restaurar o backup.");
        } finally {
            setRestaurando(false);
            fecharModalRestauracao();
        }
    };

    const executarAcaoPerigo = async (acao: Exclude<AcaoPerigo, null>) => {
        try {
            if (acao === "dados") {
                await limparApenasDados();
                toast.info("Todos os dados JSON locais foram removidos.");
            } else if (acao === "colecoes") {
                await limparFavoritos();
                toast.info("Todas as coleções e favoritos foram removidos.");
            } else if (acao === "escudo") {
                resetarEscudo();
                toast.info("Escudo do Mestre resetado para 1 mesa vazia.");
            } else if (acao === "tudo") {
                await limparTudo();
                await limparFavoritos();
                resetarEscudo();
                limparNotas();
                toast.info("Todos os dados locais, PDFs, coleções, notas e mesas foram apagados.");
            }
        } catch {
            toast.erro("Não foi possível concluir a limpeza selecionada.");
        } finally {
            setConfirmPerigo(null);
        }
    };

    return (
        <div className="space-y-6">
            <PaperDiv
                className={cn(
                    "transition-colors",
                    is_dragging && "border-2 border-dashed border-emerald-600 dark:border-emerald-400"
                )}
            >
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
                    onDrop={handleDropBackup}
                    className="flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                    <div className="space-y-2 max-w-2xl">
                        <h3 className="font-special uppercase tracking-wide text-gray-900 dark:text-zinc-100 flex items-center gap-2">
                            <Archive className="size-4" /> Backup Completo do Navegador
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-zinc-300 leading-relaxed">
                            Salva ou restaura tudo em um único arquivo: <strong>todos os registros ({tem_dados_estaticos ? "estáticos e locais" : "importados e criados"})</strong>,{" "}
                            {tem_dados_estaticos && (
                                <>
                                    <strong>overrides e exclusões</strong>,{" "}
                                </>
                            )}
                            <strong>metadados/offsets de fontes</strong>, <strong>coleções & favoritos</strong>,{" "}
                            <strong>notas de mesa</strong>, <strong>mesas do Escudo do Mestre</strong> e <strong>preferências</strong>.
                        </p>
                        <p className="text-[11px] text-amber-900 dark:text-amber-300 bg-amber-500/15 dark:bg-amber-950/40 border border-dashed border-amber-700/50 dark:border-amber-500/40 px-2.5 py-1.5">
                            Nota: Os arquivos de PDF/imagem não são embutidos no JSON de backup, apenas os nomes e offsets das fontes são salvos.
                        </p>
                    </div>

                    <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
                        <Button onClick={handleExportarCompleto} size="sm" className="uppercase">
                            <Download className="size-3.5" />
                            Exportar Backup
                        </Button>

                        <input
                            ref={input_backup_ref}
                            type="file"
                            accept=".json"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleSelecionarArquivoBackup(file);
                                e.target.value = "";
                            }}
                        />
                        <Button
                            onClick={() => input_backup_ref.current?.click()}
                            variant="outline"
                            size="sm"
                            className="uppercase"
                        >
                            <Upload className="size-3.5" />
                            Restaurar Backup
                        </Button>
                    </div>
                </div>
            </PaperDiv>

            <div className={cn("grid grid-cols-1 gap-4", mostrar_exportar_homebrew && "md:grid-cols-2")}>
                {mostrar_exportar_homebrew && (
                    <PaperDiv className="flex flex-col justify-between gap-3">
                        <div>
                            <h4 className="font-special uppercase tracking-wide text-sm text-gray-900 dark:text-zinc-100 flex items-center gap-2">
                                <FileCode2 className="size-4" /> Exportar apenas Homebrew
                            </h4>
                            <p className="text-xs text-gray-600 dark:text-zinc-400 mt-1">
                                Gera um JSON multi-categoria apenas com os registros que você criou pelo botão "+ Novo" (sem os dados estáticos) — ideal para compartilhar homebrews com sua mesa.
                            </p>
                        </div>
                        <Button
                            onClick={handleExportarHomebrews}
                            variant="outline"
                            size="sm"
                            className="w-fit uppercase"
                        >
                            <Download className="size-3.5" />
                            Baixar Homebrews
                        </Button>
                    </PaperDiv>
                )}

                <PaperDiv className="flex flex-col justify-between gap-3">
                    <div>
                        <h4 className="font-special uppercase tracking-wide text-sm text-gray-900 dark:text-zinc-100 flex items-center gap-2">
                            <Package className="size-4" /> Exportar pacote JSON (somente catálogo)
                        </h4>
                        <p className="text-xs text-gray-600 dark:text-zinc-400 mt-1">
                            Exporta todas as 7 categorias consolidadas em um JSON multi-categoria (sem coleções, escudo ou preferências).
                        </p>
                    </div>
                    <Button
                        onClick={handleExportarPacote}
                        variant="outline"
                        size="sm"
                        className="w-fit uppercase"
                    >
                        <Download className="size-3.5" />
                        Baixar Pacote de Dados
                    </Button>
                </PaperDiv>
            </div>

            <PaperDiv className=" dark:border-red-500/40!">
                <h3 className="font-special uppercase tracking-wide bg-red-700/80 w-fit px-3 text-white flex items-center gap-2 mb-1">
                    <AlertTriangle className="size-4" /> Zona de Perigo
                </h3>
                <p className="text-xs text-gray-600 dark:text-zinc-400 mb-4">
                    Ações irreversíveis nos dados armazenados neste navegador. Faça um backup antes se não quiser perder nada.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                        [
                            {
                                id: "dados",
                                titulo: "Limpar dados JSON locais",
                                desc: "Remove arquivos JSON importados e overrides locais (mantém PDFs, coleções e escudo).",
                            },
                            {
                                id: "colecoes",
                                titulo: "Limpar coleções",
                                desc: "Apaga todos os grupos e favoritos salvos em Coleções.",
                            },
                            {
                                id: "escudo",
                                titulo: "Resetar Escudo do Mestre",
                                desc: "Remove todas as mesas configuradas no Escudo e volta para 1 mesa vazia.",
                            },
                            {
                                id: "tudo",
                                titulo: "Limpar tudo",
                                desc: "Apaga dados JSON locais, fontes/PDFs locais, coleções, notas de mesa e mesas do Escudo.",
                            },
                        ] as const
                    ).map((item) => (
                        <div
                            key={item.id}
                            className="flex flex-col justify-between gap-2 border bg-red-50 border-red-400/70  dark:border-red-500/40 dark:bg-[#171314] p-3"
                        >
                            <div>
                                <p className="font-special text-sm uppercase font-bold text-gray-900 dark:text-zinc-100">
                                    {item.titulo}
                                </p>
                                <p className="text-xs text-gray-600 dark:text-zinc-400 mt-0.5">{item.desc}</p>
                            </div>

                            {confirm_perigo === item.id ? (
                                <div className="flex items-center gap-2 pt-1">
                                    <Button
                                        size="xs"
                                        variant="destructive"
                                        onClick={() => executarAcaoPerigo(item.id)}
                                    >
                                        Confirmar
                                    </Button>
                                    <Button
                                        size="xs"
                                        variant="outline"
                                        onClick={() => setConfirmPerigo(null)}
                                    >
                                        Cancelar
                                    </Button>
                                </div>
                            ) : (
                                <Button
                                    size="xs"
                                    variant={item.id === "tudo" ? "destructive" : "outline"}
                                    onClick={() => setConfirmPerigo(item.id)}
                                    className="w-fit uppercase"
                                >
                                    <Trash2 className="size-3" />
                                    {item.titulo}
                                </Button>
                            )}
                        </div>
                    ))}
                </div>
            </PaperDiv>

            {resumo_import && (
                <RestoreBackupModal
                    resumo={resumo_import}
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
