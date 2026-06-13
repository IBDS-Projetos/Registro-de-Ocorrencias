import { supabase } from '@workspace/shared';
import type { AuthUser } from '@workspace/shared';

export async function fetchUsuarios(): Promise<AuthUser[]> {
  const { data } = await supabase.from('usuarios').select('*').order('nome');
  return (data || []) as AuthUser[];
}

export async function createUsuario(email: string, nome: string, senha: string, funcao: string): Promise<{ error: string | null }> {
  const { data: { session: adminSession } } = await supabase.auth.getSession();
  const { error: signUpError } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { data: { nome, funcao } }
  });
  if (!signUpError && adminSession) {
    await supabase.auth.setSession({ access_token: adminSession.access_token, refresh_token: adminSession.refresh_token });
  }
  return { error: signUpError?.message || null };
}

export async function updateUsuario(id: string, data: { nome?: string; funcao?: string }): Promise<{ error: string | null }> {
  const { error } = await supabase.from('usuarios').update(data).eq('id', id);
  return { error: error?.message || null };
}

export async function toggleAtivoUsuario(id: string, ativo: boolean): Promise<{ error: string | null }> {
  const { error } = await supabase.from('usuarios').update({ ativo }).eq('id', id);
  return { error: error?.message || null };
}

export async function deleteUsuario(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('deletar_usuario', { p_user_id: id });
  return { error: error?.message || null };
}
