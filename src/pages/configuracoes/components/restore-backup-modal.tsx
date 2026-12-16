import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import FolderDiv from "@/components/ui/folder-div";
import type { ResumoBackup } from "@/lib/backup";

export interface SelecaoRestauracao {
    dados: boolean;
    colecoes: boolean;
    escudo: boolean;
    notas: boolean;
    preferencias: boolean;
}

interface RestoreBackupModalProps {
    resumo: ResumoBackup;
    selecao: SelecaoRestauracao;
    onChangeSelecao: (atualizador: (prev: SelecaoRestauracao) => SelecaoRestauracao) => void;
    modoRestauracao: "mesclar" | "substituir";
    onChangeModo: (modo: "mesclar" | "substituir") => void;
    restaurando: boolean;
    onFechar: () => void;
    onConfirmar: () => void;
}

export default function RestoreBackupModal({
    resumo,
    selecao,
    onChangeSelecao,
    modoRestauracao,
    onChangeModo,
    restaurando,
    onFechar,
    onConfirmar,
}: RestoreBackupModalProps) {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !restaurando) onFechar();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [restaurando, onFechar]);

    if (typeof document === "undefined") return null;

    const opcoes_secao: Array<{
        chave: keyof SelecaoRestauracao;
        titulo: string;
        resumoTexto: string;
        visivel: boolean;
    }> = [
        {
            chave: "dados",
            titulo: "Dados, Fontes & Overrides",
            resumoTexto: `${resumo.totalRegistros} itens • ${resumo.totalFontes} fontes`,
            visivel: true,
        },
        {
            chave: "colecoes",
            titulo: "Coleções & Favoritos",
            resumoTexto: `${resumo.totalGrupos} coleções • ${resumo.totalFavoritos} salvos`,
            visivel: true,
        },
        {
            chave: "escudo",
            titulo: "Escudo do Mestre",
            resumoTexto: `${resumo.totalPaineisEscudo} mesa(s)`,
            visivel: true,
        },
        {
            chave: "notas",
            titulo: "Notas de Mesa",
            resumoTexto: `${resumo.totalNotas} nota(s)`,
            visivel: resumo.totalNotas > 0,
        },
        {
            chave: "preferencias",
            titulo: "Preferências & Tema",
            resumoTexto: "Incluído",
            visivel: resumo.temPreferencias,
        },
    ];

    return createPortal(
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="absolute inset-0" onClick={() => !restaurando && onFechar()} />
            <FolderDiv className="relative w-full max-w-lg max-h-[90dvh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-start justify-between gap-2 border-b border-dashed border-gray-400 px-5 pt-5 pb-3 shrink-0">
                    <div>
                        <h3 className="font-special text-lg uppercase text-gray-900">
                            {resumo.tipo === "completo"
                                ? "Restaurar Backup Completo"
                                : "Importar Pacote de Dados"}
                        </h3>
                        {resumo.exportadoEm && (
                            <p className="text-xs text-gray-500">
                                Gerado em {new Date(resumo.exportadoEm).toLocaleString("pt-BR")}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        aria-label="Fechar modal"
                        onClick={() => !restaurando && onFechar()}
                        className="text-gray-500 hover:text-gray-900 cursor-pointer"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="min-h-0 flex-auto overflow-y-auto px-5 py-4 space-y-4">
                    {resumo.tipo === "completo" ? (
                        <>
                            <div className="space-y-2 text-xs">
                                <p className="font-special uppercase text-gray-700">
                                    O que restaurar:
                                </p>

                                {opcoes_secao
                                    .filter((opcao) => opcao.visivel)
                                    .map((opcao) => (
                                        <label
                                            key={opcao.chave}
                                            className="flex items-center justify-between border border-gray-300 bg-white/60 dark:border-zinc-700 dark:bg-[#131715] px-3 py-2 cursor-pointer"
                                        >
                                            <span className="flex items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    checked={selecao[opcao.chave]}
                                                    onChange={(e) =>
                                                        onChangeSelecao((atual) => ({
                                                            ...atual,
                                                            [opcao.chave]: e.target.checked,
                                                        }))
                                                    }
                                                    className="accent-black dark:accent-emerald-500"
                                                />
                                                <span className="font-medium text-gray-900 dark:text-zinc-100">
                                                    {opcao.titulo}
                                                </span>
                                            </span>
                                            <span className="font-mono text-gray-600 dark:text-zinc-400">
                                                {opcao.resumoTexto}
                                            </span>
                                        </label>
                                    ))}
                            </div>

                            <div className="space-y-1.5 border-t border-dashed border-gray-400 pt-3">
                                <p className="font-special text-xs uppercase text-gray-700">
                                    Modo de restauração:
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onChangeModo("mesclar")}
                                        className={`border p-2.5 text-left text-xs cursor-pointer transition-colors ${
                                            modoRestauracao === "mesclar"
                                                ? "border-gray-900 bg-white/80 font-bold dark:border-emerald-500 dark:bg-emerald-950/30"
                                                : "border-dashed border-gray-400 bg-white/40 dark:border-zinc-700 dark:bg-[#131715]"
                                        }`}
                                    >
                                        <span className="font-special uppercase block text-gray-900 dark:text-zinc-100">
                                            Mesclar
                                        </span>
                                        <span className="text-[11px] font-normal text-gray-600 dark:text-zinc-400">
                                            Mantém o que já existe e adiciona o backup.
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onChangeModo("substituir")}
                                        className={`border p-2.5 text-left text-xs cursor-pointer transition-colors ${
                                            modoRestauracao === "substituir"
                                                ? "border-red-700 bg-red-50/60 dark:border-red-500 dark:bg-red-950/40 font-bold"
                                                : "border-dashed border-gray-400 bg-white/40 dark:border-zinc-700 dark:bg-[#131715]"
                                        }`}
                                    >
                                        <span className="font-special uppercase block text-gray-900 dark:text-zinc-100">
                                            Substituir
                                        </span>
                                        <span className="text-[11px] font-normal text-gray-600 dark:text-zinc-400">
                                            Sobrescreve as seções marcadas pelo backup.
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <p className="text-xs text-gray-700">
                            Arquivo reconhecido no formato clássico de pacote multi-categoria
                            contendo <strong>{resumo.totalRegistros} registro(s)</strong> em{" "}
                            {resumo.totalArquivos} categoria(s). Deseja importar agora?
                        </p>
                    )}
                </div>

                <div className="flex justify-end gap-2 px-5 pb-5 pt-3 border-t border-dashed border-gray-400 shrink-0">
                    <Button variant="outline" size="sm" disabled={restaurando} onClick={onFechar}>
                        Cancelar
                    </Button>
                    <Button
                        size="sm"
                        disabled={restaurando}
                        onClick={onConfirmar}
                        className="uppercase"
                    >
                        {restaurando ? "Restaurando..." : "Confirmar"}
                    </Button>
                </div>
            </FolderDiv>
        </div>,
        document.body
    );
}
