import { useEffect, useMemo, useRef, useState } from "react";

interface ComboBoxProps {
    name: string;
    value: string;
    onChange: (name: string, value: string) => void;
    opcoes: string[];
    placeholder?: string;
    className?: string;
    csv?: boolean;
}

export default function ComboBox({
    name,
    value,
    onChange,
    opcoes,
    placeholder,
    className,
    csv = false,
}: ComboBoxProps) {
    const [aberto, setAberto] = useState(false);
    const [indice_ativo, setIndiceAtivo] = useState(-1);
    const wrapper_ref = useRef<HTMLDivElement>(null);

    const opcoes_unicas = useMemo(
        () => Array.from(new Set(opcoes.filter(Boolean))).sort((a, b) => a.localeCompare(b, "pt-BR")),
        [opcoes]
    );

    const tokens = csv ? value.split(",") : [value];
    const token_atual = tokens[tokens.length - 1].trim();
    const prefixo_fechado = csv ? tokens.slice(0, -1) : [];
    const prefixo_chave = prefixo_fechado.join("|");

    const opcoes_filtradas = useMemo(() => {
        const termo = token_atual.toLowerCase();
        if (!csv) {
            if (!termo) return opcoes_unicas;
            return opcoes_unicas.filter((opcao) => opcao.toLowerCase().includes(termo));
        }

        const ja_usadas = new Set(
            prefixo_chave
                .split("|")
                .map((token) => token.trim().toLowerCase())
                .filter(Boolean)
        );
        return opcoes_unicas.filter(
            (opcao) => !ja_usadas.has(opcao.toLowerCase()) && (!termo || opcao.toLowerCase().includes(termo))
        );
    }, [csv, opcoes_unicas, token_atual, prefixo_chave]);

    useEffect(() => {
        function handleClickFora(e: MouseEvent) {
            if (wrapper_ref.current && !wrapper_ref.current.contains(e.target as Node)) {
                setAberto(false);
                setIndiceAtivo(-1);
            }
        }
        document.addEventListener("mousedown", handleClickFora);
        return () => document.removeEventListener("mousedown", handleClickFora);
    }, []);

    const selecionar = (opcao: string) => {
        if (csv) {
            const novo_valor = [...prefixo_fechado.map((token) => token.trim()).filter(Boolean), opcao].join(", ") + ", ";
            onChange(name, novo_valor);
            setAberto(true);
            setIndiceAtivo(-1);
            return;
        }
        onChange(name, opcao);
        setAberto(false);
        setIndiceAtivo(-1);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!aberto && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            setAberto(true);
            return;
        }
        if (!aberto || opcoes_filtradas.length === 0) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            setIndiceAtivo((indice) => (indice + 1) % opcoes_filtradas.length);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setIndiceAtivo((indice) => (indice <= 0 ? opcoes_filtradas.length - 1 : indice - 1));
        } else if (e.key === "Enter") {
            if (indice_ativo >= 0) {
                e.preventDefault();
                selecionar(opcoes_filtradas[indice_ativo]);
            } else {
                setAberto(false);
            }
        } else if (e.key === "Escape") {
            setAberto(false);
            setIndiceAtivo(-1);
        }
    };

    return (
        <div ref={wrapper_ref} className="relative">
            <input
                name={name}
                value={value}
                autoComplete="off"
                onChange={(e) => {
                    onChange(name, e.target.value);
                    setAberto(true);
                    setIndiceAtivo(-1);
                }}
                onFocus={() => setAberto(true)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className={className}
            />

            {aberto && opcoes_filtradas.length > 0 && (
                <ul className="absolute z-50 mt-1 w-full max-h-48 overflow-y-auto bg-white dark:bg-[#141716] border-2 border-gray-800 dark:border-zinc-700 shadow-[3px_3px_0px_rgba(0,0,0,0.3)] dark:shadow-lg">
                    {opcoes_filtradas.map((opcao, idx) => (
                        <li key={opcao}>
                            <button
                                type="button"
                                onMouseDown={(e) => {
                                    // onMouseDown dispara antes do blur/click-fora
                                    e.preventDefault();
                                    selecionar(opcao);
                                }}
                                className={`w-full text-left px-3 py-1.5 text-sm text-gray-900 dark:text-zinc-100 hover:bg-gray-200 dark:hover:bg-emerald-950/50 ${
                                    idx === indice_ativo ? "bg-gray-200 dark:bg-emerald-950/60 dark:text-emerald-200" : ""
                                }`}
                            >
                                {opcao}
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {csv && (
                <p className="text-[10px] text-gray-500 mt-0.5">
                    Separe múltiplos valores por vírgula, o dropdown sugere com base no já cadastrado.
                </p>
            )}
        </div>
    );
}

export function ComboBoxCsv(props: Omit<ComboBoxProps, "csv">) {
    return <ComboBox {...props} csv />;
}
