import { create } from "zustand";

export type TipoToast = "sucesso" | "erro" | "info";

export interface ToastItem {
    id: string;
    tipo: TipoToast;
    texto: string;
}

export interface ConfirmDialogOptions {
    titulo: string;
    mensagem: string;
    textoConfirmar?: string;
    textoCancelar?: string;
    variante?: "default" | "destructive";
}

interface ConfirmDialogState extends ConfirmDialogOptions {
    resolver: (confirmado: boolean) => void;
}

interface FeedbackState {
    toasts: ToastItem[];
    confirmDialog: ConfirmDialogState | null;

    mostrarToast: (texto: string, tipo?: TipoToast, duracaoMs?: number) => void;
    fecharToast: (id: string) => void;
    abrirConfirmacao: (opcoes: ConfirmDialogOptions) => Promise<boolean>;
    responderConfirmacao: (confirmado: boolean) => void;
}

const TIMERS_TOAST = new Map<string, ReturnType<typeof setTimeout>>();

export const useFeedback = create<FeedbackState>((set, get) => ({
    toasts: [],
    confirmDialog: null,

    mostrarToast: (texto, tipo = "sucesso", duracaoMs = 2800) => {
        const id = crypto.randomUUID();
        set((state) => {
            const mantidos = state.toasts.slice(-3);
            if (state.toasts.length > mantidos.length) {
                const mantidos_ids = new Set(mantidos.map((item) => item.id));
                for (const item of state.toasts) {
                    if (!mantidos_ids.has(item.id)) {
                        const timer_evictado = TIMERS_TOAST.get(item.id);
                        if (timer_evictado) {
                            clearTimeout(timer_evictado);
                            TIMERS_TOAST.delete(item.id);
                        }
                    }
                }
            }
            return { toasts: [...mantidos, { id, tipo, texto }] };
        });

        const timer = setTimeout(() => {
            TIMERS_TOAST.delete(id);
            get().fecharToast(id);
        }, duracaoMs);
        TIMERS_TOAST.set(id, timer);
    },

    fecharToast: (id) => {
        const timer = TIMERS_TOAST.get(id);
        if (timer) {
            clearTimeout(timer);
            TIMERS_TOAST.delete(id);
        }
        set((state) => ({
            toasts: state.toasts.filter((item) => item.id !== id),
        }));
    },

    abrirConfirmacao: (opcoes) => {
        const anterior = get().confirmDialog;
        if (anterior) anterior.resolver(false);

        return new Promise<boolean>((resolve) => {
            set({
                confirmDialog: {
                    ...opcoes,
                    resolver: resolve,
                },
            });
        });
    },

    responderConfirmacao: (confirmado) => {
        const atual = get().confirmDialog;
        if (!atual) return;
        set({ confirmDialog: null });
        atual.resolver(confirmado);
    },
}));

export const toast = {
    sucesso: (texto: string) => useFeedback.getState().mostrarToast(texto, "sucesso"),
    erro: (texto: string) => useFeedback.getState().mostrarToast(texto, "erro", 4000),
    info: (texto: string) => useFeedback.getState().mostrarToast(texto, "info"),
};

export const confirmarAcao = (opcoes: ConfirmDialogOptions): Promise<boolean> =>
    useFeedback.getState().abrirConfirmacao(opcoes);
