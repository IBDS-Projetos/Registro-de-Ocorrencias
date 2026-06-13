import { useEffect, useRef, useCallback, useState } from 'react';
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend, ArcElement, DoughnutController } from 'chart.js';
import type { Ocorrencia } from '@workspace/shared';
import { ChartCard } from './ChartCard';
import { useTheme } from '../../hooks/useTheme';
import { MOTIVOS } from '../../utils/constants';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend, ArcElement, DoughnutController);

interface ChartsSectionProps {
  ocorrencias: Ocorrencia[];
  graficosAberto: boolean;
  onToggleGraficos: () => void;
  exibirNumeros: boolean;
  onToggleNumeros: () => void;
  modoSeparadores: 'ocorrencias' | 'volume';
  onToggleModoSeparadores: () => void;
}

export function ChartsSection({
  ocorrencias,
  graficosAberto,
  onToggleGraficos,
  exibirNumeros,
  onToggleNumeros,
  modoSeparadores,
  onToggleModoSeparadores,
}: ChartsSectionProps) {
  const { darkMode } = useTheme();
  const chartSeparadoresRef = useRef<Chart | null>(null);
  const chartLojasRef = useRef<Chart | null>(null);
  const chartMotivosRef = useRef<Chart | null>(null);
  const chartValorSeparadoresRef = useRef<Chart | null>(null);
  const canvasSepRef = useRef<HTMLCanvasElement>(null);
  const canvasLojaRef = useRef<HTMLCanvasElement>(null);
  const canvasMotivosRef = useRef<HTMLCanvasElement>(null);
  const canvasValorSepRef = useRef<HTMLCanvasElement>(null);

  const contar = useCallback((campo: keyof Ocorrencia): Record<string, number> => {
    const acc: Record<string, number> = {};
    ocorrencias.forEach(o => { const k = String(o[campo]); acc[k] = (acc[k] || 0) + 1; });
    return acc;
  }, [ocorrencias]);

  const renderCharts = useCallback(() => {
    const isDark = darkMode;
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.15)';

    const afterDraw = (chart: Chart<'bar' | 'doughnut'>) => {
      if (!exibirNumeros) return;
      const ctx = chart.ctx;
      ctx.save();
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';

      chart.data.datasets.forEach((dataset, i) => {
        const meta = chart.getDatasetMeta(i);
        if (chart.config.type === 'doughnut') {
          meta.data.forEach((arc, idx) => {
            const val = dataset.data[idx] as number;
            const total = (dataset.data as number[]).reduce((a, b) => a + b, 0);
            const pct = ((val / total) * 100).toFixed(1);
            const angle = (arc as ArcElement).startAngle + ((arc as ArcElement).endAngle - (arc as ArcElement).startAngle) / 2;
            const radius = ((arc as ArcElement).outerRadius + (arc as ArcElement).innerRadius) / 2;
            const x = (arc as ArcElement).x + Math.cos(angle) * radius;
            const y = (arc as ArcElement).y + Math.sin(angle) * radius;
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.fillText(`${pct}%`, x, y + 4);
          });
        } else {
          meta.data.forEach((bar, idx) => {
            const val = dataset.data[idx] as number;
            if (val === 0) return;
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(val), (bar as BarElement).x, (bar as BarElement).y + 10);
          });
        }
      });
      ctx.restore();
    };

    // Destroy old charts
    if (chartSeparadoresRef.current) { chartSeparadoresRef.current.destroy(); chartSeparadoresRef.current = null; }
    if (chartLojasRef.current) { chartLojasRef.current.destroy(); chartLojasRef.current = null; }
    if (chartMotivosRef.current) { chartMotivosRef.current.destroy(); chartMotivosRef.current = null; }
    if (chartValorSeparadoresRef.current) { chartValorSeparadoresRef.current.destroy(); chartValorSeparadoresRef.current = null; }

    if (ocorrencias.length === 0) return;

    // Separadores chart
    const ctxSep = canvasSepRef.current;
    if (ctxSep) {
      let labels: string[];
      let values: number[];
      let datasetLabel: string;
      let bgColor: string;
      let borderColor: string;

      if (modoSeparadores === 'volume') {
        const acc: Record<string, number> = {};
        ocorrencias.forEach(o => { acc[o.nome] = (acc[o.nome] || 0) + (o.volume || 0); });
        const entries = Object.entries(acc).sort((a, b) => b[1] - a[1]);
        labels = entries.map(e => e[0]);
        values = entries.map(e => e[1]);
        datasetLabel = 'Volume (un.)';
        bgColor = 'rgba(139, 92, 246, 0.7)';
        borderColor = 'rgba(139, 92, 246, 1)';
      } else {
        const dadosSep = contar('nome');
        labels = Object.keys(dadosSep).sort((a, b) => dadosSep[b] - dadosSep[a]);
        values = labels.map(l => dadosSep[l]);
        datasetLabel = 'Ocorrências';
        bgColor = 'rgba(59, 130, 246, 0.7)';
        borderColor = 'rgba(59, 130, 246, 1)';
      }

      if (labels.length) {
        const yOpts: Record<string, unknown> = {
          beginAtZero: true,
          ticks: { color: textColor, font: { size: 11 } },
          grid: { color: gridColor, drawBorder: false },
        };
        if (modoSeparadores === 'ocorrencias') {
          (yOpts.ticks as Record<string, unknown>).stepSize = 1;
        }
        chartSeparadoresRef.current = new Chart(ctxSep, {
          type: 'bar',
          data: {
            labels,
            datasets: [{
              label: datasetLabel,
              data: values,
              backgroundColor: bgColor,
              borderColor,
              borderWidth: 1,
              borderRadius: 4,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: { backgroundColor: isDark ? '#1e293b' : '#fff', titleColor: textColor, bodyColor: textColor },
            },
            scales: {
              y: yOpts,
              x: { ticks: { color: textColor, font: { size: 8 }, maxRotation: 90, minRotation: 90, autoSkip: false }, grid: { display: false } },
            },
          },
          plugins: [{ afterDraw } as never],
        });
      }
    }

    // Valor Separadores chart
    const ctxValorSep = canvasValorSepRef.current;
    if (ctxValorSep) {
      const acc: Record<string, number> = {};
      ocorrencias.forEach(o => { if (o.valor != null) acc[o.nome] = (acc[o.nome] || 0) + o.valor; });
      const entries = Object.entries(acc).sort((a, b) => b[1] - a[1]);
      const labels = entries.map(e => e[0]);
      const values = entries.map(e => e[1]);
      if (labels.length) {
        chartValorSeparadoresRef.current = new Chart(ctxValorSep, {
          type: 'bar',
          data: {
            labels,
            datasets: [{
              label: 'Valor Total (R$)',
              data: values,
              backgroundColor: 'rgba(16, 185, 129, 0.7)',
              borderColor: 'rgba(16, 185, 129, 1)',
              borderWidth: 1,
              borderRadius: 4,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: isDark ? '#1e293b' : '#fff',
                titleColor: textColor,
                bodyColor: textColor,
                callbacks: { label: (ctx) => `R$ ${Number(ctx.raw).toFixed(2)}` },
              },
            },
            scales: {
              y: { beginAtZero: true, ticks: { color: textColor, font: { size: 11 }, callback: (v) => `R$${v}` }, grid: { color: gridColor, drawBorder: false } },
              x: { ticks: { color: textColor, font: { size: 8 }, maxRotation: 90, minRotation: 90, autoSkip: false }, grid: { display: false } },
            },
          },
          plugins: [{ afterDraw } as never],
        });
      }
    }

    // Lojas chart
    const ctxLoja = canvasLojaRef.current;
    if (ctxLoja) {
      const dadosLoja = contar('loja');
      const lojaLabels = Object.keys(dadosLoja).sort((a, b) => dadosLoja[b] - dadosLoja[a]);
      const lojaValues = lojaLabels.map(l => dadosLoja[l]);
      if (lojaLabels.length) {
        chartLojasRef.current = new Chart(ctxLoja, {
          type: 'bar',
          data: {
            labels: lojaLabels,
            datasets: [{
              label: 'Erros',
              data: lojaValues,
              backgroundColor: 'rgba(16, 185, 129, 0.7)',
              borderColor: 'rgba(16, 185, 129, 1)',
              borderWidth: 1,
              borderRadius: 4,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: { backgroundColor: isDark ? '#1e293b' : '#fff', titleColor: textColor, bodyColor: textColor },
            },
            scales: {
              y: { beginAtZero: true, ticks: { stepSize: 1, color: textColor, font: { size: 11 } }, grid: { color: gridColor, drawBorder: false } },
              x: { ticks: { color: textColor, font: { size: 8 }, maxRotation: 90, minRotation: 90, autoSkip: false }, grid: { display: false } },
            },
          },
          plugins: [{ afterDraw } as never],
        });
      }
    }

    // Doughnut chart
    const ctxPizza = canvasMotivosRef.current;
    if (ctxPizza) {
      const motivos = contar('motivo');
      const labels = Object.keys(motivos);
      if (labels.length) {
        const cores: Record<string, string> = { 'Avaria': '#ef4444', 'Sobras': '#f59e0b', 'Faltas': '#3b82f6' };
        chartMotivosRef.current = new Chart(ctxPizza, {
          type: 'doughnut',
          data: {
            labels,
            datasets: [{
              data: labels.map(l => motivos[l]),
              backgroundColor: labels.map(l => cores[l] || '#94a3b8'),
              borderColor: isDark ? '#1e293b' : '#fff',
              borderWidth: 2,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom',
                labels: { color: textColor, font: { size: 10 }, padding: 12, usePointStyle: true },
              },
              tooltip: {
                backgroundColor: isDark ? '#1e293b' : '#fff',
                titleColor: textColor,
                bodyColor: textColor,
                callbacks: {
                  label: (ctx) => {
                    const total = (ctx.dataset.data as number[]).reduce((a, b) => a + b, 0);
                    const val = Number(ctx.parsed);
                    return ` ${ctx.label}: ${val} (${((val / total) * 100).toFixed(1)}%)`;
                  },
                },
              },
            },
          },
          plugins: [{ afterDraw } as never],
        });
      }
    }
  }, [ocorrencias, darkMode, exibirNumeros, modoSeparadores, contar]);

  useEffect(() => {
    if (graficosAberto) {
      requestAnimationFrame(renderCharts);
    }
    return () => {
      if (chartSeparadoresRef.current) chartSeparadoresRef.current.destroy();
      if (chartLojasRef.current) chartLojasRef.current.destroy();
      if (chartMotivosRef.current) chartMotivosRef.current.destroy();
      if (chartValorSeparadoresRef.current) chartValorSeparadoresRef.current.destroy();
    };
  }, [graficosAberto, renderCharts]);

  return (
    <div className="card-white p-6">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onToggleGraficos}
          className="flex items-center gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
        >
          <svg
            id="iconeToggleGraficos"
            className="w-3 h-3 transition-transform"
            style={{ transform: graficosAberto ? 'rotate(180deg)' : 'rotate(0deg)' }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
          Gráficos
        </button>
        <button
          onClick={onToggleNumeros}
          className="text-[10px] bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 font-bold px-3 py-1.5 rounded-lg transition-colors"
        >
          {exibirNumeros ? 'Ocultar Números' : 'Mostrar Números'}
        </button>
      </div>

      {graficosAberto && (
        <div id="graficosContent" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ChartCard id="chartBarrasLojas" title="Lojas com Mais Erros">
            <canvas id="chartBarrasLojas" ref={canvasLojaRef} className="w-full h-64"></canvas>
          </ChartCard>

          <ChartCard id="chartPizzaMotivos" title="Motivos das Ocorrências">
            <div className="flex items-center justify-center h-64">
              <canvas id="chartPizzaMotivos" ref={canvasMotivosRef} className="max-h-64"></canvas>
            </div>
          </ChartCard>

          <ChartCard id="chartBarrasSeparadores" title="Separadores com Mais Ocorrências">
            <div className="mb-2">
              <button
                onClick={onToggleModoSeparadores}
                className="text-[9px] bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold px-2 py-0.5 rounded transition-colors"
              >
                {modoSeparadores === 'volume' ? 'Volume' : 'Ocorrências'}
              </button>
            </div>
            <canvas id="chartBarrasSeparadores" ref={canvasSepRef} className="w-full h-64"></canvas>
          </ChartCard>

          <ChartCard id="chartBarrasValorSeparadores" title="Separadores por Valor Total">
            <canvas id="chartBarrasValorSeparadores" ref={canvasValorSepRef} className="w-full h-64"></canvas>
          </ChartCard>
        </div>
      )}
    </div>
  );
}
