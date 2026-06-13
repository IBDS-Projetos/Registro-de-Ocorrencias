import { supabase } from '@workspace/shared';
import type { Separador } from '@workspace/shared';

export async function fetchSeparadores(): Promise<Separador[]> {
  const { data } = await supabase.from('separadores').select('*').order('user', { ascending: true });
  return (data || []) as Separador[];
}

export async function createSeparador(data: { user: string; nome: string; setor?: string }): Promise<{ error: string | null }> {
  const { error } = await supabase.from('separadores').insert([data]);
  return { error: error?.message || null };
}

export async function updateSeparador(id: string, data: { user?: string; nome?: string; setor?: string }): Promise<{ error: string | null }> {
  const { error } = await supabase.from('separadores').update(data).eq('id', id);
  return { error: error?.message || null };
}

export async function deleteSeparador(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('separadores').delete().eq('id', id);
  return { error: error?.message || null };
}
