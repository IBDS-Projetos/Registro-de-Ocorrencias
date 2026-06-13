import * as XLSX from 'xlsx';

export function getPrecosEan(): Record<string, number> {
  try {
    const saved = localStorage.getItem('precosEan');
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

export function setPrecosEan(map: Record<string, number>): void {
  localStorage.setItem('precosEan', JSON.stringify(map));
}

export function importPrecosFromFile(file: File, callback: (count: number) => void): void {
  const reader = new FileReader();
  reader.onload = (ev: ProgressEvent<FileReader>) => {
    const data = new Uint8Array(ev.target!.result as ArrayBuffer);
    const workbook = XLSX.read(data, { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
    const map: Record<string, number> = {};
    json.forEach(row => {
      const ean = String(row['EAN'] || row['ean'] || '').trim();
      const valor = parseFloat(String(row['Valor'] || row['valor'] || '').replace(',', '.'));
      if (ean && !isNaN(valor)) map[ean] = valor;
    });
    setPrecosEan(map);
    callback(Object.keys(map).length);
  };
  reader.readAsArrayBuffer(file);
}

export function clearPrecosEan(): void {
  localStorage.removeItem('precosEan');
}

export function calcularValorAuto(ean: string, volume?: number): number | null {
  const precos = getPrecosEan();
  const unitario = precos[ean];
  if (unitario == null) return null;
  if (volume != null && volume > 0) return unitario * volume;
  return unitario;
}
