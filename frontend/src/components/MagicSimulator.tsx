import React, { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';

export const MagicSimulator: React.FC = () => {
  const [simMode, setSimMode] = useState<'1089' | 'cinco' | 'onze'>('1089');
  const [num1089, setNum1089] = useState('851');
  const [numCinco, setNumCinco] = useState('7');
  const [numOnze, setNumOnze] = useState('35');

  const sim1089Result = useMemo(() => {
    const clean = num1089.replace(/\D/g, '').slice(0, 3);
    if (clean.length !== 3) {
      return { valid: false, msg: 'Digite um número de 3 algarismos (ex: 851).' };
    }
    const [a, b, c] = clean.split('');
    if (a === c) {
      return { valid: false, msg: 'O 1º e o 3º algarismo devem ser diferentes (ex: 851).' };
    }
    const n1 = Number(clean);
    const rev1 = Number(`${c}${b}${a}`);
    const big = Math.max(n1, rev1);
    const small = Math.min(n1, rev1);
    const diff = big - small;
    const diffStr = String(diff).padStart(3, '0');
    const revDiff = Number(diffStr.split('').reverse().join(''));
    const finalSum = diff + revDiff;
    return { valid: true, big, small, diff, diffStr, revDiff, finalSum };
  }, [num1089]);

  const sim5Value = Number(numCinco) || 0;
  const sim5Step1 = sim5Value * 2;
  const sim5Step2 = sim5Step1 + 10;
  const sim5Step3 = sim5Step2 / 2;
  const sim5Final = sim5Step3 - sim5Value;

  const cleanOnze = Math.max(10, Math.min(99, Number(numOnze.replace(/\D/g, '')) || 35));
  const d1 = Math.floor(cleanOnze / 10);
  const d2 = cleanOnze % 10;
  const sumDigits = d1 + d2;

  return (
    <div className="rounded-3xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] shadow-editorial overflow-hidden">
      <div className="bg-brand-navy dark:bg-brand-ink px-4 sm:px-6 py-4 border-b border-brand-gold/25 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-brand-paper min-w-0">
          <Calculator className="w-5 h-5 text-brand-goldBright shrink-0" />
          <h2 className="font-serif text-base sm:text-lg font-bold leading-snug">Laboratório Interativo de Matemágicas</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: '1089', label: 'Mistério do 1089' },
            { id: 'cinco', label: 'Sempre 5' },
            { id: 'onze', label: 'Tabuada do 11' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSimMode(tab.id as '1089' | 'cinco' | 'onze')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                simMode === tab.id
                  ? 'bg-brand-gold text-brand-navy'
                  : 'bg-[#1E3659] text-[#EAE3D5] hover:bg-[#27446E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-8">
        {simMode === '1089' && (
          <div className="grid md:grid-cols-[240px,1fr] gap-5 sm:gap-6 items-center">
            <div>
              <label htmlFor="sim-1089" className="block text-xs font-bold uppercase tracking-wider text-[#5B6475] dark:text-brand-blueMuted mb-2">
                Escolha 3 dígitos (1º ≠ 3º)
              </label>
              <input
                id="sim-1089"
                type="text"
                maxLength={3}
                value={num1089}
                onChange={(e) => setNum1089(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink font-mono text-2xl font-bold text-center text-brand-navy dark:text-brand-paper"
              />
            </div>
            <div className="min-w-0 rounded-2xl bg-brand-paper dark:bg-brand-ink border border-brand-border dark:border-[#2C4568] p-4 sm:p-5 break-words">
              {sim1089Result.valid ? (
                <ol className="space-y-2 text-sm text-brand-navy dark:text-brand-paper font-mono">
                  <li>
                    1. Maior − Menor: <strong>{sim1089Result.big}</strong> −{' '}
                    <strong>{sim1089Result.small}</strong> ={' '}
                    <span className="text-brand-royal dark:text-brand-goldBright font-bold">
                      {sim1089Result.diffStr}
                    </span>
                  </li>
                  <li>
                    2. Invertendo o resultado: <strong>{sim1089Result.diffStr}</strong> →{' '}
                    <strong>{String(sim1089Result.revDiff).padStart(3, '0')}</strong>
                  </li>
                  <li className="pt-2 border-t border-brand-border dark:border-[#2C4568] text-base">
                    3. Soma final: {sim1089Result.diff} + {sim1089Result.revDiff} ={' '}
                    <span className="px-2.5 py-0.5 rounded-lg bg-brand-gold text-brand-navy font-bold">
                      {sim1089Result.finalSum}
                    </span>
                  </li>
                </ol>
              ) : (
                <p className="text-sm text-brand-goldDeep dark:text-brand-goldBright">{sim1089Result.msg}</p>
              )}
            </div>
          </div>
        )}

        {simMode === 'cinco' && (
          <div className="grid md:grid-cols-[240px,1fr] gap-6 items-center">
            <div>
              <label htmlFor="sim-5" className="block text-xs font-bold uppercase tracking-wider text-[#5B6475] dark:text-brand-blueMuted mb-2">
                Pense em qualquer número
              </label>
              <input
                id="sim-5"
                type="number"
                value={numCinco}
                onChange={(e) => setNumCinco(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink font-mono text-2xl font-bold text-center text-brand-navy dark:text-brand-paper"
              />
            </div>
            <div className="min-w-0 rounded-2xl bg-brand-paper dark:bg-brand-ink border border-brand-border dark:border-[#2C4568] p-4 sm:p-5 font-mono text-sm space-y-1.5 text-brand-navy dark:text-brand-paper break-words">
              <p>1. Multiplique por 2 → <strong>{sim5Step1}</strong></p>
              <p>2. Some 10 → <strong>{sim5Step2}</strong></p>
              <p>3. Divida por 2 → <strong>{sim5Step3}</strong></p>
              <p className="pt-2 border-t border-brand-border dark:border-[#2C4568] text-base">
                4. Subtraia {sim5Value} →{' '}
                <span className="px-2.5 py-0.5 rounded-lg bg-brand-gold text-brand-navy font-bold">
                  {sim5Final}
                </span>
              </p>
            </div>
          </div>
        )}

        {simMode === 'onze' && (
          <div className="grid md:grid-cols-[240px,1fr] gap-6 items-center">
            <div>
              <label htmlFor="sim-11" className="block text-xs font-bold uppercase tracking-wider text-[#5B6475] dark:text-brand-blueMuted mb-2">
                Número de 2 dígitos (10–99)
              </label>
              <input
                id="sim-11"
                type="number"
                min={10}
                max={99}
                value={numOnze}
                onChange={(e) => setNumOnze(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink font-mono text-2xl font-bold text-center text-brand-navy dark:text-brand-paper"
              />
            </div>
            <div className="min-w-0 rounded-2xl bg-brand-paper dark:bg-brand-ink border border-brand-border dark:border-[#2C4568] p-4 sm:p-5 font-mono text-sm space-y-2 text-brand-navy dark:text-brand-paper break-words">
              <p>
                1. Separe os dígitos: <strong>{d1}</strong> [ _ ] <strong>{d2}</strong>
              </p>
              <p>
                2. Soma do meio: {d1} + {d2} = <strong>{sumDigits}</strong>
                {sumDigits >= 10 ? ` (vai 1 para o ${d1} → ${d1 + 1})` : ''}
              </p>
              <p className="pt-2 border-t border-brand-border dark:border-[#2C4568] text-base">
                3. Resultado de {cleanOnze} × 11 ={' '}
                <span className="px-2.5 py-0.5 rounded-lg bg-brand-gold text-brand-navy font-bold">
                  {cleanOnze * 11}
                </span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
