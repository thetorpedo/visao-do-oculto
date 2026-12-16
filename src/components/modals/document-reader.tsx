import { ChevronLeft, ChevronRight, Maximize2, Minimize2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Document, Page, pdfjs } from 'react-pdf';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

import { useData } from '@/context/data-context';
import FolderDiv from '../ui/folder-div';
import { Button } from '../ui/button';

interface DocumentReaderProps {
  fonteId: string;
  paginaImpressa: string | number;
  onClose: () => void;
  isOpen: boolean;
}

const ZOOM_MIN = 0.6;
const ZOOM_MAX = 2.0;
const ZOOM_STEP = 0.15;

function clampZoom(valor: number): number {
  return Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, valor)) * 100) / 100;
}

function DocumentReaderInner({
  fonteId,
  paginaImpressa,
  onClose,
}: Omit<DocumentReaderProps, 'isOpen'>) {
  const { fontes, getBlobUrlFonte } = useData();

  const fonte = fontes[fonteId];
  const is_image = paginaImpressa === '~' || fonte?.tipo === 'visual';
  const offset_fonte = fonte?.offset ?? 0;
  const pagina_inicial = !is_image ? Math.max(1, Number(paginaImpressa) + offset_fonte) : 0;

  const [view_mode, setViewMode] = useState<'single' | 'full'>('single');
  const [pdf_source, setPdfSource] = useState<string | Blob>('');
  const [iframe_url, setIframeUrl] = useState<string>('');
  const [pagina_atual, setPaginaAtual] = useState<number>(pagina_inicial);
  const [num_pages, setNumPages] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [input_pagina_state, setInputPaginaState] = useState({
    base: pagina_inicial,
    texto: String(pagina_inicial - offset_fonte),
  });

  const container_ref = useRef<HTMLDivElement>(null);
  const [pdf_width, setPdfWidth] = useState(850);

  const pagina_impressa_atual = pagina_atual - offset_fonte;
  const input_pagina_texto =
    input_pagina_state.base === pagina_atual ? input_pagina_state.texto : String(pagina_impressa_atual);

  const irParaPagina = useCallback(
    (nova_pagina_pdf: number) => {
      const limite_max = num_pages ?? Number.POSITIVE_INFINITY;
      const ajustada = Math.max(1, Math.min(limite_max, nova_pagina_pdf));
      setPaginaAtual(ajustada);
      setInputPaginaState({ base: ajustada, texto: String(ajustada - offset_fonte) });
      container_ref.current?.scrollTo({ top: 0 });
    },
    [num_pages, offset_fonte]
  );

  const confirmarInputPagina = useCallback(() => {
    const numero = parseInt(input_pagina_texto.trim(), 10);
    if (Number.isNaN(numero)) {
      setInputPaginaState({ base: pagina_atual, texto: String(pagina_impressa_atual) });
      return;
    }
    irParaPagina(numero + offset_fonte);
  }, [input_pagina_texto, pagina_atual, pagina_impressa_atual, irParaPagina, offset_fonte]);

  useEffect(() => {
    const overflow_anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow_anterior;
    };
  }, []);

  useEffect(() => {
    const updateWidth = () => {
      if (container_ref.current) {
        const container_width = container_ref.current.clientWidth;
        const is_mobile = window.innerWidth < 640;
        setPdfWidth(Math.min(container_width - (is_mobile ? 8 : 24), 850));
      }
    };

    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [view_mode]);

  const nome_arquivo_fonte = fontes[fonteId]?.nomeArquivo;

  useEffect(() => {
    let cancelado = false;
    let url_criada_na_memoria: string | null = null;

    const carregar = async () => {
      const url_resolvida =
        (await getBlobUrlFonte(fonteId)) ?? `/files/${nome_arquivo_fonte ?? `${fonteId}.pdf`}`;

      if (url_resolvida.startsWith("blob:")) {
        url_criada_na_memoria = url_resolvida;
      }

      if (cancelado) {
        if (url_criada_na_memoria) URL.revokeObjectURL(url_criada_na_memoria);
        return;
      }

      setPdfSource(url_resolvida);
      setIframeUrl(url_resolvida);
    };

    carregar();

    return () => {
      cancelado = true;
      if (url_criada_na_memoria) URL.revokeObjectURL(url_criada_na_memoria);
    };
  }, [fonteId, nome_arquivo_fonte, getBlobUrlFonte]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA')) return;
      if (is_image || view_mode !== 'single') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        irParaPagina(pagina_atual - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        irParaPagina(pagina_atual + 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => clampZoom(z + ZOOM_STEP));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => clampZoom(z - ZOOM_STEP));
      } else if (e.key === '0') {
        e.preventDefault();
        setZoom(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, is_image, view_mode, irParaPagina, pagina_atual]);

  const pode_voltar = pagina_atual > 1;
  const pode_avancar = num_pages === null || pagina_atual < num_pages;
  const total_impresso = num_pages !== null ? num_pages - offset_fonte : null;

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/50 backdrop-blur-md p-2 sm:p-4 transition-all duration-300 opacity-100 visible">
      <FolderDiv className="max-w-5xl h-[90dvh] lg:h-[90vh] rounded-md">
        <div className="shrink-0 text-center px-2 py-2 mb-2 border-b-2 border-black/40 border-dashed text-black/90 uppercase font-daisy tracking-wider text-xs md:text-sm leading-relaxed flex flex-row items-center justify-between gap-2">
          <div className="flex gap-2 items-center truncate min-w-0">
            <span className="font-special text-sm sm:text-lg mt-0.5 truncate">
              {is_image
                ? `IMAGEM // ${fonteId}`
                : view_mode === 'single'
                  ? `${fonteId} - Pág. ${pagina_impressa_atual}`
                  : `${fonteId} - Completo`}
            </span>
          </div>

          <div className="flex flex-row gap-1.5 sm:gap-2 shrink-0">
            {!is_image && (
              <Button
                onClick={() => setViewMode(view_mode === 'single' ? 'full' : 'single')}
                variant="outline"
                size="sm"
                className="uppercase px-2! sm:px-3!"
                title={view_mode === 'single' ? 'Ver arquivo completo' : 'Voltar ao modo página'}
              >
                {view_mode === 'single' ? (
                  <>
                    <Maximize2 className="size-3.5 sm:hidden" />
                    <span className="hidden sm:inline shrink-0">Ver arquivo completo</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="size-3.5 sm:hidden" />
                    <span className="hidden sm:inline shrink-0">Voltar</span>
                  </>
                )}
              </Button>
            )}

            <Button onClick={onClose} size="sm" className="px-2! sm:px-3!">
              <span className="hidden sm:inline">FECHAR</span>
              <span>
                <X className="size-3.5" />
              </span>
            </Button>
          </div>
        </div>

        {!is_image && view_mode === 'single' && (
          <div className="shrink-0 mb-2 flex flex-wrap items-center justify-between gap-2 border  border-black/30 bg-black/5 dark:bg-[#131615] px-2.5 py-1.5 text-xs">
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon-xs"
                disabled={!pode_voltar}
                onClick={() => irParaPagina(pagina_atual - 1)}
                title="Página anterior (←)"
                aria-label="Página anterior"
              >
                <ChevronLeft className="size-3.5" />
              </Button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  confirmarInputPagina();
                }}
                className="flex items-center gap-1 font-special text-xs text-gray-800 dark:text-zinc-200"
              >
                <span className="hidden sm:inline uppercase text-[11px] opacity-75">Pág.</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={input_pagina_texto}
                  onChange={(e) =>
                    setInputPaginaState({ base: pagina_atual, texto: e.target.value })
                  }
                  onBlur={confirmarInputPagina}
                  aria-label="Número da página"
                  className="h-6 w-12 border border-gray-500 bg-white/80 dark:bg-[#121514] text-center font-mono text-xs font-bold text-gray-900 dark:text-zinc-100 outline-none focus:border-black dark:focus:border-emerald-400"
                />
                {total_impresso !== null && (
                  <span className="font-mono text-[11px] text-gray-600 dark:text-zinc-400">
                    / {total_impresso}
                  </span>
                )}
              </form>

              <Button
                variant="outline"
                size="icon-xs"
                disabled={!pode_avancar}
                onClick={() => irParaPagina(pagina_atual + 1)}
                title="Próxima página (→)"
                aria-label="Próxima página"
              >
                <ChevronRight className="size-3.5" />
              </Button>

              {pagina_atual !== pagina_inicial && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => irParaPagina(pagina_inicial)}
                  title={`Voltar para a página original (${paginaImpressa})`}
                  className="ml-1 uppercase text-[11px] gap-1"
                >
                  <RotateCcw className="size-3" />
                  <span className="hidden sm:inline">Original ({paginaImpressa})</span>
                </Button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-xs"
                disabled={zoom <= ZOOM_MIN}
                onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
                title="Diminuir zoom (-)"
                aria-label="Diminuir zoom"
              >
                <ZoomOut className="size-3.5" />
              </Button>

              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Resetar zoom (0)"
                className="min-w-11 px-1.5 py-0.5 font-mono text-[11px] font-bold text-gray-800 dark:text-zinc-200 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                {Math.round(zoom * 100)}%
              </button>

              <Button
                variant="outline"
                size="icon-xs"
                disabled={zoom >= ZOOM_MAX}
                onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
                title="Aumentar zoom (+)"
                aria-label="Aumentar zoom"
              >
                <ZoomIn className="size-3.5" />
              </Button>
            </div>
          </div>
        )}

        <div
          ref={container_ref}
          className="flex-1 min-h-0 overflow-auto w-full mx-auto shadow-sm bg-black/80 border-gray-800 border scrollbar-thumb-white relative"
        >
          {pdf_source && (
            <div className="animate-in fade-in zoom-in-95 min-h-full duration-300 w-fit min-w-full flex items-start justify-center p-2">
              {is_image ? (
                <img
                  src={pdf_source as string}
                  alt={fonteId}
                  className="max-w-full max-h-full object-contain border border-white/5 my-auto"
                />
              ) : view_mode === 'single' ? (
                <Document
                  file={pdf_source}
                  onLoadSuccess={({ numPages: total }) => setNumPages(total)}
                  loading={
                    <div className="font-special animate-pulse w-full h-full pt-20 text-center text-white text-sm px-4">
                      Carregando Fonte...
                    </div>
                  }
                >
                  <Page
                    pageNumber={pagina_atual}
                    width={Math.round(pdf_width * zoom)}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                    className="bg-white mx-auto shadow-lg"
                  />
                </Document>
              ) : (
                <iframe
                  src={`${iframe_url}#page=${pagina_atual}`}
                  className="w-full h-full min-h-[75vh] border-none invert-[0.05] contrast-[1.1]"
                  title="Leitor Completo"
                />
              )}
            </div>
          )}
        </div>
      </FolderDiv>

      <div className="absolute inset-0 -z-10 cursor-default" onClick={onClose}></div>
    </div>
  );
}

export default function DocumentReader({
  fonteId,
  paginaImpressa,
  isOpen,
  onClose,
}: DocumentReaderProps) {
  if (typeof document === 'undefined' || !isOpen) return null;

  return createPortal(
    <DocumentReaderInner
      key={`${fonteId}:${paginaImpressa}`}
      fonteId={fonteId}
      paginaImpressa={paginaImpressa}
      onClose={onClose}
    />,
    document.body
  );
}