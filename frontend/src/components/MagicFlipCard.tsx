import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, Sparkles } from 'lucide-react';

const TRICKS = [
  {
    badge: 'Matemágica do Dia #1',
    front: 'Pense em um número. Multiplique por 2. Some 10 e divida por 2.',
    hint: 'Toque para revelar o segredo',
    backTitle: 'Subtraia o número pensado...',
    answer: 'O resultado é sempre 5!',
    formula: '(2x + 10) / 2 − x = x + 5 − x = 5',
  },
  {
    badge: 'Matemágica do Dia #2',
    front: 'Escolha 3 dígitos distintos (ex: 851). Inverta (158) e subtraia o menor do maior.',
    hint: 'Toque para revelar a constante mágica',
    backTitle: 'Inverta o resultado e some os dois...',
    answer: 'O resultado é sempre 1089!',
    formula: '851 − 158 = 693 → 693 + 396 = 1089',
  },
  {
    badge: 'Matemágica do Dia #3',
    front: 'Para fazer 35 × 11 de cabeça: separe 3 e 5, depois some os dois dígitos.',
    hint: 'Toque para ver a regra relâmpago',
    backTitle: 'Coloque a soma no meio...',
    answer: '3 (3+5) 5 = 385!',
    formula: 'ab × 11 = a(a+b)b (vai 1 se a+b ≥ 10)',
  },
];

export const MagicFlipCard: React.FC = () => {
  const [flipped, setFlipped] = useState(false);
  const [index, setIndex] = useState(0);
  const trick = TRICKS[index];

  const nextTrick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFlipped(false);
    setIndex((i) => (i + 1) % TRICKS.length);
  };

  return (
    <div className="w-full max-w-[340px] mx-auto">
      <div
        className="perspective-1200 cursor-pointer select-none"
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFlipped((f) => !f);
          }
        }}
        tabIndex={0}
        role="button"
        aria-pressed={flipped}
        aria-label="Virar cartão de matemágica"
      >
        <div
          className={`relative w-full min-h-[340px] sm:min-h-[385px] transition-transform duration-700 preserve-3d ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          <div className="absolute inset-0 backface-hidden rounded-3xl bg-brand-ivory text-brand-navy p-5 sm:p-7 flex flex-col justify-between gap-4 shadow-2xl border-2 border-brand-gold/50">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-royal min-w-0 truncate">
                <Sparkles className="w-3.5 h-3.5 text-brand-goldDeep shrink-0" />
                <span className="truncate">{trick.badge}</span>
              </span>
              <button
                type="button"
                onClick={nextTrick}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full bg-brand-paperDim hover:bg-brand-goldSoft text-brand-navy transition-colors shrink-0"
                title="Trocar matemágica"
                aria-label="Trocar matemágica"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <p className="font-serif text-xl sm:text-2xl leading-snug text-brand-navy break-words">{trick.front}</p>

            <div className="flex items-center justify-between gap-2 text-xs text-[#5B6475] pt-3 border-t border-brand-border">
              <span className="min-w-0 truncate">{trick.hint}</span>
              <span className="font-semibold text-brand-royal shrink-0">Virar →</span>
            </div>
          </div>

          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-brand-slate text-brand-paper p-5 sm:p-7 flex flex-col justify-between gap-4 shadow-2xl border-2 border-brand-gold">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-goldBright">
                O Segredo Algébrico
              </span>
              <button
                type="button"
                onClick={nextTrick}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full bg-brand-ink hover:bg-brand-navy text-brand-paper transition-colors shrink-0"
                title="Próximo truque"
                aria-label="Próximo truque"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="min-w-0">
              <p className="text-sm text-brand-blueMuted mb-2">{trick.backTitle}</p>
              <p className="font-serif text-xl sm:text-2xl font-bold text-brand-goldBright mb-3 sm:mb-4 break-words">{trick.answer}</p>
              <div className="rounded-xl bg-brand-ink border border-[#2C4568] px-3 py-2.5 font-mono text-xs text-brand-paper break-words">
                {trick.formula}
              </div>
            </div>

            <Link
              to="/curiosidades"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-goldBright hover:text-white pt-3 border-t border-[#2C4568]"
            >
              Explorar 11+ Matemágicas
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
