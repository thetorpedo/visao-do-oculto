import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import FolderDiv from "@/components/ui/folder-div";
import PaperDiv from "@/components/ui/paper-div";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/stores/use-toast";

export default function ToastContainer() {
    const toasts = useFeedback((s) => s.toasts);
    const fecharToast = useFeedback((s) => s.fecharToast);
    const confirm_dialog = useFeedback((s) => s.confirmDialog);
    const responderConfirmacao = useFeedback((s) => s.responderConfirmacao);

    useEffect(() => {
        if (!confirm_dialog) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                responderConfirmacao(false);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [confirm_dialog, responderConfirmacao]);

    if (typeof document === "undefined") return null;

    return createPortal(
        <>
            {toasts.length > 0 && (
                <div className="fixed top-4 right-4 z-90 flex flex-col gap-2.5 w-[min(23rem,calc(100vw-2rem))] pointer-events-none print:hidden">
                    {toasts.map((t) => (
                        <div
                            key={t.id}
                            className="pointer-events-auto animate-in slide-in-from-right fade-in duration-300 ease-out"
                        >
                            <FolderDiv className="p-2! sm:p-3! lg:p-4! rounded-md">
                                <div className="flex items-center justify-between gap-2.5 text-sm">
                                    <div className="flex items-center gap-2 min-w-0">
                                        {t.tipo === "sucesso" ? (
                                            <CheckCircle2 className="size-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                                        ) : t.tipo === "erro" ? (
                                            <AlertTriangle className="size-4 text-red-700 dark:text-red-400 shrink-0" />
                                        ) : (
                                            <Info className="size-4 text-gray-700 dark:text-zinc-300 shrink-0" />
                                        )}
                                        <span className="font-special text-gray-900 dark:text-zinc-100 leading-snug">
                                            {t.texto}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => fecharToast(t.id)}
                                        className="text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer shrink-0 p-0.5"
                                        aria-label="Fechar notificação"
                                    >
                                        <X className="size-3.5" />
                                    </button>
                                </div>
                            </FolderDiv>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal de Confirmação no estilo FolderDiv + PaperDiv */}
            {confirm_dialog && (
                <div className="fixed inset-0 z-90 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
                    <div
                        className="absolute inset-0"
                        onClick={() => responderConfirmacao(false)}
                    />
                    <FolderDiv className="relative w-full max-w-md animate-in fade-in zoom-in-95 duration-150">
                        <PaperDiv className="space-y-4">
                            <div className="flex items-start justify-between gap-2 border-b border-dashed border-gray-400 pb-2.5">
                                <h3 className="font-special text-lg uppercase text-gray-900">
                                    {confirm_dialog.titulo}
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => responderConfirmacao(false)}
                                    className="text-gray-500 hover:text-gray-900 cursor-pointer"
                                    aria-label="Fechar"
                                >
                                    <X className="size-4" />
                                </button>
                            </div>

                            <p className="text-sm text-gray-700 leading-relaxed">
                                {confirm_dialog.mensagem}
                            </p>

                            <div className="flex justify-end gap-2 pt-2 border-t border-dashed border-gray-400">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => responderConfirmacao(false)}
                                >
                                    {confirm_dialog.textoCancelar ?? "Cancelar"}
                                </Button>
                                <Button
                                    type="button"
                                    variant={confirm_dialog.variante ?? "default"}
                                    size="sm"
                                    onClick={() => responderConfirmacao(true)}
                                    className="uppercase"
                                >
                                    {confirm_dialog.textoConfirmar ?? "Confirmar"}
                                </Button>
                            </div>
                        </PaperDiv>
                    </FolderDiv>
                </div>
            )}
        </>,
        document.body
    );
}
