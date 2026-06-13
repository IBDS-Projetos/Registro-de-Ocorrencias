import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { supabase } from '@workspace/shared';
import type { Ocorrencia, Separador, Loja } from '@workspace/shared';
import { useToast } from '../hooks/useToast';

interface DashboardContextType {
  ocorrencias: Ocorrencia[];
  separadores: Separador[];
  lojas: Loja[];
  loading: boolean;
  abaAtiva: 'ocorrencias' | 'valor' | 'chamados';
  setAbaAtiva: (aba: 'ocorrencias' | 'valor' | 'chamados') => void;
  editOccId: string | null;
  setEditOccId: (id: string | null) => void;
  pendenciaDuplicidade: Omit<Ocorrencia, 'id' | 'created_at'> | null;
  setPendenciaDuplicidade: (val: Omit<Ocorrencia, 'id' | 'created_at'> | null) => void;
  ultimoFiltroConfirmado: { inicio: string; fim: string };
  setUltimoFiltroConfirmado: (val: { inicio: string; fim: string }) => void;
  precosEan: Record<string, number>;
  modoSeparadores: 'volume' | 'ocorrencias';
  setModoSeparadores: (mode: 'volume' | 'ocorrencias') => void;
  sidebarHidden: boolean;
  setSidebarHidden: (hidden: boolean) => void;
  graficosAberto: boolean;
  setGraficosAberto: (open: boolean) => void;
  dataInicio: string;
  setDataInicio: (val: string) => void;
  dataFim: string;
  setDataFim: (val: string) => void;
  carregarDados: () => Promise<void>;
  ocorrenciasFiltradas: () => Ocorrencia[];
  lancarOcorrencia: (payload: Omit<Ocorrencia, 'id' | 'created_at'>, isEdit: boolean) => Promise<boolean>;
  removerItem: (tipo: string, id: string) => Promise<boolean>;
  cadastrarSeparador: (id: string | undefined, user: string, nome: string, setor: string) => Promise<boolean>;
  cadastrarLoja: (id: string | undefined, numero: string, nome: string) => Promise<boolean>;
  checkDuplicate: (nfe: string, motivo: string) => Ocorrencia | undefined;
  salvarPrecosEan: (map: Record<string, number>) => void;
  limparPrecosEan: () => void;
}

const DashboardContext = createContext<DashboardContextType>({} as DashboardContextType);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const showToast = useToast();
  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([]);
  const [separadores, setSeparadores] = useState<Separador[]>([]);
  const [lojas, setLojas] = useState<Loja[]>([]);
  const [loading, setLoading] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<'ocorrencias' | 'valor' | 'chamados'>('ocorrencias');
  const [editOccId, setEditOccId] = useState<string | null>(null);
  const [pendenciaDuplicidade, setPendenciaDuplicidade] = useState<Omit<Ocorrencia, 'id' | 'created_at'> | null>(null);
  const [ultimoFiltroConfirmado, setUltimoFiltroConfirmado] = useState({ inicio: '', fim: '' });
  const [precosEan, setPrecosEanState] = useState<Record<string, number>>(() => {
    try { const saved = localStorage.getItem('precosEan'); return saved ? JSON.parse(saved) : {}; }
    catch { return {}; }
  });
  const [modoSeparadores, setModoSeparadores] = useState<'volume' | 'ocorrencias'>('volume');
  const [sidebarHidden, setSidebarHidden] = useState(() => localStorage.getItem('sidebarOculta') !== 'off');
  const [graficosAberto, setGraficosAberto] = useState(() => localStorage.getItem('graficosAberto') === 'true');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

  useEffect(() => { localStorage.setItem('sidebarOculta', sidebarHidden ? 'on' : 'off'); }, [sidebarHidden]);
  useEffect(() => { localStorage.setItem('graficosAberto', graficosAberto ? 'true' : 'false'); }, [graficosAberto]);

  useEffect(() => {
    const hoje = new Date().toISOString().split('T')[0];
    const umDiaAtras = new Date();
    umDiaAtras.setDate(umDiaAtras.getDate() - 1);
    setDataInicio(umDiaAtras.toISOString().split('T')[0]);
    setDataFim(hoje);
    setUltimoFiltroConfirmado({ inicio: umDiaAtras.toISOString().split('T')[0], fim: hoje });
  }, []);

  const carregarDados = useCallback(async () => {
    setLoading(true);
    try {
      const [sep, lj] = await Promise.all([
        supabase.from('separadores').select('*').order('user', { ascending: true }),
        supabase.from('lojas').select('*').order('numero', { ascending: true }),
      ]);
      setSeparadores((sep.data || []) as Separador[]);
      setLojas((lj.data || []) as Loja[]);

      let query = supabase.from('ocorrencias').select('*').order('created_at', { ascending: false });
      if (dataInicio) query = query.gte('data', dataInicio);
      if (dataFim) query = query.lte('data', dataFim);
      const { data: ocorr } = await query;
      setOcorrencias((ocorr || []) as Ocorrencia[]);
    } catch (err) {
      console.error('Erro Supabase:', err);
    } finally {
      setLoading(false);
    }
  }, [dataInicio, dataFim]);

  const ocorrenciasFiltradas = useCallback(() => {
    return ocorrencias.filter(o =>
      (dataInicio ? o.data >= dataInicio : true) &&
      (dataFim ? o.data <= dataFim : true)
    );
  }, [ocorrencias, dataInicio, dataFim]);

  const lancarOcorrencia = useCallback(async (payload: Omit<Ocorrencia, 'id' | 'created_at'>, isEdit: boolean) => {
    const { error } = isEdit && editOccId
      ? await supabase.from('ocorrencias').update(payload).eq('id', editOccId)
      : await supabase.from('ocorrencias').insert([payload]);
    if (!error) {
      showToast(isEdit ? 'Atualizado com sucesso!' : 'Registrado com sucesso!');
      return true;
    }
    showToast(isEdit ? 'Erro ao atualizar: ' + error.message : 'Erro ao registrar: ' + error.message);
    return false;
  }, [editOccId, showToast]);

  const removerItem = useCallback(async (tipo: string, id: string) => {
    const tableMap: Record<string, string> = { sep: 'separadores', oc: 'ocorrencias', loja: 'lojas' };
    const { error } = await supabase.from(tableMap[tipo]).delete().eq('id', id);
    if (error) { showToast('Erro ao excluir: ' + error.message); return false; }
    showToast('Removido com sucesso!');
    await carregarDados();
    return true;
  }, [showToast, carregarDados]);

  const cadastrarSeparador = useCallback(async (id: string | undefined, user: string, nome: string, setor: string) => {
    if (!user || !nome) { showToast('Usuário e Nome são obrigatórios!'); return false; }
    const res = id
      ? await supabase.from('separadores').update({ user, nome, setor }).eq('id', id)
      : await supabase.from('separadores').insert([{ user, nome, setor }]);
    if (res.error) { showToast('Erro ao processar.'); return false; }
    showToast(id ? 'Dados atualizados!' : 'Usuário salvo!');
    await carregarDados();
    return true;
  }, [showToast, carregarDados]);

  const cadastrarLoja = useCallback(async (id: string | undefined, numero: string, nome: string) => {
    if (!numero || !nome) { showToast('Número e Nome da loja são obrigatórios!'); return false; }
    const res = id
      ? await supabase.from('lojas').update({ numero, nome: nome.toUpperCase() }).eq('id', id)
      : await supabase.from('lojas').insert([{ numero, nome: nome.toUpperCase() }]);
    if (res.error) { showToast('Erro ao processar loja.'); return false; }
    showToast(id ? 'Loja atualizada!' : 'Loja salva!');
    await carregarDados();
    return true;
  }, [showToast, carregarDados]);

  const checkDuplicate = useCallback((nfe: string, motivo: string): Ocorrencia | undefined => {
    if (!editOccId && nfe) {
      return ocorrencias.find(o => o.nfe === nfe && o.motivo === motivo);
    }
    return undefined;
  }, [ocorrencias, editOccId]);

  const salvarPrecosEan = useCallback((map: Record<string, number>) => {
    setPrecosEanState(map);
    localStorage.setItem('precosEan', JSON.stringify(map));
  }, []);

  const limparPrecosEan = useCallback(() => {
    setPrecosEanState({});
    localStorage.removeItem('precosEan');
    showToast('Preços EAN removidos!');
  }, [showToast]);

  return (
    <DashboardContext.Provider
      value={{
        ocorrencias, separadores, lojas, loading,
        abaAtiva, setAbaAtiva,
        editOccId, setEditOccId,
        pendenciaDuplicidade, setPendenciaDuplicidade,
        ultimoFiltroConfirmado, setUltimoFiltroConfirmado,
        precosEan, modoSeparadores, setModoSeparadores,
        sidebarHidden, setSidebarHidden,
        graficosAberto, setGraficosAberto,
        dataInicio, setDataInicio, dataFim, setDataFim,
        carregarDados, ocorrenciasFiltradas,
        lancarOcorrencia, removerItem,
        cadastrarSeparador, cadastrarLoja, checkDuplicate,
        salvarPrecosEan, limparPrecosEan,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  return useContext(DashboardContext);
}
