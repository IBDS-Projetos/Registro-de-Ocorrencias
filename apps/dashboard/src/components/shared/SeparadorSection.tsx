import { useState, useEffect, useRef } from 'react';

interface SeparadorSectionProps {
  onSalvar: (id: string | undefined, user: string, nome: string, setor: string) => void;
}

export function SeparadorSection({ onSalvar }: SeparadorSectionProps) {
  const [id, setId] = useState('');
  const [user, setUser] = useState('');
  const [nome, setNome] = useState('');
  const [setor, setSetor] = useState('');
  const [titulo, setTitulo] = useState('Cadastro de Equipe');
  const [btnText, setBtnText] = useState('Salvar Separador');
  const initialized = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const editSepId = (document.getElementById('editSepId') as HTMLInputElement)?.value;
      const sepUser = (document.getElementById('sepUser') as HTMLInputElement)?.value;
      const sepNome = (document.getElementById('sepNome') as HTMLInputElement)?.value;
      const sepSetor = (document.getElementById('sepSetor') as HTMLInputElement)?.value;
      const tituloSep = (document.getElementById('tituloSep') as HTMLElement)?.textContent;
      const btnSalvarSep = (document.getElementById('btnSalvarSep') as HTMLElement)?.textContent;

      if (tituloSep && tituloSep !== titulo) setTitulo(tituloSep);
      if (btnSalvarSep && btnSalvarSep !== btnText) setBtnText(btnSalvarSep);
      if (editSepId !== undefined && editSepId !== id) setId(editSepId || '');
      if (sepUser !== undefined && sepUser !== user) setUser(sepUser || '');
      if (sepNome !== undefined && sepNome !== nome) setNome(sepNome || '');
      if (sepSetor !== undefined && sepSetor !== setor) setSetor(sepSetor || '');
    }, 200);

    return () => clearInterval(interval);
  }, [id, user, nome, setor, titulo, btnText]);

  const syncToDom = () => {
    const elId = document.getElementById('editSepId') as HTMLInputElement;
    const elUser = document.getElementById('sepUser') as HTMLInputElement;
    const elNome = document.getElementById('sepNome') as HTMLInputElement;
    const elSetor = document.getElementById('sepSetor') as HTMLInputElement;
    if (elId) elId.value = id;
    if (elUser) elUser.value = user;
    if (elNome) elNome.value = nome;
    if (elSetor) elSetor.value = setor;
  };

  const handleSubmit = () => {
    syncToDom();
    onSalvar(id || undefined, user, nome.toUpperCase(), setor.toUpperCase());
    if (!id) {
      setUser('');
      setNome('');
      setSetor('');
      setTitulo('Cadastro de Equipe');
      setBtnText('Salvar Separador');
    }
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

  const sepFields = ['sepUser', 'sepNome', 'sepSetor'];

  return (
    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
      <h3 id="tituloSep" className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
        {titulo}
      </h3>
      <input type="hidden" id="editSepId" value={id} readOnly />
      <div className="space-y-3">
        <div>
          <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            User
          </label>
          <input
            id="sepUser"
            type="text"
            value={user}
            onChange={e => setUser(e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'sepUser', sepFields)}
            placeholder="user123"
            className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
          />
        </div>
        <div>
          <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Nome
          </label>
          <input
            id="sepNome"
            type="text"
            value={nome}
            onChange={e => setNome(e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'sepNome', sepFields)}
            placeholder="Nome completo"
            className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
          />
        </div>
        <div>
          <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Setor
          </label>
          <input
            id="sepSetor"
            type="text"
            value={setor}
            onChange={e => setSetor(e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'sepSetor', sepFields)}
            placeholder="Setor (opcional)"
            className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
          />
        </div>
      </div>
      <button
        id="btnSalvarSep"
        onClick={handleSubmit}
        className="w-full mt-4 text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
      >
        {btnText}
      </button>
    </div>
  );
}
