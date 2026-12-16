import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ExternalLink, Shield, X } from "lucide-react";
import FolderDiv from "@/components/ui/folder-div";
import { Button } from "@/components/ui/button";
import { useData, type Categoria } from "@/context/data-context";
import { useUiModals } from "@/stores/use-ui-modals";
import {
    carregarEstadoEscudo,
    fixarRegistroNoEscudo,
    type ConteudoAba,
    type EstadoEscudo,
} from "@/lib/escudo-storage";
import { ESPECIAIS } from "@/pages/escudo/components/slot-tipos";
import { toast } from "@/stores/use-toast";
import { cn } from "@/lib/utils";

const COL_START: Record<number, string> = {
    0: "col-start-1",
    1: "col-start-2",
    2: "col-start-3",
};
const COL_SPAN: Record<number, string> = {
    1: "col-span-1",
    2: "col-span-2",
    3: "col-span-3",
};
const ROW_START: Record<number, string> = {
    0: "row-start-1",
    1: "row-start-2",
};
const ROW_SPAN: Record<number, string> = {
    1: "row-span-1",
    2: "row-span-2",
};

function PinEscudoModalInner({
    categoria,
    itemId,
    nome,
    onClose,
}: {
    categoria: Categoria;
    itemId: string;
    nome: string;
    onClose: () => void;
}) {
    const data = useData();
    const navigate = useNavigate();

    const [estado, setEstado] = useState<EstadoEscudo>(() => carregarEstadoEscudo());
    const [painel_id, setPainelId] = useState<string>(() => estado.ativoId);
    const [fixado_info, setFixadoInfo] = useState<{ painelNome: string; jaExistia: boolean } | null>(
        null
    );

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    const painel_atual = estado.paineis.find((p) => p.id === painel_id) ?? estado.paineis[0];

    const nomeConteudoAba = (conteudo: ConteudoAba): string => {
        if (conteudo.tipo === "registro") {
            const lista = data[conteudo.categoria] as { id: string; nome: string }[];
            return lista.find((i) => i.id === conteudo.itemId)?.nome ?? "Registro";
        }
        if (conteudo.tipo === "anotacoes") {
            const d = conteudo.dados as { titulo?: string } | undefined;
            return d?.titulo?.trim() || "Anotações";
        }
        return ESPECIAIS.find((e) => e.tipo === conteudo.tipo)?.rotulo ?? "Widget";
    };

    const handleSelecionarSlot = (slotId: string) => {
        if (!painel_atual) return;
        const { estado: proximo, jaExistia } = fixarRegistroNoEscudo(
            painel_atual.id,
            slotId,
            categoria,
            itemId
        );
        setEstado(proximo);
        setFixadoInfo({ painelNome: painel_atual.nome, jaExistia });
        if (jaExistia) {
            toast.info(`"${nome}" já estava neste slot e foi colocado em foco.`);
        } else {
            toast.sucesso(`"${nome}" fixado na mesa "${painel_atual.nome}".`);
        }
    };

    return (
        <div className="fixed inset-0 z-80 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="absolute inset-0" onClick={onClose} />

            <FolderDiv className="relative w-full max-w-xl max-h-[90dvh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="min-h-0 flex-auto overflow-y-auto p-5 sm:p-6 space-y-4">
                    {/* Cabeçalho */}
                    <div className="flex items-start justify-between gap-2 border-b border-dashed border-gray-400 pb-3">
                        <div className="min-w-0">
                            <h3 className="font-special text-lg uppercase text-gray-900 flex items-center gap-2">
                                <Shield className="size-4 shrink-0" />
                                Fixar no Escudo do Mestre
                            </h3>
                            <p className="text-xs text-gray-600 truncate mt-0.5">
                                Registro: <strong className="text-gray-900">{nome}</strong>
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1 text-gray-500 hover:text-gray-900 cursor-pointer"
                            title="Fechar (Esc)"
                        >
                            <X className="size-4" />
                        </button>
                    </div>

                    {fixado_info ? (
                        <div className="space-y-4 py-2">
                            <div className="flex items-center gap-2.5 border border-emerald-600/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 text-xs text-emerald-900 dark:text-emerald-300">
                                <CheckCircle2 className="size-5 shrink-0" />
                                <span>
                                    {fixado_info.jaExistia
                                        ? `"${nome}" já estava nesse slot da mesa "${fixado_info.painelNome}" e foi colocado em foco.`
                                        : `"${nome}" foi fixado na mesa "${fixado_info.painelNome}".`}
                                </span>
                            </div>

                            <div className="flex justify-end gap-2">
                                <Button variant="outline" size="sm" onClick={onClose}>
                                    Continuar aqui
                                </Button>
                                <Button
                                    size="sm"
                                    className="uppercase gap-1.5"
                                    onClick={() => {
                                        onClose();
                                        navigate("/escudo");
                                    }}
                                >
                                    Abrir Escudo
                                    <ExternalLink className="size-3.5" />
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Seletor de Mesa */}
                            <div>
                                <p className="font-special text-xs uppercase text-gray-600 mb-1.5">
                                    1. Escolha a mesa:
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {estado.paineis.map((p) => (
                                        <Button
                                            key={p.id}
                                            type="button"
                                            size="xs"
                                            variant={p.id === painel_atual?.id ? "default" : "outline"}
                                            onClick={() => setPainelId(p.id)}
                                            className="uppercase"
                                        >
                                            {p.nome}
                                        </Button>
                                    ))}
                                </div>
                            </div>

                            {/* Mini-grid 3x2 */}
                            {painel_atual && (
                                <div>
                                    <p className="font-special text-xs uppercase text-gray-600 mb-1.5">
                                        2. Clique no slot onde deseja abrir a aba:
                                    </p>

                                    <div className="grid grid-cols-3 grid-rows-2 gap-2 h-48 bg-black/10 dark:bg-black/30 p-2 border border-dashed border-gray-500">
                                        {painel_atual.slots.map((slot) => {
                                            const abas = slot.conteudo?.abas ?? [];
                                            const vazio = abas.length === 0;
                                            return (
                                                <button
                                                    key={slot.id}
                                                    type="button"
                                                    onClick={() => handleSelecionarSlot(slot.id)}
                                                    className={cn(
                                                        "flex flex-col items-center justify-center p-2 text-center border transition-all cursor-pointer overflow-hidden",
                                                        COL_START[slot.col],
                                                        COL_SPAN[slot.colSpan],
                                                        ROW_START[slot.row],
                                                        ROW_SPAN[slot.rowSpan],
                                                        vazio
                                                            ? "border-dashed border-gray-500 bg-white/55 hover:border-solid hover:border-gray-900 hover:bg-white dark:bg-[#161a18] dark:hover:bg-[#1e2421] dark:hover:border-emerald-400"
                                                            : "border-gray-700 bg-white/85 hover:border-emerald-700 hover:bg-emerald-50/40 dark:bg-[#1e2421] dark:hover:bg-[#252d29] dark:hover:border-emerald-400"
                                                    )}
                                                >
                                                    {vazio ? (
                                                        <span className="font-special text-xs uppercase text-gray-500">
                                                            Slot livre
                                                        </span>
                                                    ) : (
                                                        <>
                                                            <span className="font-special text-xs font-bold text-gray-900 truncate max-w-full">
                                                                {nomeConteudoAba(abas[0].conteudo)}
                                                            </span>
                                                            <span className="text-[10px] text-gray-600 mt-0.5">
                                                                {abas.length === 1
                                                                    ? "+ adicionar como 2ª aba"
                                                                    : `${abas.length} abas • + nova aba`}
                                                            </span>
                                                        </>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </FolderDiv>
        </div>
    );
}

export default function PinEscudoModal() {
    const pin_escudo = useUiModals((s) => s.pinEscudo);
    const fecharPinEscudo = useUiModals((s) => s.fecharPinEscudo);

    if (typeof document === "undefined" || !pin_escudo.isOpen || !pin_escudo.categoria) {
        return null;
    }

    return createPortal(
        <PinEscudoModalInner
            key={`${pin_escudo.categoria}:${pin_escudo.itemId}`}
            categoria={pin_escudo.categoria}
            itemId={pin_escudo.itemId}
            nome={pin_escudo.nome}
            onClose={fecharPinEscudo}
        />,
        document.body
    );
}
