import CacheDownloader from "@/pages/home/components/cache-downloader";
import GuideDropdown from "@/pages/home/components/guide-dropdown";
import GlitchTitle from "@/components/ui/glitch-title";
import InfoPanel from "@/pages/home/components/info-panel";
import { useData } from "@/context/data-context";
import { ExternalLink, Heart, Keyboard, Link2, Search } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import DonateModal from "@/pages/home/components/donate-modal";
import ChangelogList from "@/pages/home/components/changelog";
import QuickAccessPanel from "@/pages/home/components/quick-access-panel";

const REPO_URL = "https://github.com/thetorpedo/visao-do-oculto";
const LINKS_URL = "https://torpedolinks.web.app";

export default function Home() {
  const { poderes, rituais, equipamentos, origens, trilhas, regras, ameacas, fontes } = useData();
  const is_private = import.meta.env.VITE_MODO === "privado";
  const [show_donate, setShowDonate] = useState(false);

  const fecharDonate = useCallback(() => setShowDonate(false), []);

  const total_items =
    poderes.length + rituais.length + equipamentos.length + origens.length + trilhas.length + regras.length + ameacas.length;

  const pdfs_to_download = useMemo(
    () =>
      Object.values(fontes)
        .filter((f) => f.nomeArquivo)
        .map((f) => `/files/${f.nomeArquivo}`),
    [fontes]
  );

  return (
    <div className="flex min-h-full w-full flex-col gap-8 p-4 sm:p-8">
      <header className="mx-auto w-full max-w-5xl text-center mt-2 mb-6">
        <div className="mb-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 border-b border-dashed border-gray-400 font-special text-sm tracking-wide text-black/80 transition-colors hover:text-gray-800"
          >
            <ExternalLink className="size-3" />
            Repositório no GitHub
          </a>
          <a
            href={LINKS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 border-b border-dashed border-gray-400 font-special text-sm tracking-wide text-black/80 transition-colors hover:text-gray-800"
          >
            <Link2 className="size-3" />
            Meus links
          </a>
          <button
            onClick={() => setShowDonate(true)}
            className="flex items-center gap-1 border-b border-dashed border-gray-400 font-special text-sm tracking-wide text-black/80 transition-colors hover:text-red-600"
          >
            <Heart className="size-3" />
            Apoiar o projeto
          </button>
          <button
            onClick={() => window.dispatchEvent(new Event("open-shortcuts-modal"))}
            className="hidden sm:flex items-center gap-1 border-b border-dashed border-gray-400 font-special text-sm tracking-wide text-black/80 transition-colors hover:text-gray-800"
          >
            <Keyboard className="size-3" />
            Atalhos (?)
          </button>
        </div>
        <GlitchTitle text="VISÃO DO OCULTO" />

        <button
          onClick={() => window.dispatchEvent(new Event("open-global-search"))}
          className="group mt-2 flex h-14 w-full cursor-pointer items-center justify-between border border-gray-800 dark:border-zinc-700 bg-white/70 dark:bg-[#131615] px-4 shadow-sm transition-all hover:bg-white dark:hover:border-emerald-500/60"
        >
          <div className="flex w-full items-center text-gray-600 transition-colors group-hover:text-gray-900 dark:group-hover:text-zinc-100">
            <Search className="mr-3 size-5 shrink-0 dark:text-emerald-400" />
            <span className="truncate font-special text-sm tracking-wide sm:text-lg">
              Pesquisar entre {total_items} registros...
            </span>
          </div>
          <div className="ml-3 hidden shrink-0 items-center gap-1 sm:flex">
            <kbd className="border-2 border-dashed border-gray-700 px-1 py-0.5 font-daisy text-sm font-bold text-gray-700">
              CTRL
            </kbd>
            <span className="font-bold text-gray-700">+</span>
            <kbd className="border-2 border-dashed border-gray-700 px-1.5 py-0.5 font-daisy text-sm font-bold text-gray-700">
              K
            </kbd>
          </div>
        </button>
      </header>

      <section className="mx-auto grid w-full max-w-7xl grid-cols-1 items-stretch gap-8 md:grid-cols-2">
        <QuickAccessPanel />

        <InfoPanel title="Lista de Atualizações">
          <ChangelogList isPrivate={is_private} />
        </InfoPanel>
      </section>

      <div className="mx-auto w-full max-w-7xl space-y-8">
        {is_private && pdfs_to_download.length > 0 && <CacheDownloader pdfsParaBaixar={pdfs_to_download} />}

        <GuideDropdown />

        <p className="border-2 border-dashed border-black/40 bg-black/5 p-5 text-center font-daisy text-xs leading-relaxed tracking-wider text-black/70 uppercase md:text-sm">
          Todo o conteúdo original de Ordem Paranormal pertence à Jambô Editora e ao universo criado por Cellbit.
          <br />
          O Visão do Oculto foi desenvolvido para servir como um meio de consulta rápida para materiais e produtos que você já possui.
          <br />
          Este projeto não substitui a compra dos livros oficiais e não tem qualquer vínculo comercial com a Jambô Editora.
        </p>
      </div>

      <DonateModal open={show_donate} onClose={fecharDonate} />
    </div>
  );
}
