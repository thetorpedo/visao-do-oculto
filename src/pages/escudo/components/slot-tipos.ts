import {
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    BookOpen,
    Dices,
    FileText,
    ListChevronsUpDown,
    type LucideIcon,
} from "lucide-react";
import type { DirecaoMesclagem, TipoEspecial } from "@/hooks/use-escudo";

export interface InfoEspecial {
    tipo: TipoEspecial;
    rotulo: string;
    descricao: string;
    icone: LucideIcon;
}

export const ESPECIAIS: InfoEspecial[] = [
    {
        tipo: "iniciativa",
        rotulo: "Iniciativa",
        descricao: "Tracker de iniciativa e pontos de vida",
        icone: ListChevronsUpDown,
    },
    {
        tipo: "dados",
        rotulo: "Dados",
        descricao: "Rolador de dados customizado",
        icone: Dices,
    },
    {
        tipo: "condicoes",
        rotulo: "Condições",
        descricao: "Glossário rápido de condições",
        icone: BookOpen,
    },
    {
        tipo: "anotacoes",
        rotulo: "Anotações",
        descricao: "Bloco de anotações com exportação para .txt",
        icone: FileText,
    },
];

export const ICONE_DIRECAO_MESCLAGEM: Record<DirecaoMesclagem, LucideIcon> = {
    baixo: ArrowDown,
    direita: ArrowRight,
    cima: ArrowUp,
    esquerda: ArrowLeft,
};
