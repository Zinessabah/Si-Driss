import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Maximize2,
  RefreshCw,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { OfficialSourceRef } from '../types/chat';
import { getAccessToken } from '../hooks/useApiKey';

interface OfficialExamPageViewerProps {
  source: OfficialSourceRef;
  onPreviewImage?: (preview: { url: string; name: string }) => void;
  /** Demande de saut vers une page (citation [p.N] cliquée dans la réponse). */
  jumpToPage?: { page: number; nonce: number } | null;
}

let workerInitialized = false;

/** 100 % standard PDF (96 DPI / 72 pt). */
const CSS_UNITS = 96 / 72;
/** Plafond mémoire canvas pour rester fluide et sûr sur mobile / Safari même à 400 %. */
const MAX_CANVAS_PIXELS = 14_000_000;
const INLINE_ZOOM_STEPS = [1, 1.25, 1.5, 1.75, 2, 2.5, 3];
const FULLSCREEN_ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4];

type InlineZoomSetting = 'fit' | number;
type FullscreenZoomSetting = 'fit-width' | 'fit-page' | number;

/**
 * Rend une page PDF.js sur un canvas à l'échelle CSS demandée avec gestion HiDPI sécurisée.
 */
async function renderPdfPageToCanvas(params: {
  page: any;
  canvas: HTMLCanvasElement;
  pdfScale: number;
  fitResponsiveCss: boolean;
  cancelRef: React.MutableRefObject<any>;
}): Promise<void> {
  const { page, canvas, pdfScale, fitResponsiveCss, cancelRef } = params;

  if (cancelRef.current) {
    try {
      cancelRef.current.cancel();
    } catch {}
    cancelRef.current = null;
  }

  const viewport = page.getViewport({ scale: pdfScale });
  const rawDpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelArea = Math.max(1, viewport.width * viewport.height);
  const maxAllowedDpr = Math.sqrt(MAX_CANVAS_PIXELS / pixelArea);
  const outputScale = Math.max(1, Math.min(rawDpr, maxAllowedDpr));

  canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
  canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));

  if (fitResponsiveCss) {
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
  } else {
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();

  const renderTask = page.render({
    canvasContext: ctx,
    viewport,
    transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
  });
  cancelRef.current = renderTask;
  await renderTask.promise;
}

/**
 * Affiche fidèlement la/les page(s) exacte(s) du document PDF officiel de l'Examen National
 * directement dans la bulle de réponse de Si Driss via pdfjs-dist, avec zoom vectoriel inline
 * et liseuse plein écran haute définition (jusqu'à 400 %, ajuster largeur, drag-to-pan).
 */
export const OfficialExamPageViewer: React.FC<OfficialExamPageViewerProps> = ({
  source,
  jumpToPage,
}) => {
  const initialPage = source.pages?.[0] && source.pages[0] >= 1 ? source.pages[0] : 1;
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [totalPages, setTotalPages] = useState<number>(Math.max(1, source.totalPages || 1));
  const [expanded, setExpanded] = useState<boolean>(true);
  const [rendering, setRendering] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [pdfReadyVersion, setPdfReadyVersion] = useState<number>(0);

  // Zoom inline dans la bulle du chat
  const [inlineZoom, setInlineZoom] = useState<InlineZoomSetting>('fit');

  // Liseuse Plein Écran (zoom haute définition jusqu'à 400 %)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fsZoomSetting, setFsZoomSetting] = useState<FullscreenZoomSetting>('fit-width');
  const [fsRendering, setFsRendering] = useState<boolean>(false);
  const [fsContainerSize, setFsContainerSize] = useState<{ width: number; height: number }>({
    width: 1024,
    height: 768,
  });
  const [fsBasePageSize, setFsBasePageSize] = useState<{ width: number; height: number } | null>(null);
  const [isPanning, setIsPanning] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inlineContainerRef = useRef<HTMLDivElement | null>(null);
  const fsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fsScrollRef = useRef<HTMLDivElement | null>(null);
  const panStartRef = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number } | null>(null);

  const pdfDocRef = useRef<any>(null);
  const inlineRenderTaskRef = useRef<any>(null);
  const fsRenderTaskRef = useRef<any>(null);

  const pdfUrl = `/api/documents/official/pdf?name=${encodeURIComponent(
    source.relativePath || source.name
  )}`;

  // Réinitialise page & zoom si le document source change
  useEffect(() => {
    setCurrentPage(source.pages?.[0] && source.pages[0] >= 1 ? source.pages[0] : 1);
    setTotalPages(Math.max(1, source.totalPages || 1));
    setInlineZoom('fit');
  }, [source.name, source.relativePath, source.totalPages, source.pages]);

  // Saut vers une page demandée par une citation [p.N] cliquée dans la réponse.
  useEffect(() => {
    if (!jumpToPage) return;
    const target = Math.max(1, Math.min(totalPages, jumpToPage.page));
    setCurrentPage(target);
    setExpanded(true);
  }, [jumpToPage?.nonce, jumpToPage?.page, totalPages]);

  // Charge le document PDF une fois quand la carte est dépliée (réutilisé par la vue inline et plein écran)
  useEffect(() => {
    if (!expanded && !isFullscreen) return;

    let cancelled = false;
    setErrorMsg('');

    const ensureDocument = async () => {
      try {
        const [pdfjsLib, workerMod] = await Promise.all([
          import('pdfjs-dist'),
          import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
        ]);

        if (!workerInitialized) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
          workerInitialized = true;
        }

        if (!pdfDocRef.current || pdfDocRef.current._sourceUrl !== pdfUrl) {
          if (pdfDocRef.current) {
            try {
              await pdfDocRef.current.destroy();
            } catch {}
            pdfDocRef.current = null;
          }

          const accessToken = getAccessToken();
          const loadingTask = pdfjsLib.getDocument({
            url: pdfUrl,
            httpHeaders: accessToken ? { 'x-access-token': accessToken } : undefined,
            disableAutoFetch: true,
            disableStream: false,
          });
          const doc = await loadingTask.promise;
          if (cancelled) {
            await doc.destroy().catch(() => {});
            return;
          }
          (doc as any)._sourceUrl = pdfUrl;
          pdfDocRef.current = doc;
          setTotalPages(doc.numPages || source.totalPages || 1);
          setPdfReadyVersion((v) => v + 1);
        }
      } catch (err: any) {
        if (cancelled) return;
        console.warn('[OfficialExamPageViewer] Erreur chargement PDF:', err);
        setErrorMsg("Impossible d'afficher l'aperçu de cette page.");
        setRendering(false);
        setFsRendering(false);
      }
    };

    void ensureDocument();

    return () => {
      cancelled = true;
    };
  }, [pdfUrl, expanded, isFullscreen, source.totalPages]);

  // Rendu inline dans la bulle de chat (avec support zoom vectoriel)
  useEffect(() => {
    if (!expanded) return;
    const doc = pdfDocRef.current;
    if (!doc || doc._sourceUrl !== pdfUrl) {
      setRendering(true);
      return;
    }

    let cancelled = false;
    setRendering(true);

    const renderInline = async () => {
      try {
        const safePage = Math.max(1, Math.min(doc.numPages || 1, currentPage));
        if (safePage !== currentPage) {
          setCurrentPage(safePage);
        }

        const page = await doc.getPage(safePage);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        setFsBasePageSize({ width: baseViewport.width, height: baseViewport.height });

        const canvas = canvasRef.current;
        if (!canvas) return;

        let targetScale: number;
        if (inlineZoom === 'fit') {
          const boxWidth = inlineContainerRef.current?.clientWidth || 680;
          const fitScale = Math.max(1.25, (boxWidth - 16) / Math.max(1, baseViewport.width));
          targetScale = Math.min(2.2, fitScale);
        } else {
          const boxWidth = inlineContainerRef.current?.clientWidth || 680;
          const baseFitScale = Math.max(1.0, (boxWidth - 24) / Math.max(1, baseViewport.width));
          targetScale = Math.max(CSS_UNITS, baseFitScale) * inlineZoom;
        }

        await renderPdfPageToCanvas({
          page,
          canvas,
          pdfScale: targetScale,
          fitResponsiveCss: inlineZoom === 'fit',
          cancelRef: inlineRenderTaskRef,
        });

        if (!cancelled) {
          setRendering(false);
        }
      } catch (err: any) {
        if (cancelled || err?.name === 'RenderingCancelledException') return;
        console.warn('[OfficialExamPageViewer] Erreur rendu PDF inline:', err);
        setErrorMsg("Impossible d'afficher l'aperçu de cette page.");
        setRendering(false);
      }
    };

    void renderInline();

    return () => {
      cancelled = true;
      if (inlineRenderTaskRef.current) {
        try {
          inlineRenderTaskRef.current.cancel();
        } catch {}
        inlineRenderTaskRef.current = null;
      }
    };
  }, [pdfUrl, currentPage, expanded, inlineZoom, pdfReadyVersion]);

  // Observe la taille réelle de la zone plein écran pour ajuster Largeur / Page entière avec précision
  useEffect(() => {
    if (!isFullscreen) return;
    const el = fsScrollRef.current;
    if (!el) return;

    const updateSize = () => {
      setFsContainerSize({
        width: Math.max(320, el.clientWidth),
        height: Math.max(240, el.clientHeight),
      });
    };

    updateSize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    observer?.observe(el);
    window.addEventListener('resize', updateSize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [isFullscreen]);

  // Calcule l'échelle PDF effective en mode Plein Écran
  const computeFullscreenPdfScale = useCallback(
    (setting: FullscreenZoomSetting, pageSize: { width: number; height: number } | null): number => {
      if (typeof setting === 'number') {
        return setting * CSS_UNITS;
      }
      const pw = pageSize?.width || 595;
      const ph = pageSize?.height || 842;
      const availW = Math.max(300, fsContainerSize.width - 48);
      const availH = Math.max(220, fsContainerSize.height - 48);

      if (setting === 'fit-page') {
        return Math.max(0.4, Math.min(4 * CSS_UNITS, Math.min(availW / pw, availH / ph)));
      }
      // 'fit-width' : largeur confortable (jusqu'à 1200 px max par défaut sur ultra-wide, ou pleine largeur sur mobile/laptop)
      const comfortableWidth = Math.min(availW, 1280);
      return Math.max(0.75, Math.min(4 * CSS_UNITS, comfortableWidth / pw));
    },
    [fsContainerSize.width, fsContainerSize.height]
  );

  // Rendu haute définition PDF.js dans la liseuse Plein Écran
  useEffect(() => {
    if (!isFullscreen) return;
    const doc = pdfDocRef.current;
    if (!doc || doc._sourceUrl !== pdfUrl) {
      setFsRendering(true);
      return;
    }

    let cancelled = false;
    setFsRendering(true);

    const renderFullscreen = async () => {
      try {
        const safePage = Math.max(1, Math.min(doc.numPages || 1, currentPage));
        const page = await doc.getPage(safePage);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const pageDims = { width: baseViewport.width, height: baseViewport.height };
        setFsBasePageSize(pageDims);

        const canvas = fsCanvasRef.current;
        if (!canvas) return;

        const targetScale = computeFullscreenPdfScale(fsZoomSetting, pageDims);

        await renderPdfPageToCanvas({
          page,
          canvas,
          pdfScale: targetScale,
          fitResponsiveCss: false,
          cancelRef: fsRenderTaskRef,
        });

        if (!cancelled) {
          setFsRendering(false);
        }
      } catch (err: any) {
        if (cancelled || err?.name === 'RenderingCancelledException') return;
        console.warn('[OfficialExamPageViewer] Erreur rendu plein écran:', err);
        setFsRendering(false);
      }
    };

    void renderFullscreen();

    return () => {
      cancelled = true;
      if (fsRenderTaskRef.current) {
        try {
          fsRenderTaskRef.current.cancel();
        } catch {}
        fsRenderTaskRef.current = null;
      }
    };
  }, [isFullscreen, pdfUrl, currentPage, fsZoomSetting, computeFullscreenPdfScale, pdfReadyVersion]);

  // Libération explicite de la mémoire PDF.js à la destruction du composant
  useEffect(() => {
    return () => {
      if (inlineRenderTaskRef.current) {
        try { inlineRenderTaskRef.current.cancel(); } catch {}
      }
      if (fsRenderTaskRef.current) {
        try { fsRenderTaskRef.current.cancel(); } catch {}
      }
      if (pdfDocRef.current) {
        try { pdfDocRef.current.destroy(); } catch {}
        pdfDocRef.current = null;
      }
      if (canvasRef.current) {
        canvasRef.current.width = 0;
        canvasRef.current.height = 0;
      }
      if (fsCanvasRef.current) {
        fsCanvasRef.current.width = 0;
        fsCanvasRef.current.height = 0;
      }
    };
  }, []);

  const currentFsScale = computeFullscreenPdfScale(fsZoomSetting, fsBasePageSize);
  const currentFsRatio = currentFsScale / CSS_UNITS;
  const currentFsPercent = Math.round(currentFsRatio * 100);

  const stepFullscreenZoom = useCallback(
    (direction: 1 | -1) => {
      const ratioNow = computeFullscreenPdfScale(fsZoomSetting, fsBasePageSize) / CSS_UNITS;
      if (direction > 0) {
        const next = FULLSCREEN_ZOOM_STEPS.find((s) => s > ratioNow + 0.05);
        setFsZoomSetting(next ?? FULLSCREEN_ZOOM_STEPS[FULLSCREEN_ZOOM_STEPS.length - 1]);
      } else {
        const prev = [...FULLSCREEN_ZOOM_STEPS].reverse().find((s) => s < ratioNow - 0.05);
        setFsZoomSetting(prev ?? FULLSCREEN_ZOOM_STEPS[0]);
      }
    },
    [computeFullscreenPdfScale, fsZoomSetting, fsBasePageSize]
  );

  const stepInlineZoom = (direction: 1 | -1) => {
    if (inlineZoom === 'fit') {
      if (direction > 0) setInlineZoom(1.5);
      return;
    }
    if (direction > 0) {
      const next = INLINE_ZOOM_STEPS.find((s) => s > inlineZoom + 0.01);
      if (next) setInlineZoom(next);
    } else {
      const prev = [...INLINE_ZOOM_STEPS].reverse().find((s) => s < inlineZoom - 0.01);
      setInlineZoom(prev && prev > 1 ? prev : 'fit');
    }
  };

  // Navigation clavier & raccourcis en Plein Écran (sur window capture pour éviter de fermer une modale parente)
  useEffect(() => {
    if (!isFullscreen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsFullscreen(false);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentPage((p) => Math.min(totalPages, p + 1));
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        stepFullscreenZoom(1);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        stepFullscreenZoom(-1);
      } else if (e.key === '0') {
        e.preventDefault();
        setFsZoomSetting('fit-width');
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isFullscreen, totalPages, stepFullscreenZoom]);

  // Empêche le scroll de l'arrière-plan tant que la liseuse plein écran est ouverte
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  const handleOpenFullscreen = () => {
    setFsZoomSetting(typeof inlineZoom === 'number' && inlineZoom > 1.5 ? inlineZoom : 'fit-width');
    setIsFullscreen(true);
  };

  // Zoom à la molette (Ctrl / Cmd + scroll) dans la liseuse plein écran
  const handleFullscreenWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    stepFullscreenZoom(e.deltaY < 0 ? 1 : -1);
  };

  // Glisser-déposer (drag-to-pan) pour parcourir facilement une page zoomée
  const handlePanMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = fsScrollRef.current;
    if (!el) return;
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
    setIsPanning(true);
  };

  const handlePanMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const start = panStartRef.current;
    const el = fsScrollRef.current;
    if (!start || !el) return;
    el.scrollLeft = start.scrollLeft - (e.clientX - start.x);
    el.scrollTop = start.scrollTop - (e.clientY - start.y);
  };

  const endPanning = () => {
    panStartRef.current = null;
    setIsPanning(false);
  };

  const isCourse = source.category === 'cours';
  const isSeries = source.category === 'series';
  const isCadre = source.category === 'cadres';
  const categoryBadge = isCourse
    ? 'COURS'
    : isSeries
    ? 'SÉRIE'
    : isCadre
    ? 'CADRE'
    : null;
  const headerTitlePrefix = isCourse
    ? 'Cours Officiel'
    : isSeries
    ? 'Série Officielle'
    : isCadre
    ? 'Cadre Officiel'
    : 'Extrait Officiel';

  const labelParts = [
    source.branch && source.branch !== 'ALL' ? `2BAC ${source.branch}` : null,
    categoryBadge,
    source.year ? String(source.year) : null,
    source.session || null,
    source.topic ? source.topic.toUpperCase() : null,
  ].filter(Boolean);

  const inlineZoomLabel = inlineZoom === 'fit' ? 'Ajusté' : `${Math.round(inlineZoom * 100)}%`;

  return (
    <div className="my-2.5 rounded-2xl bg-[#18191b] border border-[#3c4043]/80 shadow-lg overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#1e1f20] border-b border-[#282a2c]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
            <FileText className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-[#e3e3e3] truncate max-w-[210px] sm:max-w-[300px]">
                {headerTitlePrefix} : {source.name}
              </span>
              {source.adapte && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold">
                  Sujet adapté (2PC)
                </span>
              )}
              {labelParts.length > 0 && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 font-medium">
                  {labelParts.join(' · ')}
                </span>
              )}
            </div>
            <p className="text-[10px] text-[#8e918f]">
              {source.pages.length > 1
                ? isCourse
                  ? `Pages du cours : ${source.pages.join(', ')} sur ${totalPages}`
                  : `Pages de l'exercice : ${source.pages.join(', ')} sur ${totalPages}`
                : `Page ciblée : ${source.pages[0] || 1} sur ${totalPages}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {expanded && !errorMsg && (
            <button
              type="button"
              onClick={handleOpenFullscreen}
              className="px-2 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 hover:text-white transition flex items-center gap-1 text-[11px] font-medium"
              title="Ouvrir la liseuse plein écran (zoom jusqu'à 400 %)"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Plein écran</span>
            </button>
          )}
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg hover:bg-[#282a2c] text-[#c4c7c5] hover:text-white transition flex items-center gap-1 text-[11px]"
            title={isCourse ? 'Ouvrir le cours PDF officiel complet' : 'Ouvrir le sujet PDF officiel complet'}
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PDF</span>
          </a>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="p-1.5 rounded-lg hover:bg-[#282a2c] text-[#c4c7c5] hover:text-white transition"
            title={expanded ? "Masquer l'extrait PDF" : "Afficher l'extrait PDF"}
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Rendered Page Body */}
      {expanded && (
        <div className="p-3 bg-[#111214] space-y-2.5">
          {/* Page & Inline Zoom Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Pagination */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1 rounded-lg bg-[#1e1f20] border border-[#3c4043] text-[#e3e3e3] disabled:opacity-35 hover:bg-[#282a2c] transition"
                  title="Page précédente"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-[11px] font-medium text-[#c4c7c5]">
                  Page {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1 rounded-lg bg-[#1e1f20] border border-[#3c4043] text-[#e3e3e3] disabled:opacity-35 hover:bg-[#282a2c] transition"
                  title="Page suivante"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Contrôles de zoom inline dans le chat */}
              <div className="flex items-center gap-0.5 bg-[#1e1f20] border border-[#3c4043] rounded-lg p-0.5">
                <button
                  type="button"
                  disabled={inlineZoom === 'fit'}
                  onClick={() => stepInlineZoom(-1)}
                  className="p-1 rounded text-[#e3e3e3] disabled:opacity-35 hover:bg-[#282a2c] transition"
                  title="Réduire le zoom"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setInlineZoom((z) => (z === 'fit' ? 1.5 : 'fit'))}
                  className="px-1.5 py-0.5 rounded text-[11px] font-mono text-[#c4c7c5] hover:text-white hover:bg-[#282a2c] transition min-w-[52px] text-center"
                  title={inlineZoom === 'fit' ? 'Passer à 150 %' : 'Réajuster au cadre'}
                >
                  {inlineZoomLabel}
                </button>
                <button
                  type="button"
                  disabled={typeof inlineZoom === 'number' && inlineZoom >= INLINE_ZOOM_STEPS[INLINE_ZOOM_STEPS.length - 1]}
                  onClick={() => stepInlineZoom(1)}
                  className="p-1 rounded text-[#e3e3e3] disabled:opacity-35 hover:bg-[#282a2c] transition"
                  title="Zoomer directement dans le chat (jusqu'à 300 %)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick Page Selector (exercise/course pages highlighted) */}
            <div className="flex items-center flex-wrap gap-1">
              {(totalPages <= 15
                ? Array.from({ length: totalPages }, (_, i) => i + 1)
                : source.pages
              ).map((pNum) => {
                const isActive = pNum === currentPage;
                const isTarget = source.pages.includes(pNum);
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setCurrentPage(pNum)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition border ${
                      isActive
                        ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                        : isTarget
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                        : 'bg-[#1e1f20] border-[#282a2c] text-[#8e918f] hover:text-[#e3e3e3]'
                    }`}
                    title={
                      isTarget
                        ? isCourse
                          ? 'Page du cours ciblée'
                          : "Page de l'exercice détecté"
                        : `Aller à la page ${pNum}`
                    }
                  >
                    p.{pNum}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Canvas Container */}
          <div
            ref={inlineContainerRef}
            className={`relative rounded-xl border border-[#282a2c] bg-white/95 ${
              inlineZoom === 'fit'
                ? 'flex justify-center overflow-hidden'
                : 'overflow-auto max-h-[72vh] p-2 bg-[#161719]'
            }`}
          >
            {rendering && (
              <div className="sticky inset-0 z-10 flex items-center justify-center bg-[#111214]/70 backdrop-blur-[1px] min-h-[120px] w-full">
                <div className="flex items-center gap-2 text-xs text-[#e3e3e3] px-3 py-1.5 rounded-full bg-[#1e1f20] border border-[#3c4043]">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
                  <span>Chargement de la page officielle…</span>
                </div>
              </div>
            )}

            {errorMsg ? (
              <div className="p-6 text-center bg-[#18191b] text-xs text-rose-300 w-full space-y-2">
                <p>{errorMsg}</p>
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#282a2c] text-[#e3e3e3] hover:bg-[#3c4043] transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Ouvrir le PDF directement
                </a>
              </div>
            ) : inlineZoom === 'fit' ? (
              <canvas
                ref={canvasRef}
                onClick={handleOpenFullscreen}
                className="w-full h-auto max-h-[580px] object-contain cursor-zoom-in block"
                title="Cliquer pour ouvrir en plein écran confortable"
              />
            ) : (
              <div className="w-max min-w-full flex justify-center">
                <canvas
                  ref={canvasRef}
                  className="block shadow-xl rounded bg-white shrink-0"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Liseuse Plein Écran Haute Définition (via Portal) */}
      {isFullscreen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Lecture plein écran : ${source.name}`}
            className="fixed inset-0 z-[80] bg-[#0b0c0e]/95 backdrop-blur-sm flex flex-col animate-in fade-in"
          >
            {/* Barre d'outils Plein Écran */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 bg-[#18191b] border-b border-[#282a2c] shrink-0">
              {/* Titre + Pagination */}
              <div className="flex items-center gap-3 min-w-0 flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-white truncate max-w-[180px] sm:max-w-[300px]">
                    {source.name}
                  </span>
                </div>

                <div className="flex items-center gap-1 bg-[#111214] border border-[#282a2c] rounded-lg p-0.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded text-[#e3e3e3] disabled:opacity-35 hover:bg-[#282a2c] transition"
                    title="Page précédente (Flèche gauche)"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 text-xs font-medium text-[#e3e3e3] whitespace-nowrap">
                    Page {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded text-[#e3e3e3] disabled:opacity-35 hover:bg-[#282a2c] transition"
                    title="Page suivante (Flèche droite)"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Contrôles de zoom haute précision */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <div className="hidden md:flex items-center gap-1 bg-[#111214] border border-[#282a2c] rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setFsZoomSetting('fit-page')}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition ${
                      fsZoomSetting === 'fit-page'
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                        : 'text-[#9aa0a6] hover:text-white hover:bg-[#282a2c]'
                    }`}
                    title="Afficher la page entière"
                  >
                    Page entière
                  </button>
                  <button
                    type="button"
                    onClick={() => setFsZoomSetting('fit-width')}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition ${
                      fsZoomSetting === 'fit-width'
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                        : 'text-[#9aa0a6] hover:text-white hover:bg-[#282a2c]'
                    }`}
                    title="Adapter à la largeur de l'écran (Touche 0)"
                  >
                    Largeur
                  </button>
                  {[1.5, 2, 3].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFsZoomSetting(preset)}
                      className={`px-2 py-1 rounded text-[11px] font-mono transition ${
                        typeof fsZoomSetting === 'number' && Math.abs(fsZoomSetting - preset) < 0.01
                          ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                          : 'text-[#9aa0a6] hover:text-white hover:bg-[#282a2c]'
                      }`}
                    >
                      {Math.round(preset * 100)}%
                    </button>
                  ))}
                </div>

                {/* Boutons - / % / + */}
                <div className="flex items-center gap-0.5 bg-[#111214] border border-[#3c4043] rounded-lg p-0.5">
                  <button
                    type="button"
                    disabled={currentFsRatio <= FULLSCREEN_ZOOM_STEPS[0] + 0.02}
                    onClick={() => stepFullscreenZoom(-1)}
                    className="p-1.5 rounded text-white disabled:opacity-35 hover:bg-[#282a2c] transition"
                    title="Dézoomer (Touche -)"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFsZoomSetting('fit-width')}
                    className="px-2 py-1 rounded text-xs font-mono text-white hover:bg-[#282a2c] transition min-w-[54px] text-center"
                    title="Réinitialiser en largeur confortable (Touche 0)"
                  >
                    {currentFsPercent}%
                  </button>
                  <button
                    type="button"
                    disabled={currentFsRatio >= FULLSCREEN_ZOOM_STEPS[FULLSCREEN_ZOOM_STEPS.length - 1] - 0.02}
                    onClick={() => stepFullscreenZoom(1)}
                    className="p-1.5 rounded text-white disabled:opacity-35 hover:bg-[#282a2c] transition"
                    title="Zoomer jusqu'à 400 % (Touche +)"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFsZoomSetting('fit-width')}
                  className="md:hidden p-1.5 rounded-lg bg-[#202124] hover:bg-[#282a2c] text-[#e3e3e3] border border-[#3c4043] transition"
                  title="Ajuster à la largeur"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-[#202124] hover:bg-[#282a2c] text-[#e3e3e3] border border-[#3c4043] text-xs flex items-center gap-1.5 transition"
                  title="Ouvrir le PDF complet dans un nouvel onglet"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ouvrir PDF</span>
                </a>

                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-500/40 text-xs font-semibold flex items-center gap-1 transition"
                  title="Fermer la liseuse (Échap)"
                >
                  <X className="w-4 h-4" />
                  <span className="hidden sm:inline">Fermer</span>
                </button>
              </div>
            </div>

            {/* Zone scrollable haute définition avec drag-to-pan et Ctrl+Molette */}
            <div
              ref={fsScrollRef}
              onWheel={handleFullscreenWheel}
              onMouseDown={handlePanMouseDown}
              onMouseMove={handlePanMouseMove}
              onMouseUp={endPanning}
              onMouseLeave={endPanning}
              className={`relative flex-1 overflow-auto p-3 sm:p-6 select-none ${
                isPanning ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {fsRendering && (
                <div className="fixed bottom-5 right-5 z-20 flex items-center gap-2 text-xs text-white px-3.5 py-2 rounded-full bg-[#18191b]/95 border border-[#3c4043] shadow-xl pointer-events-none">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
                  <span>Rendu haute définition…</span>
                </div>
              )}

              <div className="w-max min-w-full min-h-full flex items-start justify-center">
                <canvas
                  ref={fsCanvasRef}
                  className="bg-white rounded-lg shadow-2xl border border-[#3c4043] shrink-0"
                />
              </div>
            </div>

            {/* Barre d'aide discrète en bas */}
            <div className="px-4 py-1.5 bg-[#18191b] border-t border-[#282a2c] text-[10px] text-[#8e918f] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span>Astuce : cliquez-glissez pour déplacer la page zoomée · Ctrl/Cmd + molette pour ajuster le zoom · Flèches ←/→ pour changer de page</span>
              {source.pages.length > 0 && (
                <div className="flex items-center gap-1">
                  <span>Pages ciblées :</span>
                  {source.pages.map((pNum) => (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => setCurrentPage(pNum)}
                      className={`px-1.5 py-0.5 rounded font-mono transition ${
                        pNum === currentPage
                          ? 'bg-sky-500/30 text-sky-200 border border-sky-400/50'
                          : 'bg-[#202124] text-amber-300 hover:bg-[#282a2c]'
                      }`}
                    >
                      p.{pNum}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
