import React from 'react';
import { Globe, Search } from 'lucide-react';

interface SeoFieldsSectionProps {
  basePath: '/livros/' | '/materiais/';
  slug: string;
  onSlugChange?: (val: string) => void;
  showSlugField?: boolean;
  defaultTitle: string;
  defaultDescription: string;
  seoTitle: string;
  seoDescription: string;
  onSeoTitleChange: (val: string) => void;
  onSeoDescriptionChange: (val: string) => void;
  showImageAlt?: boolean;
  imagemAlt?: string;
  onImagemAltChange?: (val: string) => void;
}

export const SeoFieldsSection: React.FC<SeoFieldsSectionProps> = ({
  basePath,
  slug,
  onSlugChange,
  showSlugField = false,
  defaultTitle,
  defaultDescription,
  seoTitle,
  seoDescription,
  onSeoTitleChange,
  onSeoDescriptionChange,
  showImageAlt = false,
  imagemAlt = '',
  onImagemAltChange,
}) => {
  const effectiveTitle = (seoTitle.trim() || defaultTitle || 'Título da página').slice(0, 70);
  const effectiveDesc = (
    seoDescription.trim() ||
    defaultDescription ||
    'Descrição exibida nos resultados de busca do Google e Bing.'
  ).slice(0, 165);

  const titleLen = seoTitle.trim().length;
  const descLen = seoDescription.trim().length;

  const titleCounterColor =
    titleLen === 0
      ? 'text-slate-500'
      : titleLen <= 60
        ? 'text-emerald-400'
        : 'text-amber-400';

  const descCounterColor =
    descLen === 0
      ? 'text-slate-500'
      : descLen <= 155
        ? 'text-emerald-400'
        : 'text-amber-400';

  return (
    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Search className="w-4 h-4 text-sky-400" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
          SEO &amp; Aparência no Google
        </h3>
      </div>

      {showSlugField && onSlugChange && (
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Slug da URL (alterar gera redirecionamento 301 automático do endereço antigo)
          </label>
          <div className="flex items-center rounded-xl bg-slate-900 border border-slate-700 overflow-hidden">
            <span className="px-3 py-2 text-xs font-mono text-slate-500 border-r border-slate-800">
              {basePath}
            </span>
            <input
              type="text"
              value={slug}
              onChange={(e) => onSlugChange(e.target.value)}
              placeholder="meu-slug-amigavel"
              className="flex-1 px-3 py-2 bg-transparent text-xs font-mono text-white focus:outline-none"
            />
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-300">
              Título SEO (ideal ≈ 60 caracteres)
            </label>
            <span className={`text-[11px] font-mono ${titleCounterColor}`}>{titleLen}/60</span>
          </div>
          <input
            type="text"
            maxLength={120}
            value={seoTitle}
            onChange={(e) => onSeoTitleChange(e.target.value)}
            placeholder={defaultTitle || 'Deixe em branco para usar o título padrão'}
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
        </div>

        {showImageAlt && onImagemAltChange && (
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Texto alternativo (alt) da capa
            </label>
            <input
              type="text"
              maxLength={255}
              value={imagemAlt}
              onChange={(e) => onImagemAltChange(e.target.value)}
              placeholder={defaultTitle ? `Capa do livro ${defaultTitle}` : 'Descrição acessível da capa'}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            />
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-semibold text-slate-300">
            Meta Description (ideal ≈ 155 caracteres)
          </label>
          <span className={`text-[11px] font-mono ${descCounterColor}`}>{descLen}/155</span>
        </div>
        <textarea
          rows={2}
          maxLength={200}
          value={seoDescription}
          onChange={(e) => onSeoDescriptionChange(e.target.value)}
          placeholder={defaultDescription || 'Resumo claro que convida ao clique nos resultados de busca'}
          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
        />
      </div>

      {/* Pré-visualização Google */}
      <div className="rounded-xl bg-white text-slate-900 p-4 border border-slate-200 space-y-1">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
          <Globe className="w-3.5 h-3.5 text-slate-500" />
          <span className="truncate">
            portalprofrichard.com.br{basePath}
            {slug || 'slug-do-conteudo'}
          </span>
        </div>
        <p className="text-base font-medium text-[#1a0dab] leading-snug line-clamp-1">
          {effectiveTitle}
        </p>
        <p className="text-xs text-[#4d5156] leading-relaxed line-clamp-2">{effectiveDesc}</p>
      </div>
    </div>
  );
};
