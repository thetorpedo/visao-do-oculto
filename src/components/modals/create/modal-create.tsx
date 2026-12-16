import { Fragment, useDeferredValue, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, Save, Plus, Trash2, RotateCcw, Eye, EyeOff } from "lucide-react";
import { useData, type Categoria } from "@/context/data-context";
import { useUI } from "@/context/ui-context";
import { confirmarAcao, toast } from "@/stores/use-toast";
import ComboBox, { ComboBoxCsv } from "./combo-box";
import { Button } from "@/components/ui/button";
import ItemCard from "@/components/ui/item-card";
import ThreatSheet from "@/components/ui/threat-sheet";
import PaperDiv from "@/components/ui/paper-div";
import MarkdownRenderer from "@/components/ui/markdown-renderer";
import Source from "@/components/ui/source";
import { parsePaginaParaLeitor } from "@/lib/categorias";
import { BADGE_CLASS, estiloBadgeTipo } from "@/utils/badge-utils";
import { useFormOptions } from "@/hooks/use-form-options";
import { Secao, Campo, INPUT_CLS, TEXTAREA_CLS } from "./form-layout";
import {
    itemParaForm,
    estadoInicial,
    type Aprimoramento,
    type PericiaForm,
    type BlocoForm,
    type FormState,
    montarPayload,
} from "./utils/form-utils";
import type { Ameaca, Regra } from "@/lib/schemas";
import MarkdownEditor from "./markdown-editor";

const RASCUNHOS_MODAL = new Map<string, FormState>();

export default function ModalCriarRegistro({
    categoria,
    itemInicial,
    onClose,
}: {
    categoria: Categoria;
    itemInicial?: Record<string, unknown> | null;
    onClose: () => void;
}) {
    const { salvarRegistro, removerRegistro, fontesIndex } = useData();
    const { abrirLeitor } = useUI();
    const { opcoes, opcoesArma } = useFormOptions(categoria);

    const id_inicial = typeof itemInicial?.id === "string" ? itemInicial.id : undefined;
    const chave_rascunho = `${categoria}:${id_inicial ?? "novo"}`;

    const [erro, setErro] = useState("");
    const [salvando, setSalvando] = useState(false);
    const [excluindo, setExcluindo] = useState(false);
    const [mostrar_preview, setMostrarPreview] = useState(true);
    const [form_data, setFormData] = useState<FormState>(() => {
        const salvo = RASCUNHOS_MODAL.get(chave_rascunho);
        if (salvo) return salvo;
        return itemInicial ? itemParaForm(categoria, itemInicial) : estadoInicial(categoria);
    });

    const form_data_diferido = useDeferredValue(form_data);

    const preview_item = useMemo<Record<string, unknown> | null>(() => {
        try {
            return {
                ...montarPayload(categoria, form_data_diferido),
                id: form_data_diferido.id ?? "preview",
            };
        } catch {
            return null;
        }
    }, [categoria, form_data_diferido]);

    useEffect(() => {
        RASCUNHOS_MODAL.set(chave_rascunho, form_data);
    }, [chave_rascunho, form_data]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !e.defaultPrevented) {
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    const handleResetar = () => {
        const estado_padrao = itemInicial ? itemParaForm(categoria, itemInicial) : estadoInicial(categoria);
        RASCUNHOS_MODAL.delete(chave_rascunho);
        setFormData(estado_padrao);
        setErro("");
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target as HTMLInputElement;
        const val = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
        setFormData((prev) => ({ ...prev, [name]: val }));
    };

    const handleComboChange = (name: string, value: string) => {
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const addAprimoramento = () => {
        setFormData((prev) => ({
            ...prev,
            aprimoramentos: [...prev.aprimoramentos, { nome: "", custo: "", descricao: "" }],
        }));
    };

    const removeAprimoramento = (idx: number) => {
        setFormData((prev) => ({
            ...prev,
            aprimoramentos: prev.aprimoramentos.filter((_, i) => i !== idx),
        }));
    };

    const changeAprimoramento = (idx: number, campo: keyof Aprimoramento, valor: string) => {
        setFormData((prev) => ({
            ...prev,
            aprimoramentos: prev.aprimoramentos.map((a, i) => i === idx ? { ...a, [campo]: valor } : a),
        }));
    };

    const addPericia = () => {
        setFormData((prev) => ({
            ...prev,
            pericias: [...(Array.isArray(prev.pericias) ? prev.pericias : []), { nome: "", valor: "" }],
        }));
    };

    const removePericia = (idx: number) => {
        setFormData((prev) => ({
            ...prev,
            pericias: (Array.isArray(prev.pericias) ? prev.pericias : []).filter((_, i) => i !== idx),
        }));
    };

    const changePericia = (idx: number, campo: keyof PericiaForm, valor: string) => {
        setFormData((prev) => ({
            ...prev,
            pericias: (Array.isArray(prev.pericias) ? prev.pericias : []).map((p, i) => (i === idx ? { ...p, [campo]: valor } : p)),
        }));
    };

    const addBloco = () => {
        setFormData((prev) => ({
            ...prev,
            blocos: [
                ...(prev.blocos ?? []),
                { secao: "caracteristicas", acao: "", titulo: "", tags: "", descricao: "" },
            ],
        }));
    };

    const removeBloco = (idx: number) => {
        setFormData((prev) => ({
            ...prev,
            blocos: prev.blocos.filter((_, i) => i !== idx),
        }));
    };

    const changeBloco = (idx: number, campo: keyof BlocoForm, valor: string) => {
        setFormData((prev) => ({
            ...prev,
            blocos: prev.blocos.map((b, i) => (i === idx ? { ...b, [campo]: valor } : b)),
        }));
    };

    const handleSalvar = async () => {
        if (salvando) return;
        try {
            setErro("");
            setSalvando(true);
            const payload = montarPayload(categoria, form_data);
            await salvarRegistro(categoria, payload);
            RASCUNHOS_MODAL.delete(chave_rascunho);
            toast.sucesso(itemInicial ? "Registro atualizado." : "Registro criado com sucesso.");
            onClose();
        } catch (e: unknown) {
            setErro(e instanceof Error ? e.message : "Erro ao salvar registro.");
        } finally {
            setSalvando(false);
        }
    };

    const handleExcluir = async () => {
        if (!id_inicial) return;
        try {
            setErro("");
            setExcluindo(true);
            await removerRegistro(categoria, id_inicial);
            RASCUNHOS_MODAL.delete(chave_rascunho);
            toast.info("Registro excluído.");
            onClose();
        } catch (e: unknown) {
            setErro(e instanceof Error ? e.message : "Erro ao excluir registro.");
        } finally {
            setExcluindo(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4" onClick={onClose}>
            <div
                className={`flex w-full max-w-4xl ${mostrar_preview ? "lg:max-w-7xl" : ""} h-[92dvh] sm:h-[90vh] gap-5 items-stretch transition-all`}
                onClick={e => e.stopPropagation()}
            >
                <div className="relative bg-[#837156] dark:bg-[#141716] bg-[url(/assets/folder.jpg)] dark:bg-none dark:border dark:border-zinc-800 bg-blend-overlay bg-size-[30%] p-2 sm:p-6 lg:p-6 shadow-2xl/90 rounded-lg dark:rounded-none! h-full w-full lg:flex-[1.15] min-w-0">
                    <div className="relative h-full">
                    <div className="relative flex flex-col justify-between z-10 w-full p-3 sm:p-5 h-full shadow-lg bg-[linear-gradient(rgba(249,249,249,0.5),rgba(249,249,249,0.5)),url(/assets/paper.png)] dark:bg-[#1e2220] dark:bg-none bg-repeat bg-size-[30%] border border-gray-300 dark:border-zinc-700/80 dark:text-zinc-100">
                        <div className="flex items-center justify-between p-2.5 sm:p-3 border-b-2 border-dashed border-gray-400">
                            <h3 className="text-base sm:text-xl font-special text-gray-900 uppercase tracking-wider truncate pr-2">
                                {itemInicial ? "Editar Registro" : "Criar Novo Registro"} - {categoria}
                            </h3>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setMostrarPreview((v) => !v)}
                                    className="hidden lg:inline-flex items-center gap-1.5 border border-black/40 dark:border-zinc-600 bg-black/5 dark:bg-zinc-800 px-2 py-0.5 font-special text-xs uppercase tracking-wider text-black/80 dark:text-zinc-200 transition-colors hover:bg-black/10 dark:hover:border-emerald-500/60 cursor-pointer"
                                    title={mostrar_preview ? "Ocultar pré-visualização" : "Mostrar pré-visualização"}
                                >
                                    {mostrar_preview ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                    <span>{mostrar_preview ? "Ocultar preview" : "Preview"}</span>
                                </button>
                                <button
                                    type="button"
                                    aria-label="Fechar modal"
                                    onClick={onClose}
                                    className="text-black hover:text-red-700 dark:text-zinc-300 dark:hover:text-red-400 cursor-pointer shrink-0"
                                >
                                    <X className="size-5" />
                                </button>
                            </div>
                        </div>

                        <div className="p-2.5 sm:p-5 overflow-y-auto flex-1 min-h-0 space-y-5 custom-scrollbar">
                            {erro && (
                                <div className="p-3 bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-200 border-l-4 border-red-800 dark:border-red-500 text-sm font-bold whitespace-pre-wrap">
                                    {erro}
                                </div>
                            )}

                            <Secao titulo="Identificação">
                                <div className="col-span-2 md:col-span-3">
                                    <Campo label="Nome *">
                                        <input name="nome" value={form_data.nome} onChange={handleChange} className={`${INPUT_CLS} font-special text-base`} />
                                    </Campo>
                                </div>
                                {categoria !== "ameacas" && (
                                    <div className="col-span-2 md:col-span-3">
                                        <Campo label={categoria === "origens" ? "Descrição *" : "Descrição (Suporta Markdown) *"}>
                                            <MarkdownEditor
                                                value={form_data.descricao}
                                                onChange={(value) => handleComboChange("descricao", value)}
                                                rows={8}
                                            />
                                        </Campo>
                                    </div>
                                )}

                                {categoria === "ameacas" && (
                                    <>
                                        <Campo label="VD *">
                                            <input type="number" name="vd" value={form_data.vd} onChange={handleChange} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Tipo *">
                                            <ComboBox name="tipo" value={form_data.tipo} onChange={handleComboChange} opcoes={opcoes.tipo ?? []} className={INPUT_CLS} placeholder="Ex: Criatura, Pessoa" />
                                        </Campo>
                                        <Campo label="Tamanho *">
                                            <ComboBox name="tamanho" value={form_data.tamanho} onChange={handleComboChange} opcoes={opcoes.tamanho ?? []} className={INPUT_CLS} placeholder="Ex: Médio, Grande" />
                                        </Campo>
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Elementos Principais (separados por vírgula)">
                                                <ComboBoxCsv name="elementos" value={form_data.elementos} onChange={handleComboChange} opcoes={opcoes.elemento ?? []} className={INPUT_CLS} placeholder="Ex: Sangue, Morte" />
                                            </Campo>
                                        </div>
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Elementos Secundários (separados por vírgula)">
                                                <ComboBoxCsv name="elementosSecundarios" value={form_data.elementosSecundarios} onChange={handleComboChange} opcoes={opcoes.elemento ?? []} className={INPUT_CLS} placeholder="Ex: Medo, Conhecimento" />
                                            </Campo>
                                        </div>
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Grupos / Tags (separados por vírgula)">
                                                <ComboBoxCsv name="grupos" value={form_data.grupos} onChange={handleComboChange} opcoes={opcoes.grupos ?? []} className={INPUT_CLS} placeholder="Ex: Cultista, Zumbi de Sangue" />
                                            </Campo>
                                        </div>
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Apresentação (opcional, suporta Markdown)">
                                                <MarkdownEditor
                                                    value={form_data.apresentacao}
                                                    onChange={(value) => handleComboChange("apresentacao", value)}
                                                    rows={4}
                                                />
                                            </Campo>
                                        </div>
                                    </>
                                )}

                                {categoria === "poderes" && (
                                    <Campo label="Tipo">
                                        <select name="tipo" value={form_data.tipo} onChange={handleChange} className={INPUT_CLS}>
                                            <option className="dark:bg-[#141716] dark:text-zinc-100">Geral</option>
                                            <option className="dark:bg-[#141716] dark:text-zinc-100">Combatente</option>
                                            <option className="dark:bg-[#141716] dark:text-zinc-100">Especialista</option>
                                            <option className="dark:bg-[#141716] dark:text-zinc-100">Ocultista</option>
                                            <option className="dark:bg-[#141716] dark:text-zinc-100">Paranormal</option>
                                            <option className="dark:bg-[#141716] dark:text-zinc-100">Sacrifício</option>
                                        </select>
                                    </Campo>
                                )}

                                {categoria === "trilhas" && (
                                    <Campo label="Classe *">
                                        <ComboBox name="tipo" value={form_data.tipo} onChange={handleComboChange} opcoes={opcoes.tipo ?? []} className={INPUT_CLS} />
                                    </Campo>
                                )}

                                {categoria === "rituais" && (
                                    <Campo label="Círculo *">
                                        <select name="circulo" value={form_data.circulo} onChange={handleChange} className={INPUT_CLS}>
                                            <option value="1" className="dark:bg-[#141716] dark:text-zinc-100">1</option>
                                            <option value="2" className="dark:bg-[#141716] dark:text-zinc-100">2</option>
                                            <option value="3" className="dark:bg-[#141716] dark:text-zinc-100">3</option>
                                            <option value="4" className="dark:bg-[#141716] dark:text-zinc-100">4</option>
                                        </select>
                                    </Campo>
                                )}
                            </Secao>

                            {categoria === "poderes" && (
                                <Secao titulo="Especificações">
                                    <Campo label="Elemento (se paranormal)">
                                        <ComboBox name="elemento" value={form_data.elemento} onChange={handleComboChange} opcoes={opcoes.elemento ?? []} className={INPUT_CLS} placeholder="Ex: Sangue" />
                                    </Campo>
                                    <div className="col-span-2">
                                        <Campo label="Pré-requisitos">
                                            <ComboBox name="preRequisitos" value={form_data.preRequisitos} onChange={handleComboChange} opcoes={opcoes.preRequisitos ?? []} className={INPUT_CLS} placeholder="Ex: Requer NEX 15%" />
                                        </Campo>
                                    </div>
                                    <div className="col-span-2 md:col-span-3">
                                        <Campo label="Afinidade (opcional, requer elemento)">
                                            <MarkdownEditor
                                                value={form_data.afinidade}
                                                onChange={(value) => handleComboChange("afinidade", value)}
                                                rows={6}
                                                placeholder="Ex: Aumenta o dano em 10..."
                                            />
                                        </Campo>
                                    </div>
                                </Secao>
                            )}

                            {categoria === "equipamentos" && (
                                <>
                                    <Secao titulo="Classificação">
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Tipo (múltiplo) *">
                                                <ComboBoxCsv name="tipo" value={form_data.tipo} onChange={handleComboChange} opcoes={opcoes.tipo ?? []} className={INPUT_CLS} placeholder="Ex: Arma, Item Amaldiçoado" />
                                            </Campo>
                                        </div>
                                        <Campo label="Subtipo">
                                            <ComboBox name="subtipo" value={form_data.subtipo} onChange={handleComboChange} opcoes={opcoes.subtipo ?? []} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Categoria">
                                            <ComboBox name="categoria" value={form_data.categoria} onChange={handleComboChange} opcoes={opcoes.categoria ?? []} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Espaço">
                                            <input type="number" name="espaco" value={form_data.espaco} onChange={handleChange} className={INPUT_CLS} />
                                        </Campo>
                                    </Secao>

                                    <Secao titulo="Combate">
                                        <Campo label="Elemento">
                                            <ComboBox name="elemento" value={form_data.elemento} onChange={handleComboChange} opcoes={opcoes.elemento ?? []} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Dano">
                                            <input name="dano" value={form_data.dano} onChange={handleChange} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Crítico">
                                            <input name="critico" value={form_data.critico} onChange={handleChange} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Alcance">
                                            <ComboBox name="alcance" value={form_data.alcance} onChange={handleComboChange} opcoes={opcoes.alcance ?? []} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Tipo de Dano">
                                            <ComboBox name="tipoDano" value={form_data.tipoDano} onChange={handleComboChange} opcoes={opcoes.tipoDano ?? []} className={INPUT_CLS} />
                                        </Campo>
                                    </Secao>

                                    <div className="space-y-2">
                                        <label className="flex items-center gap-2 text-xs uppercase tracking-wide text-gray-700">
                                            <input type="checkbox" name="temArma" checked={form_data.temArma} onChange={handleChange} />
                                            É uma arma? (habilita campos específicos)
                                        </label>

                                        {form_data.temArma && (
                                            <Secao titulo="Dados da arma">
                                                <Campo label="Tipo de arma *">
                                                    <ComboBox name="armaTipo" value={form_data.armaTipo} onChange={handleComboChange} opcoes={opcoesArma.armaTipo} className={INPUT_CLS} />
                                                </Campo>
                                                <Campo label="Empunhadura">
                                                    <ComboBox name="empunhadura" value={form_data.empunhadura} onChange={handleComboChange} opcoes={opcoesArma.empunhadura} className={INPUT_CLS} />
                                                </Campo>
                                                <Campo label="Categoria da arma">
                                                    <ComboBox name="catArma" value={form_data.catArma} onChange={handleComboChange} opcoes={opcoesArma.catArma} className={INPUT_CLS} />
                                                </Campo>
                                                <Campo label="Munição">
                                                    <ComboBox name="municao" value={form_data.municao} onChange={handleComboChange} opcoes={opcoesArma.municao} className={INPUT_CLS} />
                                                </Campo>
                                            </Secao>
                                        )}
                                    </div>
                                </>
                            )}

                            {categoria === "origens" && (
                                <Secao titulo="Perícias">
                                    <div className="col-span-2 md:col-span-3">
                                        <Campo label="Perícias *">
                                            <textarea
                                                name="pericias"
                                                value={typeof form_data.pericias === "string" ? form_data.pericias : ""}
                                                onChange={handleChange}
                                                rows={2}
                                                className={TEXTAREA_CLS}
                                                placeholder="Ex: Ocultismo e 1 perícia..."
                                            />
                                        </Campo>
                                    </div>
                                </Secao>
                            )}

                            {categoria === "rituais" && (
                                <>
                                    <Secao titulo="Execução">
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Elemento (múltiplo) *">
                                                <ComboBoxCsv name="elemento" value={form_data.elemento} onChange={handleComboChange} opcoes={opcoes.elemento ?? []} className={INPUT_CLS} placeholder="Ex: Sangue, Morte" />
                                            </Campo>
                                        </div>
                                        <Campo label="Execução *">
                                            <ComboBox name="execucao" value={form_data.execucao} onChange={handleComboChange} opcoes={opcoes.execucao ?? []} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Alcance *">
                                            <ComboBox name="alcance" value={form_data.alcance} onChange={handleComboChange} opcoes={opcoes.alcance ?? []} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Alvo">
                                            <ComboBox name="alvo" value={form_data.alvo} onChange={handleComboChange} opcoes={opcoes.alvo ?? []} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Área">
                                            <ComboBox name="area" value={form_data.area} onChange={handleComboChange} opcoes={opcoes.area ?? []} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Duração">
                                            <ComboBox name="duracao" value={form_data.duracao} onChange={handleComboChange} opcoes={opcoes.duracao ?? []} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Resistência">
                                            <ComboBox name="resistencia" value={form_data.resistencia} onChange={handleComboChange} opcoes={opcoes.resistencia ?? []} className={INPUT_CLS} />
                                        </Campo>
                                    </Secao>

                                    <Secao titulo="Aprimoramentos">
                                        <div className="space-y-2 col-span-full">
                                            <div className="flex items-center justify-between border-b border-gray-400 pb-2">
                                                <button type="button" onClick={addAprimoramento} className="flex items-center gap-1 text-[10px] font-special uppercase px-2 py-0.5 border border-gray-500 hover:bg-gray-200">
                                                    <Plus className="size-3" /> Adicionar
                                                </button>
                                            </div>
                                            <div className="space-y-2">
                                                {form_data.aprimoramentos.map((a: Aprimoramento, idx: number) => (
                                                    <div key={idx} className="border border-gray-400 p-2 bg-white/40 space-y-1.5">
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-[10px] font-bold uppercase text-gray-600">Aprimoramento {idx + 1}</span>
                                                            <button type="button" onClick={() => removeAprimoramento(idx)} className="text-red-700 hover:text-red-900"><Trash2 className="size-3.5" /></button>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <input placeholder="Nome (ex: 'Discente')" value={a.nome} onChange={(e) => changeAprimoramento(idx, "nome", e.target.value)} className={INPUT_CLS} />
                                                            <input placeholder="Custo (ex: '+3 PE')" value={a.custo} onChange={(e) => changeAprimoramento(idx, "custo", e.target.value)} className={INPUT_CLS} />
                                                        </div>
                                                        <MarkdownEditor
                                                            value={a.descricao}
                                                            onChange={(value) => changeAprimoramento(idx, "descricao", value)}
                                                            rows={6}
                                                            placeholder="Descrição"
                                                        />
                                                    </div>
                                                ))}
                                                {form_data.aprimoramentos.length === 0 && <p className="text-sm text-gray-500 italic">Nenhum aprimoramento adicionado.</p>}
                                            </div>
                                        </div>
                                    </Secao>
                                </>
                            )}

                            {categoria === "trilhas" && (
                                <Secao titulo="Progressão">
                                    <div className="col-span-2 md:col-span-3">
                                        <Campo label="Especial">
                                            <input name="especial" value={form_data.especial} onChange={handleChange} className={INPUT_CLS} placeholder="Ex: Precisa ser treinado em Medicina..." />
                                        </Campo>
                                    </div>
                                    {(["nex10", "nex40", "nex65", "nex99"] as const).map((campo, index) => {
                                        const rotulo = ["NEX 10% (Ou Estágio 2)", "NEX 40% (Ou Estágio 4)", "NEX 65%", "NEX 99%"][index];
                                        return (
                                            <Fragment key={campo}>
                                                <Campo spanfull label={`${rotulo} - Título`}>
                                                    <input
                                                        name={`${campo}Titulo`}
                                                        value={form_data[`${campo}Titulo`]}
                                                        onChange={handleChange}
                                                        className={INPUT_CLS}
                                                        placeholder="Ex: Golpe Brutal"
                                                    />
                                                </Campo>
                                                <Campo spanfull label={`${rotulo} - Descrição`}>
                                                    <MarkdownEditor
                                                        value={form_data[`${campo}Descricao`]}
                                                        onChange={(value) => handleComboChange(`${campo}Descricao`, value)}
                                                        rows={6}
                                                    />
                                                </Campo>
                                            </Fragment>
                                        );
                                    })}
                                </Secao>
                            )}

                            {categoria === "regras" && (
                                <Secao titulo="Tags">
                                    <div className="col-span-2 md:col-span-3">
                                        <Campo label="Categorias/Tags (separadas por vírgula) *">
                                            <ComboBoxCsv name="categoria" value={form_data.categoria} onChange={handleComboChange} opcoes={opcoes.categoria ?? []} className={INPUT_CLS} placeholder="Ex: Combate, Ações" />
                                        </Campo>
                                    </div>
                                </Secao>
                            )}

                            {categoria === "origens" && (
                                <Secao titulo="Habilidade">
                                    <div className="col-span-2 md:col-span-3">
                                        <Campo label="Nome da Habilidade *">
                                            <input name="tecnicaNome" value={form_data.tecnicaNome} onChange={handleChange} className={INPUT_CLS} placeholder="Ex: Técnica Medicinal" />
                                        </Campo>
                                    </div>
                                    <div className="col-span-2 md:col-span-3">
                                        <Campo label="Descrição da Habilidade *">
                                            <MarkdownEditor
                                                value={form_data.tecnicaDescricao}
                                                onChange={(value) => handleComboChange("tecnicaDescricao", value)}
                                                rows={6}
                                                placeholder="Ex: Sempre que cura um personagem..."
                                            />
                                        </Campo>
                                    </div>
                                </Secao>
                            )}

                            {categoria === "ameacas" && (
                                <>
                                    <Secao titulo="Sentidos">
                                        <Campo label="Percepção *">
                                            <input name="percepcao" value={form_data.percepcao} onChange={handleChange} className={INPUT_CLS} placeholder="Ex: 3d20+10" />
                                        </Campo>
                                        <Campo label="Iniciativa *">
                                            <input name="iniciativa" value={form_data.iniciativa} onChange={handleChange} className={INPUT_CLS} placeholder="Ex: 2d20+10" />
                                        </Campo>
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Sentidos Extras (separados por vírgula)">
                                                <ComboBoxCsv name="sentidosExtras" value={form_data.sentidosExtras} onChange={handleComboChange} opcoes={opcoes.sentidosExtras ?? []} className={INPUT_CLS} placeholder="Ex: Visão no escuro, Faro" />
                                            </Campo>
                                        </div>
                                    </Secao>

                                    <Secao titulo="Defesa e Pontos de Vida">
                                        <Campo label="Defesa *">
                                            <input type="number" name="defesaValor" value={form_data.defesaValor} onChange={handleChange} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="PV *">
                                            <input type="number" name="pv" value={form_data.pv} onChange={handleChange} className={INPUT_CLS} />
                                        </Campo>
                                        <Campo label="Machucado (vazio = PV ÷ 2)">
                                            <input type="number" name="machucado" value={form_data.machucado} onChange={handleChange} className={INPUT_CLS} placeholder={form_data.pv ? String(Math.floor(Number(form_data.pv) / 2)) : "Automático"} />
                                        </Campo>
                                        <Campo label="Fortitude *">
                                            <input name="fortitude" value={form_data.fortitude} onChange={handleChange} className={INPUT_CLS} placeholder="Ex: 3d20+15" />
                                        </Campo>
                                        <Campo label="Reflexos *">
                                            <input name="reflexos" value={form_data.reflexos} onChange={handleChange} className={INPUT_CLS} placeholder="Ex: 2d20+10" />
                                        </Campo>
                                        <Campo label="Vontade *">
                                            <input name="vontade" value={form_data.vontade} onChange={handleChange} className={INPUT_CLS} placeholder="Ex: 4d20+15" />
                                        </Campo>
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Resistências (separadas por vírgula)">
                                                <ComboBoxCsv name="resistencias" value={form_data.resistencias} onChange={handleComboChange} opcoes={opcoes.resistencias ?? []} className={INPUT_CLS} placeholder="Ex: Balístico 10, Sangue 20" />
                                            </Campo>
                                        </div>
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Imunidades (separadas por vírgula)">
                                                <ComboBoxCsv name="imunidades" value={form_data.imunidades} onChange={handleComboChange} opcoes={opcoes.imunidades ?? []} className={INPUT_CLS} placeholder="Ex: Condições de paralisia, Dano mental" />
                                            </Campo>
                                        </div>
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Vulnerabilidades (separadas por vírgula)">
                                                <ComboBoxCsv name="vulnerabilidades" value={form_data.vulnerabilidades} onChange={handleComboChange} opcoes={opcoes.vulnerabilidades ?? []} className={INPUT_CLS} placeholder="Ex: Morte, Energia" />
                                            </Campo>
                                        </div>
                                    </Secao>

                                    <Secao titulo="Atributos e Deslocamento">
                                        <Campo label="AGI (vazio = —)">
                                            <input type="number" name="agi" value={form_data.agi} onChange={handleChange} className={INPUT_CLS} placeholder="—" />
                                        </Campo>
                                        <Campo label="FOR (vazio = —)">
                                            <input type="number" name="for" value={form_data.for} onChange={handleChange} className={INPUT_CLS} placeholder="—" />
                                        </Campo>
                                        <Campo label="INT (vazio = —)">
                                            <input type="number" name="int" value={form_data.int} onChange={handleChange} className={INPUT_CLS} placeholder="—" />
                                        </Campo>
                                        <Campo label="PRE (vazio = —)">
                                            <input type="number" name="pre" value={form_data.pre} onChange={handleChange} className={INPUT_CLS} placeholder="—" />
                                        </Campo>
                                        <Campo label="VIG (vazio = —)">
                                            <input type="number" name="vig" value={form_data.vig} onChange={handleChange} className={INPUT_CLS} placeholder="—" />
                                        </Campo>
                                        <Campo label="Deslocamento *">
                                            <ComboBox name="deslocamento" value={form_data.deslocamento} onChange={handleComboChange} opcoes={opcoes.deslocamento ?? []} className={INPUT_CLS} placeholder="Ex: 9m | 6□" />
                                        </Campo>
                                    </Secao>

                                    <Secao titulo="Perícias">
                                        <div className="space-y-2 col-span-full">
                                            <div className="flex items-center justify-between border-b border-gray-400 pb-2">
                                                <button type="button" onClick={addPericia} className="flex items-center gap-1 text-[10px] font-special uppercase px-2 py-0.5 border border-gray-500 hover:bg-gray-200">
                                                    <Plus className="size-3" /> Adicionar Perícia
                                                </button>
                                            </div>
                                            <div className="space-y-2">
                                                {(Array.isArray(form_data.pericias) ? form_data.pericias : []).map((p, idx) => (
                                                    <div key={idx} className="border border-gray-400 p-2 bg-white/40 flex items-center gap-2">
                                                        <input
                                                            placeholder="Nome (ex: Atletismo)"
                                                            value={p.nome}
                                                            onChange={(e) => changePericia(idx, "nome", e.target.value)}
                                                            className={INPUT_CLS}
                                                        />
                                                        <input
                                                            placeholder="Valor (ex: 3d20+10)"
                                                            value={p.valor}
                                                            onChange={(e) => changePericia(idx, "valor", e.target.value)}
                                                            className={INPUT_CLS}
                                                        />
                                                        <button type="button" onClick={() => removePericia(idx)} className="text-red-700 hover:text-red-900 shrink-0 p-1">
                                                            <Trash2 className="size-4" />
                                                        </button>
                                                    </div>
                                                ))}
                                                {(Array.isArray(form_data.pericias) ? form_data.pericias : []).length === 0 && (
                                                    <p className="text-sm text-gray-500 italic">Nenhuma perícia adicionada.</p>
                                                )}
                                            </div>
                                        </div>
                                    </Secao>

                                    <Secao titulo="Blocos (Características, Ações, Comportamento, Enigma)">
                                        <div className="space-y-2 col-span-full">
                                            <div className="flex items-center justify-between border-b border-gray-400 pb-2">
                                                <button type="button" onClick={addBloco} className="flex items-center gap-1 text-[10px] font-special uppercase px-2 py-0.5 border border-gray-500 hover:bg-gray-200">
                                                    <Plus className="size-3" /> Adicionar Bloco
                                                </button>
                                            </div>
                                            <div className="space-y-2">
                                                {(form_data.blocos ?? []).map((b: BlocoForm, idx: number) => (
                                                    <div key={idx} className="border border-gray-400 p-2 bg-white/40 space-y-2">
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-[10px] font-bold uppercase text-gray-600">Bloco {idx + 1}</span>
                                                            <button type="button" onClick={() => removeBloco(idx)} className="text-red-700 hover:text-red-900">
                                                                <Trash2 className="size-3.5" />
                                                            </button>
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                            <Campo label="Seção *">
                                                                <select
                                                                    value={b.secao}
                                                                    onChange={(e) => changeBloco(idx, "secao", e.target.value)}
                                                                    className={INPUT_CLS}
                                                                >
                                                                    <option value="caracteristicas" className="dark:bg-[#141716] dark:text-zinc-100">Características</option>
                                                                    <option value="acoes" className="dark:bg-[#141716] dark:text-zinc-100">Ações</option>
                                                                    <option value="comportamento" className="dark:bg-[#141716] dark:text-zinc-100">Comportamento</option>
                                                                    <option value="enigma" className="dark:bg-[#141716] dark:text-zinc-100">Enigma de Medo</option>
                                                                </select>
                                                            </Campo>
                                                            <Campo label="Ação (ex: Padrão, Livre, Reação)">
                                                                <ComboBox
                                                                    name={`bloco_acao_${idx}`}
                                                                    value={b.acao}
                                                                    onChange={(_, val) => changeBloco(idx, "acao", val)}
                                                                    opcoes={opcoes.acaoBloco ?? []}
                                                                    className={INPUT_CLS}
                                                                    placeholder="Opcional"
                                                                />
                                                            </Campo>
                                                            <Campo label="Título *">
                                                                <input placeholder="Ex: Presença Perturbadora, Agredir" value={b.titulo} onChange={(e) => changeBloco(idx, "titulo", e.target.value)} className={INPUT_CLS} />
                                                            </Campo>
                                                            <Campo label="Tags (separadas por vírgula)">
                                                                <input placeholder="Ex: Corpo a corpo, Ritual, Energia 1" value={b.tags} onChange={(e) => changeBloco(idx, "tags", e.target.value)} className={INPUT_CLS} />
                                                            </Campo>
                                                        </div>
                                                        <Campo spanfull label="Descrição (Suporta Markdown) *">
                                                            <MarkdownEditor
                                                                value={b.descricao}
                                                                onChange={(value) => changeBloco(idx, "descricao", value)}
                                                                rows={5}
                                                            />
                                                        </Campo>
                                                    </div>
                                                ))}
                                                {(form_data.blocos ?? []).length === 0 && (
                                                    <p className="text-sm text-gray-500 italic">Nenhum bloco adicionado.</p>
                                                )}
                                            </div>
                                        </div>
                                    </Secao>

                                    <Secao titulo="Observações">
                                        <div className="col-span-2 md:col-span-3">
                                            <Campo label="Observações Finais (opcional, suporta Markdown)">
                                                <MarkdownEditor
                                                    value={form_data.observacoes}
                                                    onChange={(value) => handleComboChange("observacoes", value)}
                                                    rows={4}
                                                />
                                            </Campo>
                                        </div>
                                    </Secao>
                                </>
                            )}

                            <Secao titulo="Fonte">
                                <Campo label="Fonte / Livro">
                                    <ComboBox name="fonteLivro" value={form_data.fonteLivro} onChange={handleComboChange} opcoes={opcoes.fonte} className={INPUT_CLS} />
                                </Campo>
                                <Campo label="Página">
                                    <input name="fontePagina" value={form_data.fontePagina} onChange={handleChange} className={INPUT_CLS} />
                                </Campo>
                            </Secao>
                        </div>

                        <div className="p-3 border-t-2 border-dashed border-gray-400 flex items-center justify-between gap-3">
                            {itemInicial ? (
                                <Button
                                    type="button"
                                    disabled={salvando || excluindo}
                                    variant="destructive"
                                    title="Excluir este item"
                                    onClick={async () => {
                                        const ok = await confirmarAcao({
                                            titulo: "Excluir este registro?",
                                            mensagem: "Tem certeza de que deseja excluir este registro?",
                                            textoConfirmar: "Excluir",
                                            variante: "destructive",
                                        });
                                        if (ok) await handleExcluir();
                                    }}
                                >
                                    <Trash2 className="size-4" />
                                    <span className="hidden sm:inline">{excluindo ? "Excluindo..." : "Excluir"}</span>
                                </Button>
                            ) : (
                                <div />
                            )}

                            <div className="flex gap-2 sm:gap-3">
                                <Button
                                    type="button"
                                    onClick={handleResetar}
                                    disabled={salvando || excluindo}
                                    variant="outline"
                                    title="Limpar alterações"
                                >
                                    <RotateCcw className="size-4" />
                                    <span className="hidden sm:inline">Limpar</span>
                                </Button>
                                <Button type="button" onClick={onClose} disabled={salvando || excluindo} variant="outline">
                                    Fechar
                                </Button>
                                <Button type="button" onClick={handleSalvar} disabled={salvando || excluindo} variant="default">
                                    <Save className="size-4" /> {salvando ? "Salvando..." : "Salvar"}
                                </Button>
                            </div>
                        </div>
                    </div>
                    <div className="absolute top-1/2 left-1/2 z-0 h-full w-full -translate-x-1/2 -translate-y-1/2 rotate-1 p-1 bg-[linear-gradient(rgba(139,139,139,0.4),rgba(139,139,139,0.2)),url(/assets/paper.png)] shadow-[0_0_15px_rgba(0,0,0,0.15)] bg-repeat bg-size-[30%] pointer-events-none dark:hidden" />
                </div>
            </div>

                {mostrar_preview && preview_item && (
                    <div className="hidden lg:flex lg:flex-1 min-w-0 h-full flex-col bg-[#837156] dark:bg-[#141716] bg-[url(/assets/folder.jpg)] dark:bg-none dark:border dark:border-zinc-800 bg-blend-overlay bg-size-[30%] p-5 shadow-2xl/90 rounded-lg dark:rounded-none!">
                        <div className="flex items-center justify-between mb-3 px-2 py-1 bg-black/80 dark:bg-[#121514] dark:border dark:border-zinc-800 text-white dark:text-emerald-300 font-special text-xs uppercase tracking-widest shrink-0">
                            <span className="flex items-center gap-1.5">
                                <Eye className="size-3.5" />
                                Pré-visualização
                            </span>
                            <button
                                type="button"
                                onClick={() => setMostrarPreview(false)}
                                className="flex items-center gap-1 opacity-75 hover:opacity-100 cursor-pointer"
                                title="Ocultar pré-visualização"
                            >
                                <EyeOff className="size-3.5" />
                                <span>Ocultar</span>
                            </button>
                        </div>

                        {categoria === "ameacas" ? (
                            <div className="flex-1 min-h-0">
                                <PaperDiv className="flex flex-col h-full w-full">
                                    <ThreatSheet ameaca={preview_item as unknown as Ameaca} isPreview />
                                </PaperDiv>
                            </div>
                        ) : categoria === "regras" ? (() => {
                            const preview_regra = preview_item as unknown as Regra;
                            return (
                            <div className="flex-1 min-h-0">
                                <PaperDiv className="flex flex-col h-full w-full">
                                    <div className="mb-4 border-b border-gray-400 border-dashed pb-4">
                                        <div className="flex justify-between items-start mb-4 gap-2">
                                            <h2 className="text-3xl sm:text-4xl font-special text-gray-900 leading-tight wrap-break-word">
                                                {preview_regra.nome || "Sem nome"}
                                            </h2>
                                        </div>

                                        <div className="flex flex-wrap gap-4 items-center justify-between">
                                            <div className="flex flex-wrap gap-2">
                                                {(preview_regra.categoria ?? []).map((cat: string) => (
                                                    <span key={cat} className={`${BADGE_CLASS} ${estiloBadgeTipo("default")}`}>
                                                        {cat}
                                                    </span>
                                                ))}
                                            </div>
                                            <div className="shrink-0 [&>div]:mt-0 [&>div]:pt-0 [&>div]:border-none">
                                                <Source
                                                    fonte={preview_regra.fonteLivro}
                                                    pagina={preview_regra.fontePagina}
                                                    onOpenReader={() => {
                                                        const fonte_cfg = fontesIndex.get(preview_regra.fonteLivro);
                                                        abrirLeitor(
                                                            fonte_cfg?.id ?? preview_regra.fonteLivro,
                                                            parsePaginaParaLeitor(preview_regra.fontePagina)
                                                        );
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex-1 min-h-0 mb-2 overflow-y-auto pr-2">
                                        <MarkdownRenderer content={preview_regra.descricao || ""} />
                                    </div>
                                </PaperDiv>
                            </div>
                            );
                        })() : (
                            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar p-1">
                                <ItemCard item={preview_item} categoria={categoria} isPreview />
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
}