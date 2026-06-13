import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import type { Ocorrencia, Separador, Loja } from '@workspace/shared';
import { MOTIVOS } from './constants';

function triggerDownload(wb: XLSX.WorkBook, filename: string): void {
  XLSX.writeFile(wb, filename);
}

export function exportRankings(ocorrencias: Ocorrencia[], separadores: Separador[]): void {
  const rankS: Record<string, { qtd: number; setor: string }> = {};
  ocorrencias.forEach(o => {
    if (!rankS[o.nome]) rankS[o.nome] = { qtd: 0, setor: o.setor || 'N/A' };
    rankS[o.nome].qtd++;
  });
  const dataSep = Object.entries(rankS)
    .map(([nome, info]) => ({ Colaborador: nome, Setor: info.setor, Ocorrências: info.qtd }))
    .sort((a, b) => b.Ocorrências - a.Ocorrências);
  const wsSep = XLSX.utils.json_to_sheet(dataSep);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsSep, 'Ranking');
  triggerDownload(wb, 'Ranking.xlsx');
}

export function exportRankingOcorrencias(ocorrencias: Ocorrencia[]): void {
  const rankS: Record<string, { qtd: number; setor: string }> = {};
  ocorrencias.forEach(o => {
    if (!rankS[o.nome]) rankS[o.nome] = { qtd: 0, setor: o.setor || 'N/A' };
    rankS[o.nome].qtd++;
  });
  const data = Object.entries(rankS)
    .map(([nome, info]) => ({ Colaborador: nome, Setor: info.setor, Ocorrências: info.qtd }))
    .sort((a, b) => b.Ocorrências - a.Ocorrências);
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Ranking');
  triggerDownload(wb, 'Ranking_Ocorrencias.xlsx');
}

export function exportRankingValor(ocorrencias: Ocorrencia[]): void {
  const rankData: Record<string, Record<string, { volume: number; valor: number }>> = {};
  ocorrencias.forEach(o => {
    if (!rankData[o.nome]) rankData[o.nome] = {};
    if (!rankData[o.nome][o.motivo]) rankData[o.nome][o.motivo] = { volume: 0, valor: 0 };
    rankData[o.nome][o.motivo].volume += o.volume || 0;
    rankData[o.nome][o.motivo].valor += o.valor || 0;
  });
  const sorted = Object.entries(rankData)
    .map(([nome, motivosData]) => {
      const row: Record<string, string | number> = { Colaborador: nome };
      let totalValor = 0;
      MOTIVOS.forEach(m => {
        const d = motivosData[m];
        row[`${m} Volume`] = d?.volume || 0;
        row[`${m} Valor`] = d?.valor || 0;
        if (d) totalValor += d.valor;
      });
      row['Total R$'] = totalValor;
      return row;
    })
    .sort((a, b) => Number(b['Total R$']) - Number(a['Total R$']));
  const ws = XLSX.utils.json_to_sheet(sorted);
  ws['!cols'] = [{ wch: 25 }, ...MOTIVOS.flatMap(() => [{ wch: 10 }, { wch: 12 }]), { wch: 12 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Ranking por Valor');
  triggerDownload(wb, 'Ranking_Valor.xlsx');
}

export function exportRankingChamados(ocorrencias: Ocorrencia[]): void {
  const data = ocorrencias
    .filter(o => o.chamado)
    .map(o => ({ Chamado: o.chamado, Motivo: o.motivo, Separador: `${o.user} - ${o.nome}`, Volume: o.volume || 0, Valor: o.valor || 0 }));
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = [{ wch: 15 }, { wch: 12 }, { wch: 25 }, { wch: 8 }, { wch: 12 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Valor por Chamado');
  triggerDownload(wb, 'Valor_por_Chamado.xlsx');
}

export function exportLogsCompletos(ocorrencias: Ocorrencia[]): void {
  const ws = XLSX.utils.json_to_sheet(ocorrencias);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Histórico');
  triggerDownload(wb, 'Historico.xlsx');
}

export function exportColaboradores(separadores: Separador[]): void {
  const data = separadores.map(s => ({
    Usuário: s.user,
    Nome: s.nome,
    Setor: s.setor || 'N/A',
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = [{ wch: 15 }, { wch: 35 }, { wch: 20 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Colaboradores');
  triggerDownload(wb, 'Colaboradores.xlsx');
}

export function exportLojas(lojas: Loja[]): void {
  const data = lojas.map(l => ({ Número: l.numero, Nome: l.nome }));
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = [{ wch: 10 }, { wch: 40 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Lojas');
  triggerDownload(wb, 'Lojas.xlsx');
}

export function baixarTemplatePrecos(): void {
  const data = [{ EAN: '', Valor: '' }];
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = [{ wch: 20 }, { wch: 15 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Preços');
  triggerDownload(wb, 'Template_Precos_EAN.xlsx');
}

export function downloadChartPptx(canvasId: string): void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
  if (!canvas) return;
  const imgData = canvas.toDataURL('image/png');
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'WIDE', width: 10, height: 5.625 });
  pptx.layout = 'WIDE';
  const slide = pptx.addSlide();
  slide.addImage({ data: imgData, x: 0.3, y: 0.3, w: 9.4, h: 5.025 });
  pptx.writeFile({ fileName: `${canvasId}.pptx` });
}
