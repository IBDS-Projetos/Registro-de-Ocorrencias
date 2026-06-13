export function formatDateBR(dateStr: string): string {
  return dateStr.split('-').reverse().join('/');
}

export function formatCurrency(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatMotivoClass(motivo: string): string {
  const m = motivo.toLowerCase();
  if (m.includes('avaria')) return 'avaria';
  if (m.includes('sobra')) return 'sobra';
  if (m.includes('falta')) return 'falta';
  return 'nao-definido';
}

export function formatMotivoLabel(motivo: string): string {
  return motivo;
}

export function getMotivoColor(motivo: string): string {
  const colors: Record<string, string> = {
    'Avaria': '#ef4444',
    'Sobras': '#f59e0b',
    'Faltas': '#3b82f6',
  };
  return colors[motivo] || '#94a3b8';
}
