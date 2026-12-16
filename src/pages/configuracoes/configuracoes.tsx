import { useMemo, useState } from "react";
import {
    Archive,
    FileJson,
    FileText,
    History,
    SlidersHorizontal,
    type LucideIcon,
} from "lucide-react";
import { useData } from "@/context/data-context";
import { Button } from "@/components/ui/button";
import PaperDiv from "@/components/ui/paper-div";
import { inspecionarBackupTexto, type ResumoBackup } from "@/lib/backup";
import { toast } from "@/stores/use-toast";
import PreferenciasSection from "./components/preferencias-section";
import JsonSection from "./components/json-section";
import SourcesSection from "./components/sources-section";
import BackupSection from "./components/backup-section";
import OverridesSection from "./components/overrides-section";

type AbaConfig = "preferencias" | "jsons" | "fontes" | "backup" | "overrides";

export default function Configuracoes() {
    const {
        poderes,
        rituais,
        equipamentos,
        origens,
        trilhas,
        regras,
        ameacas,
        fontes,
        temDadosEstaticos: tem_dados_estaticos,
        overrides,
        exclusoes,
    } = useData();

    const [aba_ativa, setAbaAtiva] = useState<AbaConfig>("preferencias");
    const [backup_pendente, setBackupPendente] = useState<ResumoBackup | null>(null);

    const is_publico = import.meta.env.VITE_MODO === "publico";

    const total_itens =
        poderes.length +
        rituais.length +
        equipamentos.length +
        origens.length +
        trilhas.length +
        regras.length +
        ameacas.length;

    const total_overrides_exclusoes = useMemo(() => {
        const ov = Object.values(overrides).reduce((acc, l) => acc + l.length, 0);
        const ex = Object.values(exclusoes).reduce((acc, l) => acc + l.length, 0);
        return ov + ex;
    }, [overrides, exclusoes]);

    const mostrar_aba_overrides =
        !is_publico || tem_dados_estaticos || total_overrides_exclusoes > 0;
    const aba_efetiva: AbaConfig =
        aba_ativa === "overrides" && !mostrar_aba_overrides ? "preferencias" : aba_ativa;

    const abas: { id: AbaConfig; label: string; icon: LucideIcon; badge?: number }[] = [
        { id: "preferencias", label: "Preferências", icon: SlidersHorizontal },
        { id: "jsons", label: "Dados JSON", icon: FileJson, badge: total_itens },
        { id: "fontes", label: "Fontes & PDFs", icon: FileText, badge: Object.keys(fontes).length },
        { id: "backup", label: "Backup & Limpeza", icon: Archive },
        ...(mostrar_aba_overrides
            ? [
                  {
                      id: "overrides" as const,
                      label: "Overrides",
                      icon: History,
                      badge: total_overrides_exclusoes,
                  },
              ]
            : []),
    ];

    const handleAbrirBackupExterno = async (file: File) => {
        const texto = await file.text();
        const resumo = inspecionarBackupTexto(texto);
        if (resumo.tipo === "invalido") {
            toast.erro(resumo.erro ?? "Arquivo de backup inválido.");
            return;
        }
        setBackupPendente(resumo);
        setAbaAtiva("backup");
    };

    return (
        <div className="space-y-6 mx-auto">
            <PaperDiv className="p-5! sm:p-6! space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div>
                        <h2 className="font-special text-2xl sm:text-3xl uppercase tracking-wider text-gray-900">
                            Configurações
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                            Gerencie preferências, dados locais, fontes de PDF e backups do navegador.
                        </p>
                    </div>
                </div>
            </PaperDiv>

            <div className="flex flex-wrap gap-2">
                {abas.map((aba) => {
                    const Icon = aba.icon;
                    const ativo = aba_efetiva === aba.id;
                    return (
                        <Button
                            key={aba.id}
                            onClick={() => setAbaAtiva(aba.id)}
                            variant={ativo ? "default" : "secondary"}
                            className="uppercase gap-1.5"
                        >
                            <Icon className="size-3.5" />
                            <span>{aba.label}</span>
                            {typeof aba.badge === "number" && aba.badge > 0 && (
                                <span
                                    className={
                                        ativo
                                            ? "ml-0.5 bg-white/20 dark:bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] leading-none"
                                            : "ml-0.5 bg-black/10 dark:bg-zinc-800 dark:text-zinc-200 px-1.5 py-0.5 font-mono text-[10px] leading-none"
                                    }
                                >
                                    {aba.badge}
                                </span>
                            )}
                        </Button>
                    );
                })}
            </div>

            {aba_efetiva === "preferencias" && <PreferenciasSection />}
            {aba_efetiva === "jsons" && (
                <JsonSection
                    onAbrirBackup={(file) => void handleAbrirBackupExterno(file)}
                />
            )}
            {aba_efetiva === "fontes" && <SourcesSection />}
            {aba_efetiva === "backup" && (
                <BackupSection
                    resumoExterno={backup_pendente}
                    onLimparResumoExterno={() => setBackupPendente(null)}
                />
            )}
            {aba_efetiva === "overrides" && <OverridesSection />}
        </div>
    );
}
