import { useEffect, useRef, useState } from "react";
import { useUI } from "@/context/ui-context";

const FRAME_INTERVAL_MS = 60;
const SIGIL_CHARS = "abcdefghijklmnopqrstuvwxy";
const FONT_SIZE = 28;

function verificarAtivo(): boolean {
    if (typeof window === "undefined") return false;
    const is_desktop = window.matchMedia("(min-width: 1024px)").matches;
    const prefere_menos_movimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return is_desktop && !prefere_menos_movimento;
}

export default function SigilRain() {
    const canvas_ref = useRef<HTMLCanvasElement>(null);
    const { tema } = useUI();
    const is_estrangeiro = tema === "estrangeiro";
    const [ativo, setAtivo] = useState<boolean>(verificarAtivo);

    useEffect(() => {
        const mq_desktop = window.matchMedia("(min-width: 1024px)");
        const mq_motion = window.matchMedia("(prefers-reduced-motion: reduce)");

        const atualizar = () => setAtivo(mq_desktop.matches && !mq_motion.matches);

        mq_desktop.addEventListener("change", atualizar);
        mq_motion.addEventListener("change", atualizar);
        return () => {
            mq_desktop.removeEventListener("change", atualizar);
            mq_motion.removeEventListener("change", atualizar);
        };
    }, []);

    useEffect(() => {
        if (!ativo) return;

        const canvas = canvas_ref.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const criarDrops = (w: number, h: number) =>
            Array(Math.max(1, Math.floor(w / FONT_SIZE)))
                .fill(0)
                .map(() => Math.floor(Math.random() * (h / FONT_SIZE)));

        let drops = criarDrops(width, height);

        ctx.clearRect(0, 0, width, height);

        const font_family = is_estrangeiro
            ? "'estrangeiro', monospace"
            : "'sigilos_do_outro_ladoregular', monospace";

        let raf_id = 0;
        let ultimo_frame = 0;

        const draw = (agora: number) => {
            raf_id = requestAnimationFrame(draw);
            if (document.hidden || agora - ultimo_frame < FRAME_INTERVAL_MS) return;
            ultimo_frame = agora;

            ctx.globalCompositeOperation = "destination-out";
            ctx.shadowBlur = 0;
            ctx.shadowColor = "transparent";
            ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
            ctx.fillRect(0, 0, width, height);

            ctx.globalCompositeOperation = "source-over";

            ctx.font = `${FONT_SIZE}px ${font_family}`;

            for (let i = 0; i < drops.length; i++) {
                const char = SIGIL_CHARS[Math.floor(Math.random() * SIGIL_CHARS.length)];
                const pos_x = i * FONT_SIZE;
                const pos_y = drops[i] * FONT_SIZE;

                ctx.shadowBlur = 20;
                ctx.shadowColor = is_estrangeiro ? "#22c55e" : "#fde047";
                ctx.fillStyle = is_estrangeiro
                    ? "rgba(74, 222, 128, 0.9)"
                    : "rgba(253, 224, 71, 0.9)";
                ctx.fillText(char, pos_x, pos_y);

                ctx.shadowBlur = 1;
                ctx.fillStyle = is_estrangeiro ? "#dcfce7" : "#fef3c6";
                ctx.fillText(char, pos_x, pos_y);

                if (pos_y > height && Math.random() > 0.98) {
                    drops[i] = 0;
                }
                drops[i]++;
            }
        };

        raf_id = requestAnimationFrame(draw);

        const handleResize = () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
            drops = criarDrops(width, height);
        };

        window.addEventListener("resize", handleResize);
        return () => {
            cancelAnimationFrame(raf_id);
            window.removeEventListener("resize", handleResize);
        };
    }, [ativo, is_estrangeiro]);

    if (!ativo) return null;

    return (
        <canvas
            ref={canvas_ref}
            className="fixed inset-0 z-0 hidden lg:block opacity-60 pointer-events-none"
        />
    );
}
