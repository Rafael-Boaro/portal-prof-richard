import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type { BookPurchaseLink } from '../../types/portal';
import { isValidHttpsUrl } from '../../utils/bookStore';

const STORE_PRESETS: Array<{ store: string; label: string }> = [
  { store: 'Amazon Brasil', label: 'Comprar na Amazon' },
  { store: 'Mercado Livre', label: 'Comprar no Mercado Livre' },
  { store: 'Clube de Autores', label: 'Edição impressa / digital' },
  { store: 'Estante Virtual', label: 'Exemplares em livrarias' },
];

interface BookLinksFieldsProps {
  links: BookPurchaseLink[];
  onChange: (next: BookPurchaseLink[]) => void;
  error?: string;
}

export function normalizeInitialBookLinks(incoming?: BookPurchaseLink[]): BookPurchaseLink[] {
  if (!incoming || incoming.length === 0) {
    return [{ store: 'Amazon Brasil', label: 'Comprar na Amazon', url: '' }];
  }
  return incoming.map((item) => ({
    store: item.store ?? '',
    label: item.label ?? item.subtitle ?? '',
    subtitle: item.label ?? item.subtitle ?? '',
    url: item.url ?? '',
  }));
}

export const BookLinksFields: React.FC<BookLinksFieldsProps> = ({ links, onChange, error }) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const updateItem = (index: number, field: 'store' | 'label' | 'url', value: string) => {
    const next = links.map((item, idx) => {
      if (idx !== index) return item;
      const updated = { ...item, [field]: value };
      if (field === 'label') {
        updated.subtitle = value;
      }
      return updated;
    });
    onChange(next);
  };

  const addStore = (preset?: { store: string; label: string }) => {
    onChange([
      ...links,
      {
        store: preset?.store ?? '',
        label: preset?.label ?? '',
        subtitle: preset?.label ?? '',
        url: '',
      },
    ]);
  };

  const removeStore = (index: number) => {
    if (links.length <= 1) {
      onChange([{ store: 'Amazon Brasil', label: 'Comprar na Amazon', url: '' }]);
      return;
    }
    onChange(links.filter((_, idx) => idx !== index));
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= links.length || from === to) return;
    const next = [...links];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
            <ShoppingBag className="w-4 h-4" />
            Lojas Onde Comprar (URLs HTTPS diretas)
          </span>
          <p className="text-xs text-slate-400 mt-0.5">
            Arraste os itens (ou use as setas) para reordenar. Somente lojas com URL <code className="text-sky-300">https://</code> válida serão exibidas ao leitor.
          </p>
        </div>

        <button
          type="button"
          onClick={() => addStore()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-xs font-bold text-sky-300 self-start shrink-0 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Adicionar loja
        </button>
      </div>

      {/* Atalhos rápidos de lojas comuns */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-slate-500 mr-1">Atalhos:</span>
        {STORE_PRESETS.map((preset) => (
          <button
            key={preset.store}
            type="button"
            onClick={() => addStore(preset)}
            className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors"
          >
            + {preset.store}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {links.map((item, idx) => {
          const trimmedUrl = (item.url || '').trim();
          const urlValid = trimmedUrl === '' ? null : isValidHttpsUrl(trimmedUrl);
          const isDropTarget = dragOverIndex === idx && dragIndex !== idx;

          return (
            <div
              key={idx}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverIndex(idx);
              }}
              onDragLeave={() => {
                if (dragOverIndex === idx) setDragOverIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== idx) {
                  moveItem(dragIndex, idx);
                }
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              className={`rounded-xl bg-slate-900 border p-3.5 transition-colors ${
                isDropTarget
                  ? 'border-amber-400 bg-slate-800/80'
                  : urlValid === false
                    ? 'border-red-500/60'
                    : 'border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                  <span
                    className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-slate-300"
                    title="Arraste para reordenar"
                    aria-hidden="true"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <span>
                    Loja #{idx + 1}{' '}
                    {idx === 0 && (
                      <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 font-semibold">
                        Principal
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, idx - 1)}
                    aria-label={`Mover loja ${idx + 1} para cima`}
                    className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === links.length - 1}
                    onClick={() => moveItem(idx, idx + 1)}
                    aria-label={`Mover loja ${idx + 1} para baixo`}
                    className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeStore(idx)}
                    aria-label={`Remover loja ${idx + 1}`}
                    className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 ml-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={item.store}
                  onChange={(e) => updateItem(idx, 'store', e.target.value)}
                  placeholder="Nome da loja (ex: Amazon Brasil)"
                  aria-label={`Nome da loja ${idx + 1}`}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-400"
                />
                <input
                  type="text"
                  value={item.label ?? item.subtitle ?? ''}
                  onChange={(e) => updateItem(idx, 'label', e.target.value)}
                  placeholder="Rótulo (ex: Comprar na Amazon / Impresso)"
                  aria-label={`Rótulo do botão da loja ${idx + 1}`}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="mt-2.5 relative">
                <input
                  type="url"
                  value={item.url}
                  onChange={(e) => updateItem(idx, 'url', e.target.value)}
                  placeholder="https://www.amazon.com.br/dp/..."
                  aria-label={`URL HTTPS da loja ${idx + 1}`}
                  className={`w-full pl-3 pr-9 py-2 rounded-lg bg-slate-950 border text-xs text-white font-mono focus:outline-none ${
                    urlValid === false
                      ? 'border-red-500 focus:border-red-400'
                      : urlValid === true
                        ? 'border-emerald-500/50 focus:border-emerald-400'
                        : 'border-slate-700 focus:border-sky-400'
                  }`}
                />
                {urlValid === true && (
                  <CheckCircle2
                    aria-label="URL HTTPS válida"
                    className="w-4 h-4 text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2"
                  />
                )}
                {urlValid === false && (
                  <AlertCircle
                    aria-label="URL inválida"
                    className="w-4 h-4 text-red-400 absolute right-3 top-1/2 -translate-y-1/2"
                  />
                )}
              </div>

              {urlValid === false && (
                <p className="text-[11px] text-red-400 mt-1">
                  Informe um endereço completo iniciando obrigatoriamente com <code>https://</code>.
                </p>
              )}
            </div>
          );
        })}
      </div>

      {error && <p className="text-xs text-red-400 font-medium">{error}</p>}
    </div>
  );
};
