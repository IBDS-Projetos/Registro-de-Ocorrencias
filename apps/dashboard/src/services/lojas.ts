import { supabase } from '@workspace/shared';
import type { Loja } from '@workspace/shared';

export async function fetchLojas(): Promise<Loja[]> {
  const { data } = await supabase.from('lojas').select('*').order('numero', { ascending: true });
  return (data || []) as Loja[];
}

export async function createLoja(data: { numero: string; nome: string }): Promise<{ error: string | null }> {
  const { error } = await supabase.from('lojas').insert([data]);
  return { error: error?.message || null };
}

export async function updateLoja(id: string, data: { numero?: string; nome?: string }): Promise<{ error: string | null }> {
  const { error } = await supabase.from('lojas').update(data).eq('id', id);
  return { error: error?.message || null };
}

export async function deleteLoja(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('lojas').delete().eq('id', id);
  return { error: error?.message || null };
}
