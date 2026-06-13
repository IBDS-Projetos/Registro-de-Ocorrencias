import { supabase } from '@workspace/shared';
import type { Ocorrencia } from '@workspace/shared';

export async function fetchOcorrencias(dataInicio?: string, dataFim?: string): Promise<Ocorrencia[]> {
  let query = supabase.from('ocorrencias').select('*').order('created_at', { ascending: false });
  if (dataInicio) query = query.gte('data', dataInicio);
  if (dataFim) query = query.lte('data', dataFim);
  const { data } = await query;
  return (data || []) as Ocorrencia[];
}

export async function createOcorrencia(payload: Omit<Ocorrencia, 'id' | 'created_at'>): Promise<{ error: string | null }> {
  const { error } = await supabase.from('ocorrencias').insert([payload]);
  return { error: error?.message || null };
}

export async function updateOcorrencia(id: string, payload: Partial<Ocorrencia>): Promise<{ error: string | null }> {
  const { error } = await supabase.from('ocorrencias').update(payload).eq('id', id);
  return { error: error?.message || null };
}

export async function deleteOcorrencia(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('ocorrencias').delete().eq('id', id);
  return { error: error?.message || null };
}

export async function checkDuplicata(nfe: string, motivo: string, editOccId?: string | null): Promise<boolean> {
  if (!nfe || editOccId) return false;
  const { data } = await supabase
    .from('ocorrencias')
    .select('id')
    .eq('nfe', nfe)
    .eq('motivo', motivo)
    .maybeSingle();
  return !!data;
}
