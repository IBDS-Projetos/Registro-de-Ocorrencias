import { useCallback, useRef } from 'react';
import type { ReactNode } from 'react';

interface ChartCardProps {
  id: string;
  title: string;
  children: ReactNode;
}

export function ChartCard({ id, title, children }: ChartCardProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  const toggleFullscreen = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    el.classList.toggle('fs-open');
    updateFsIcons();
    requestAnimationFrame(() => {
      document.querySelectorAll<HTMLElement>(`#${id}`).forEach(canvas => {
        const chart = (canvas as HTMLCanvasElement & { chart?: { resize: () => void } }).chart;
        chart?.resize();
      });
    });
  }, [id]);

  const downloadPptx = useCallback(async () => {
    const canvas = document.getElementById(id) as HTMLCanvasElement;
    if (!canvas) return;
    const imgData = canvas.toDataURL('image/png');
    const PptxGenJS = (await import('pptxgenjs')).default;
    const pptx = new PptxGenJS();
    pptx.defineLayout({ name: 'WIDE', width: 10, height: 5.625 });
    pptx.layout = 'WIDE';
    const slide = pptx.addSlide();
    slide.addImage({ data: imgData, x: 0.3, y: 0.3, w: 9.4, h: 5.025 });
    pptx.writeFile({ fileName: `${id}.pptx` });
  }, [id]);

  return (
    <div
      id={`chartWrapper${id}`}
      ref={wrapperRef}
      className="chart-wrapper card-white p-4 relative"
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          {title}
        </h3>
        <div className="flex gap-1">
          <button
            data-fs-btn
            onClick={toggleFullscreen}
            className="text-slate-400 hover:text-blue-500 transition-colors p-1"
            title="Tela cheia"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3" />
            </svg>
          </button>
          <button
            data-fs-download
            onClick={downloadPptx}
            className="text-slate-400 hover:text-emerald-500 transition-colors p-1 hidden"
            title="Download PPTX"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

function updateFsIcons() {
  document.querySelectorAll<HTMLElement>('[data-fs-btn]').forEach(btn => {
    const w = btn.closest('.chart-wrapper');
    btn.innerHTML = w?.classList.contains('fs-open')
      ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>'
      : '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>';
  });
}
