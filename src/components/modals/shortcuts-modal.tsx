import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Keyboard, X } from "lucide-react";
import FolderDiv from "@/components/ui/folder-div";
import PaperDiv from "@/components/ui/paper-div";
import { Button } from "@/components/ui/button";
import { useUI } from "@/context/ui-context";

interface AtalhoItem {
    teclas: string[];
    descricao: string;
}

const ATALHOS_ABAS: { tecla: string; rota: string; label: string }[] = [
    { tecla: "1", rota: "/", label: "Início" },
    { tecla: "2", rota: "/origens", label: "Origens" },
    { tecla: "3", rota: "/poderes", label: "Poderes" },
    { tecla: "4", rota: "/trilhas", label: "Trilhas" },
    { tecla: "5", rota: "/equipamentos", label: "Equipamentos" },
    { tecla: "6", rota: "/rituais", label: "Rituais" },
    { tecla: "7", rota: "/regras", label: "Regras" },
    { tecla: "8", rota: "/ameacas", label: "Ameaças" },
];

const ATALHOS_FERRAMENTAS: AtalhoItem[] = [
    { teclas: ["Ctrl", "K"], descricao: "Abrir / fechar Busca Global" },
    { teclas: ["Alt", "M"], descricao: "Ir para o Escudo do Mestre" },
    { teclas: ["Alt", "C"], descricao: "Ir para Coleções" },
    { teclas: ["Alt", "F"], descricao: "Ir para Fontes" },
    { teclas: ["Alt", ","], descricao: "Ir para Configurações" },
    { teclas: ["Alt", "T"], descricao: "Alternar Tema (Claro / Estrangeiro)" },
    { teclas: ["?"], descricao: "Abrir / fechar este guia de atalhos" },
    { teclas: ["Esc"], descricao: "Fechar modal ou popover aberto" },
];

const DICAS_RAPIDAS: AtalhoItem[] = [
    { teclas: ["←", "→"], descricao: "Folhear páginas no leitor de PDF" },
    { teclas: ["+", "-", "0"], descricao: "Controlar e resetar zoom no leitor de PDF" },
    { teclas: ["Shift", "Clique"], descricao: "Ajustar ±5 em Iniciativa e PV no Escudo (ou clique direito)" },
    { teclas: ["Ctrl", "Enter"], descricao: "Salvar Nota de Mesa durante a edição" },
];

function estaEmCampoEditavel(alvo: EventTarget | null): boolean {
    if (!(alvo instanceof HTMLElement)) return false;
    const tag = alvo.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || alvo.isContentEditable;
}

function TeclasBadge({ teclas }: { teclas: string[] }) {
    return (
        <div className="flex items-center gap-1 shrink-0">
            {teclas.map((t, idx) => (
                <span key={`${t}-${idx}`} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-[10px] text-gray-500">+</span>}
                    <kbd className="border border-gray-600 bg-white/80 dark:bg-[#121514] dark:border-zinc-600 px-1.5 py-0.5 font-mono text-[11px] font-bold text-gray-900 dark:text-emerald-300 shadow-2xs">
                        {t}
                    </kbd>
                </span>
            ))}
        </div>
    );
}

export default function ShortcutsModal() {
    const [aberto, setAberto] = useState(false);
    const navigate = useNavigate();
    const { toggleTema } = useUI();

    useEffect(() => {
        const abrirExterno = () => setAberto(true);

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setAberto(false);
                return;
            }

            if (estaEmCampoEditavel(e.target)) return;

            // "?" abre/fecha guia de atalhos
            if (e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                setAberto((prev) => !prev);
                return;
            }

            // Atalhos Alt + número / letra
            if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                const aba_por_numero = ATALHOS_ABAS.find((a) => a.tecla === e.key);
                if (aba_por_numero) {
                    e.preventDefault();
                    setAberto(false);
                    navigate(aba_por_numero.rota);
                    return;
                }

                const tecla = e.key.toLowerCase();
                if (tecla === "m") {
                    e.preventDefault();
                    setAberto(false);
                    navigate("/escudo");
                } else if (tecla === "c") {
                    e.preventDefault();
                    setAberto(false);
                    navigate("/colecoes");
                } else if (tecla === "f") {
                    e.preventDefault();
                    setAberto(false);
                    navigate("/fontes");
                } else if (tecla === ",") {
                    e.preventDefault();
                    setAberto(false);
                    navigate("/configuracoes");
                } else if (tecla === "t") {
                    e.preventDefault();
                    toggleTema();
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("open-shortcuts-modal", abrirExterno);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("open-shortcuts-modal", abrirExterno);
        };
    }, [navigate, toggleTema]);

    if (typeof document === "undefined" || !aberto) return null;

    return createPortal(
        <div className="fixed inset-0 z-80 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4">
            <div className="absolute inset-0" onClick={() => setAberto(false)} />

            <FolderDiv className="relative max-h-[88dvh] w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="mb-3 flex shrink-0 items-center justify-between gap-2 border-b-2 border-dashed border-black/40 pb-2">
                    <h3 className="font-special text-lg sm:text-xl uppercase text-gray-900 flex items-center gap-2">
                        <Keyboard className="size-5" />
                        Atalhos de Teclado
                    </h3>
                    <Button size="xs" onClick={() => setAberto(false)} className="uppercase gap-1">
                        Fechar
                        <X className="size-3.5" />
                    </Button>
                </div>

                <div className="min-h-0 flex-auto overflow-y-auto scrollbar-thin space-y-4 pr-1">
                    {/* Abas */}
                    <PaperDiv className="p-3.5!">
                        <h4 className="font-special text-xs uppercase tracking-wider text-gray-600 mb-2">
                            Abas Principais
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
                            {ATALHOS_ABAS.map((aba) => (
                                <div
                                    key={aba.tecla}
                                    className="flex items-center justify-between gap-2 border-b border-dashed border-gray-300 py-1 text-xs"
                                >
                                    <span className="font-medium text-gray-800">{aba.label}</span>
                                    <TeclasBadge teclas={["Alt", aba.tecla]} />
                                </div>
                            ))}
                        </div>
                    </PaperDiv>

                    {/* Ferramentas */}
                    <PaperDiv className="p-3.5!">
                        <h4 className="font-special text-xs uppercase tracking-wider text-gray-600 mb-2">
                            Ferramentas & Painéis
                        </h4>
                        <div className="space-y-1.5">
                            {ATALHOS_FERRAMENTAS.map((item) => (
                                <div
                                    key={item.descricao}
                                    className="flex items-center justify-between gap-3 border-b border-dashed border-gray-300 py-1 text-xs last:border-none"
                                >
                                    <span className="font-medium text-gray-800">{item.descricao}</span>
                                    <TeclasBadge teclas={item.teclas} />
                                </div>
                            ))}
                        </div>
                    </PaperDiv>

                    {/* Dicas rápidas */}
                    <PaperDiv className="p-3.5!">
                        <h4 className="font-special text-xs uppercase tracking-wider text-gray-600 mb-2">
                            PDF, Escudo & Notas
                        </h4>
                        <div className="space-y-1.5">
                            {DICAS_RAPIDAS.map((item) => (
                                <div
                                    key={item.descricao}
                                    className="flex items-center justify-between gap-3 border-b border-dashed border-gray-300 py-1 text-xs last:border-none"
                                >
                                    <span className="font-medium text-gray-800">{item.descricao}</span>
                                    <TeclasBadge teclas={item.teclas} />
                                </div>
                            ))}
                        </div>
                    </PaperDiv>
                </div>
            </FolderDiv>
        </div>,
        document.body
    );
}
