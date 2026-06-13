export function validateOcorrenciaForm(data: {
  sepId: string;
  motivo: string;
  lojaId: string;
  data: string;
}): string[] {
  const errors: string[] = [];
  if (!data.sepId) errors.push('Selecione um colaborador');
  if (!data.motivo) errors.push('Selecione o motivo');
  if (!data.lojaId) errors.push('Selecione a loja');
  if (!data.data) errors.push('Selecione a data');
  return errors;
}

export function validateSenha(senha: string): string | null {
  if (!senha) return null;
  if (senha.length < 6) return 'Senha deve ter no mínimo 6 caracteres';
  return null;
}

export function shakeField(elementId: string): void {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.classList.add('field-error');
  setTimeout(() => el.classList.remove('field-error'), 600);
}
