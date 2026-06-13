import { useState, useRef } from 'react';

interface LojaSectionProps {
  onSalvar: (id: string | undefined, numero: string, nome: string) => void;
}

export function LojaSection({ onSalvar }: LojaSectionProps) {
  const [id, setId] = useState('');
  const [numero, setNumero] = useState('');
  const [nome, setNome] = useState('');
  const [titulo, setTitulo] = useState('Cadastro de Lojas');
  const [btnText, setBtnText] = useState('Salvar Loja');

  const syncTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const startSync = () => {
    if (syncTimer.current) clearInterval(syncTimer.current);
    syncTimer.current = setInterval(() => {
      const editLojaId = (document.getElementById('editLojaId') as HTMLInputElement)?.value;
      const lojaNum = (document.getElementById('lojaNum') as HTMLInputElement)?.value;
      const lojaNome = (document.getElementById('lojaNome') as HTMLInputElement)?.value;
      const tituloLoja = (document.getElementById('tituloLoja') as HTMLElement)?.textContent;
      const btnSalvarLoja = (document.getElementById('btnSalvarLoja') as HTMLElement)?.textContent;

      if (editLojaId !== undefined && editLojaId !== id) setId(editLojaId || '');
      if (lojaNum !== undefined && lojaNum !== numero) setNumero(lojaNum || '');
      if (lojaNome !== undefined && lojaNome !== nome) setNome(lojaNome || '');
      if (tituloLoja && tituloLoja !== titulo) setTitulo(tituloLoja);
      if (btnSalvarLoja && btnSalvarLoja !== btnText) setBtnText(btnSalvarLoja);
    }, 200);
  };

  // Start sync once
  useRef(startSync()).current;

  const handleSubmit = () => {
    const elId = document.getElementById('editLojaId') as HTMLInputElement;
    const elNum = document.getElementById('lojaNum') as HTMLInputElement;
    const elNome = document.getElementById('lojaNome') as HTMLInputElement;
    if (elId) elId.value = id;
    if (elNum) elNum.value = numero;
    if (elNome) elNome.value = nome;

    onSalvar(id || undefined, numero, nome);
    if (!id) {
      setNumero('');
      setNome('');
      setTitulo('Cadastro de Lojas');
      setBtnText('Salvar Loja');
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

  const lojaFields = ['lojaNum', 'lojaNome'];

  return (
    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
      <h3 id="tituloLoja" className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
        {titulo}
      </h3>
      <input type="hidden" id="editLojaId" value={id} readOnly />
      <div className="space-y-3">
        <div>
          <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Número
          </label>
          <input
            id="lojaNum"
            type="text"
            value={numero}
            onChange={e => setNumero(e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'lojaNum', lojaFields)}
            placeholder="1234"
            className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
          />
        </div>
        <div>
          <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
            Nome
          </label>
          <input
            id="lojaNome"
            type="text"
            value={nome}
            onChange={e => setNome(e.target.value)}
            onKeyDown={e => handleKeyDown(e, 'lojaNome', lojaFields)}
            placeholder="Nome da loja"
            className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 ring-blue-500/20"
          />
        </div>
      </div>
      <button
        id="btnSalvarLoja"
        onClick={handleSubmit}
        className="w-full mt-4 text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
      >
        {btnText}
      </button>
    </div>
  );
}
