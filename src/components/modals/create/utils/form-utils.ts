import type { Categoria } from "@/context/data-context";
import type { Ameaca, Equipamento, Origem, Poder, Regra, Ritual, Trilha } from "@/lib/schemas";

export const vazioParaNull = (v: string) => (v.trim() === "" ? null : v);

export const csvParaArray = (v: string) =>
  v.split(",").map((s) => s.trim()).filter(Boolean);

export type Aprimoramento = { nome: string; custo: string; descricao: string };
export type PericiaForm = { nome: string; valor: string };
export type BlocoForm = {
  secao: "caracteristicas" | "tracos" | "acoes" | "enigma" | "comportamento";
  acao: string;
  titulo: string;
  tags: string;
  descricao: string;
};

export interface FormState {
  id?: string;
  codigo?: number;
  nome: string;
  descricao: string;
  fonteLivro: string;
  fontePagina: string;
  tipo: string;
  elemento: string;
  preRequisitos: string;
  afinidade: string;
  subtipo: string;
  categoria: string;
  espaco: string;
  dano: string;
  critico: string;
  alcance: string;
  tipoDano: string;
  temArma: boolean;
  armaTipo: string;
  empunhadura: string;
  catArma: string;
  municao: string;
  pericias: string | PericiaForm[];
  tecnicaNome: string;
  tecnicaDescricao: string;
  circulo: string;
  execucao: string;
  alvo: string;
  area: string;
  duracao: string;
  resistencia: string;
  aprimoramentos: Aprimoramento[];
  especial: string;
  nex10Titulo: string;
  nex10Descricao: string;
  nex40Titulo: string;
  nex40Descricao: string;
  nex65Titulo: string;
  nex65Descricao: string;
  nex99Titulo: string;
  nex99Descricao: string;
  vd: string;
  tamanho: string;
  elementos: string;
  elementosSecundarios: string;
  grupos: string;
  apresentacao: string;
  percepcao: string;
  iniciativa: string;
  sentidosExtras: string;
  defesaValor: string;
  fortitude: string;
  reflexos: string;
  vontade: string;
  pv: string;
  machucado: string;
  resistencias: string;
  imunidades: string;
  vulnerabilidades: string;
  agi: string;
  for: string;
  int: string;
  pre: string;
  vig: string;
  deslocamento: string;
  blocos: BlocoForm[];
  observacoes: string;
}

const FORM_VAZIO: FormState = {
  nome: "",
  descricao: "",
  fonteLivro: "Homebrew",
  fontePagina: "1",
  tipo: "",
  elemento: "",
  preRequisitos: "",
  afinidade: "",
  subtipo: "",
  categoria: "",
  espaco: "",
  dano: "",
  critico: "",
  alcance: "",
  tipoDano: "",
  temArma: false,
  armaTipo: "",
  empunhadura: "",
  catArma: "",
  municao: "",
  pericias: "",
  tecnicaNome: "",
  tecnicaDescricao: "",
  circulo: "1",
  execucao: "",
  alvo: "",
  area: "",
  duracao: "",
  resistencia: "",
  aprimoramentos: [],
  especial: "",
  nex10Titulo: "",
  nex10Descricao: "",
  nex40Titulo: "",
  nex40Descricao: "",
  nex65Titulo: "",
  nex65Descricao: "",
  nex99Titulo: "",
  nex99Descricao: "",
  vd: "20",
  tamanho: "Médio",
  elementos: "",
  elementosSecundarios: "",
  grupos: "",
  apresentacao: "",
  percepcao: "1d20",
  iniciativa: "1d20",
  sentidosExtras: "",
  defesaValor: "15",
  fortitude: "1d20",
  reflexos: "1d20",
  vontade: "1d20",
  pv: "50",
  machucado: "",
  resistencias: "",
  imunidades: "",
  vulnerabilidades: "",
  agi: "1",
  for: "1",
  int: "1",
  pre: "1",
  vig: "1",
  deslocamento: "9m | 6□",
  blocos: [],
  observacoes: "",
};

function separarHabilidade(texto: string | null | undefined) {
  const valor = texto ?? "";
  const ponto = valor.indexOf(".");

  if (ponto === -1) return { titulo: valor, descricao: "" };

  return {
    titulo: valor.slice(0, ponto).trim(),
    descricao: valor.slice(ponto + 1).trim(),
  };
}

function juntarHabilidade(titulo: string, descricao: string) {
  const nome = titulo.trim();
  const efeito = descricao.trim();
  if (!nome) return efeito;
  if (!efeito) return nome;
  return `${nome.replace(/\.$/, "")}. ${efeito}`;
}

export function estadoInicial(categoria: Categoria): FormState {
  switch (categoria) {
    case "poderes":
      return { ...FORM_VAZIO, tipo: "Geral" };
    case "equipamentos":
      return { ...FORM_VAZIO };
    case "origens":
      return { ...FORM_VAZIO, pericias: "" };
    case "rituais":
      return { ...FORM_VAZIO, circulo: "1", aprimoramentos: [] };
    case "trilhas":
      return { ...FORM_VAZIO };
    case "regras":
      return { ...FORM_VAZIO };
    case "ameacas":
      return {
        ...FORM_VAZIO,
        tipo: "Criatura",
        pericias: [],
        blocos: [],
      };
  }
}

export function montarPayload(categoria: Categoria, f: FormState): Record<string, unknown> {
    const comum = {
        id: f.id,
        codigo: f.codigo,
        nome: f.nome,
        descricao: f.descricao,
        fonteLivro: f.fonteLivro || "Homebrew",
        fontePagina: f.fontePagina || "1",
    };

    switch (categoria) {
        case "poderes":
            return {
                ...comum,
                tipo: f.tipo,
                elemento: vazioParaNull(f.elemento),
                preRequisitos: vazioParaNull(f.preRequisitos),
                afinidade: vazioParaNull(f.afinidade),
            };

        case "equipamentos":
            return {
                ...comum,
                tipo: csvParaArray(f.tipo),
                subtipo: vazioParaNull(f.subtipo),
                categoria: vazioParaNull(f.categoria),
                espaco: f.espaco === "" ? null : Number(f.espaco),
                elemento: vazioParaNull(f.elemento),
                dano: vazioParaNull(f.dano),
                critico: vazioParaNull(f.critico),
                alcance: vazioParaNull(f.alcance),
                tipoDano: vazioParaNull(f.tipoDano),
                arma: f.temArma
                    ? {
                        armaTipo: f.armaTipo,
                        empunhadura: vazioParaNull(f.empunhadura),
                        catArma: vazioParaNull(f.catArma),
                        municao: vazioParaNull(f.municao),
                    }
                    : null,
            };

        case "origens":
            return {
                ...comum,
                pericias: typeof f.pericias === "string" ? f.pericias : "",
                tecnicaNome: f.tecnicaNome,
                tecnicaDescricao: f.tecnicaDescricao,
            };

        case "rituais":
            return {
                ...comum,
                elemento: csvParaArray(f.elemento),
                circulo: Number(f.circulo),
                execucao: f.execucao,
                alcance: f.alcance,
                alvo: vazioParaNull(f.alvo),
                area: vazioParaNull(f.area),
                duracao: vazioParaNull(f.duracao),
                resistencia: vazioParaNull(f.resistencia),
                aprimoramentos:
                    f.aprimoramentos && f.aprimoramentos.length > 0 ? f.aprimoramentos : null,
            };

        case "trilhas":
            return {
                ...comum,
                tipo: f.tipo,
                especial: vazioParaNull(f.especial),
                nex10: juntarHabilidade(f.nex10Titulo, f.nex10Descricao),
                nex40: juntarHabilidade(f.nex40Titulo, f.nex40Descricao),
                nex65: vazioParaNull(juntarHabilidade(f.nex65Titulo, f.nex65Descricao)),
                nex99: vazioParaNull(juntarHabilidade(f.nex99Titulo, f.nex99Descricao)),
            };

        case "regras":
            return {
                ...comum,
                categoria: csvParaArray(f.categoria),
            };

        case "ameacas": {
            const pericias_lista = Array.isArray(f.pericias) ? f.pericias : [];
            return {
                id: f.id,
                codigo: f.codigo,
                nome: f.nome,
                vd: f.vd === "" ? 0 : Number(f.vd),
                tipo: f.tipo,
                tamanho: f.tamanho,
                elementos: csvParaArray(f.elementos ?? ""),
                elementosSecundarios: csvParaArray(f.elementosSecundarios ?? ""),
                grupos: csvParaArray(f.grupos ?? ""),
                apresentacao: vazioParaNull(f.apresentacao ?? ""),
                sentidos: {
                    percepcao: f.percepcao,
                    iniciativa: f.iniciativa,
                    extras: csvParaArray(f.sentidosExtras ?? ""),
                },
                defesa: {
                    valor: f.defesaValor === "" ? 0 : Number(f.defesaValor),
                    fortitude: f.fortitude,
                    reflexos: f.reflexos,
                    vontade: f.vontade,
                },
                pv: f.pv === "" ? 0 : Number(f.pv),
                machucado: f.machucado === "" ? null : Number(f.machucado),
                resistencias: csvParaArray(f.resistencias ?? ""),
                imunidades: csvParaArray(f.imunidades ?? ""),
                vulnerabilidades: csvParaArray(f.vulnerabilidades ?? ""),
                atributos: {
                    agi: f.agi === "" ? null : Number(f.agi),
                    for: f.for === "" ? null : Number(f.for),
                    int: f.int === "" ? null : Number(f.int),
                    pre: f.pre === "" ? null : Number(f.pre),
                    vig: f.vig === "" ? null : Number(f.vig),
                },
                pericias: pericias_lista.map((p) => ({
                    nome: p.nome.trim(),
                    valor: p.valor.trim(),
                })),
                deslocamento: f.deslocamento,
                blocos: (f.blocos ?? []).map((b) => ({
                    secao: b.secao === "tracos" ? "caracteristicas" : b.secao,
                    acao: vazioParaNull(b.acao ?? ""),
                    titulo: b.titulo.trim(),
                    tags: csvParaArray(b.tags ?? ""),
                    descricao: b.descricao,
                })),
                observacoes: vazioParaNull(f.observacoes ?? ""),
                fonteLivro: f.fonteLivro || "Homebrew",
                fontePagina: f.fontePagina || "1",
            };
        }
    }
}

export function itemParaForm(categoria: Categoria, rawItem: Record<string, unknown>): FormState {
  const base: FormState = {
      ...FORM_VAZIO,
      id: typeof rawItem.id === "string" ? rawItem.id : undefined,
      codigo: typeof rawItem.codigo === "number" ? rawItem.codigo : undefined,
      nome: typeof rawItem.nome === "string" ? rawItem.nome : "",
      descricao: typeof rawItem.descricao === "string" ? rawItem.descricao : "",
      fonteLivro: typeof rawItem.fonteLivro === "string" ? rawItem.fonteLivro : "Homebrew",
      fontePagina:
          rawItem.fontePagina !== undefined && rawItem.fontePagina !== null
              ? String(rawItem.fontePagina)
              : "1",
  };

  switch (categoria) {
      case "poderes": {
          const item = rawItem as unknown as Poder;
          return {
              ...base,
              tipo: item.tipo ?? "Geral",
              elemento: item.elemento ?? "",
              preRequisitos: item.preRequisitos ?? "",
              afinidade: item.afinidade ?? "",
          };
      }
      case "equipamentos": {
          const item = rawItem as unknown as Equipamento;
          return {
              ...base,
              tipo: (item.tipo ?? []).join(", "),
              subtipo: item.subtipo ?? "",
              categoria: item.categoria ?? "",
              espaco: item.espaco !== null && item.espaco !== undefined ? String(item.espaco) : "",
              elemento: item.elemento ?? "",
              dano: item.dano ?? "",
              critico: item.critico ?? "",
              alcance: item.alcance ?? "",
              tipoDano: item.tipoDano ?? "",
              temArma: Boolean(item.arma),
              armaTipo: item.arma?.armaTipo ?? "",
              empunhadura: item.arma?.empunhadura ?? "",
              catArma: item.arma?.catArma ?? "",
              municao: item.arma?.municao ?? "",
          };
      }
      case "origens": {
          const item = rawItem as unknown as Origem;
          return {
              ...base,
              pericias: item.pericias ?? "",
              tecnicaNome: item.tecnicaNome ?? "",
              tecnicaDescricao: item.tecnicaDescricao ?? "",
          };
      }
      case "rituais": {
          const item = rawItem as unknown as Ritual;
          return {
              ...base,
              elemento: (item.elemento ?? []).join(", "),
              circulo: String(item.circulo ?? 1),
              execucao: item.execucao ?? "",
              alcance: item.alcance ?? "",
              alvo: item.alvo ?? "",
              area: item.area ?? "",
              duracao: item.duracao ?? "",
              resistencia: item.resistencia ?? "",
              aprimoramentos: item.aprimoramentos ?? [],
          };
      }
      case "trilhas": {
          const item = rawItem as unknown as Trilha;
          const nex10 = separarHabilidade(item.nex10);
          const nex40 = separarHabilidade(item.nex40);
          const nex65 = separarHabilidade(item.nex65);
          const nex99 = separarHabilidade(item.nex99);
          return {
              ...base,
              tipo: item.tipo ?? "",
              especial: item.especial ?? "",
              nex10Titulo: nex10.titulo,
              nex10Descricao: nex10.descricao,
              nex40Titulo: nex40.titulo,
              nex40Descricao: nex40.descricao,
              nex65Titulo: nex65.titulo,
              nex65Descricao: nex65.descricao,
              nex99Titulo: nex99.titulo,
              nex99Descricao: nex99.descricao,
          };
      }
      case "regras": {
          const item = rawItem as unknown as Regra;
          return { ...base, categoria: (item.categoria ?? []).join(", ") };
      }
      case "ameacas": {
          const item = rawItem as unknown as Ameaca;
          return {
              ...base,
              vd: String(item.vd ?? 0),
              tipo: item.tipo ?? "",
              tamanho: item.tamanho ?? "",
              elementos: (item.elementos ?? []).join(", "),
              elementosSecundarios: (item.elementosSecundarios ?? []).join(", "),
              grupos: (item.grupos ?? []).join(", "),
              apresentacao: item.apresentacao ?? "",
              percepcao: item.sentidos?.percepcao ?? "",
              iniciativa: item.sentidos?.iniciativa ?? "",
              sentidosExtras: (item.sentidos?.extras ?? []).join(", "),
              defesaValor: String(item.defesa?.valor ?? 0),
              fortitude: item.defesa?.fortitude ?? "",
              reflexos: item.defesa?.reflexos ?? "",
              vontade: item.defesa?.vontade ?? "",
              pv: String(item.pv ?? 0),
              machucado: item.machucado !== null && item.machucado !== undefined ? String(item.machucado) : "",
              resistencias: (item.resistencias ?? []).join(", "),
              imunidades: (item.imunidades ?? []).join(", "),
              vulnerabilidades: (item.vulnerabilidades ?? []).join(", "),
              agi: item.atributos?.agi !== null && item.atributos?.agi !== undefined ? String(item.atributos.agi) : "",
              for: item.atributos?.for !== null && item.atributos?.for !== undefined ? String(item.atributos.for) : "",
              int: item.atributos?.int !== null && item.atributos?.int !== undefined ? String(item.atributos.int) : "",
              pre: item.atributos?.pre !== null && item.atributos?.pre !== undefined ? String(item.atributos.pre) : "",
              vig: item.atributos?.vig !== null && item.atributos?.vig !== undefined ? String(item.atributos.vig) : "",
              deslocamento: item.deslocamento ?? "",
              pericias: (item.pericias ?? []).map((p) => ({
                  nome: p.nome ?? "",
                  valor: p.valor ?? "",
              })),
              blocos: (item.blocos ?? []).map((b) => ({
                  secao: b.secao === "tracos" || !b.secao ? "caracteristicas" : b.secao,
                  acao: b.acao ?? "",
                  titulo: b.titulo ?? "",
                  tags: (b.tags ?? []).join(", "),
                  descricao: b.descricao ?? "",
              })),
              observacoes: item.observacoes ?? "",
          };
      }
      default:
          return base;
  }
}
