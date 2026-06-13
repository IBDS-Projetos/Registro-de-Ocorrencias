import { useState, useEffect } from 'react';

interface UserFormProps {
  onSalvar: (dados: { id?: string; email: string; nome: string; senha: string; funcao: string }) => void;
  onCancelar: () => void;
}

export function UserForm({ onSalvar, onCancelar }: UserFormProps) {
  const [id, setId] = useState('');
  const [email, setEmail] = useState('');
  const [nome, setNome] = useState('');
  const [senha, setSenha] = useState('');
  const [senhaPlaceholder, setSenhaPlaceholder] = useState('Senha');
  const [funcao, setFuncao] = useState('user');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const editIdInput = document.getElementById('editUserId') as HTMLInputElement;
    const emailInput = document.getElementById('userEmail') as HTMLInputElement;
    const nomeInput = document.getElementById('userNome') as HTMLInputElement;
    const senhaInput = document.getElementById('userSenha') as HTMLInputElement;
    const funcaoSelect = document.getElementById('userFuncao') as HTMLSelectElement;

    if (editIdInput?.value) {
      setId(editIdInput.value);
      setEmail(emailInput?.value || '');
      setNome(nomeInput?.value || '');
      setSenha(senhaInput?.value || '');
      setSenhaPlaceholder(senhaInput?.placeholder || 'Senha');
      setFuncao(funcaoSelect?.value || 'user');
      setIsEditing(true);
    }

    const observer = new MutationObserver(() => {
      if (editIdInput?.value) {
        setId(editIdInput.value);
        setEmail(emailInput?.value || '');
        setNome(nomeInput?.value || '');
        setSenha(senhaInput?.value || '');
        setSenhaPlaceholder(senhaInput?.placeholder || 'Senha');
        setFuncao(funcaoSelect?.value || 'user');
        setIsEditing(true);
      } else {
        setId('');
        setEmail('');
        setNome('');
        setSenha('');
        setSenhaPlaceholder('Senha');
        setFuncao('user');
        setIsEditing(false);
      }
    });
    observer.observe(editIdInput || document.body, { attributes: true, childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const handleSubmit = () => {
    onSalvar({ id: id || undefined, email, nome, senha, funcao });
  };

  const handleKeyDown = (e: React.KeyboardEvent, field: string, fields: string[]) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const idx = fields.indexOf(field);
      if (idx === fields.length - 1) {
        handleSubmit();
      } else {
        document.getElementById(fields[idx + 1])?.focus();
      }
    }
  };

  const userFields = ['userEmail', 'userNome', 'userSenha', 'userFuncao'];

  const limpar = () => {
    setId('');
    setEmail('');
    setNome('');
    setSenha('');
    setSenhaPlaceholder('Senha');
    setFuncao('user');
    setIsEditing(false);
    onCancelar();
  };

  return (
    <div>
      <input type="hidden" id="editUserId" value={id} readOnly />
      <div className="space-y-3">
        <div>
          <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Email / Usuário
          </label>
          <input
            id="userEmail"
            type="text"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'userEmail', userFields)}
            placeholder="usuario@email.com"
            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
          />
        </div>
        <div>
          <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Nome
          </label>
          <input
            id="userNome"
            type="text"
            value={nome}
            onChange={e => setNome(e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'userNome', userFields)}
            placeholder="Nome completo"
            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
          />
        </div>
        <div>
          <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Senha
          </label>
          <input
            id="userSenha"
            type="password"
            value={senha}
            onChange={e => setSenha(e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'userSenha', userFields)}
            placeholder={senhaPlaceholder}
            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
          />
        </div>
        <div>
          <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Função
          </label>
          <select
            id="userFuncao"
            value={funcao}
            onChange={e => setFuncao(e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'userFuncao', userFields)}
            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
          >
            <option value="user">Usuário</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>
      <div className="flex gap-3 mt-4">
        <button
          id="btnSalvarUser"
          onClick={handleSubmit}
          className="flex-1 text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
        >
          {isEditing ? 'Atualizar' : 'Salvar Usuário'}
        </button>
        {isEditing && (
          <button
            id="btnCancelarUser"
            onClick={limpar}
            className="text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}
