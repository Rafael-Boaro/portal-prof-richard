import React, { useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, FileText, Filter, FolderOpen, Search } from 'lucide-react';
import { BookDetailModal } from '../components/BookDetailModal';
import { MaterialColumn } from '../components/MaterialColumn';
import type { PublicOutletContext } from '../components/PublicLayout';
import { RecommendedBooksBanner } from '../components/RecommendedBooksBanner';
import { portalApi } from '../services/api';
import type { AttachmentItem, PostItem, SerieGroup, SerieSummary } from '../types/portal';

const STUDIED_STORAGE_KEY = 'portal_richard_studied_pdfs';

function loadStudiedSet(): Set<number> {
  try {
    const raw = localStorage.getItem(STUDIED_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(Number)) : new Set();
  } catch {
    return new Set();
  }
}

export const EnsinoMedioPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSerie = Number(searchParams.get('serie') || '1');
  const serie = initialSerie >= 1 && initialSerie <= 3 ? initialSerie : 1;

  const { openPdfPreview } = useOutletContext<PublicOutletContext>();
  const [disciplinas, setDisciplinas] = useState<SerieGroup[]>([]);
  const [summary, setSummary] = useState<SerieSummary[]>([]);
  const [recommendedBooks, setRecommendedBooks] = useState<PostItem[]>([]);
  const [selectedBook, setSelectedBook] = useState<PostItem | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [selectedTipo, setSelectedTipo] = useState<'todos' | 'lista' | 'teorico'>('todos');
  const [keyword, setKeyword] = useState('');
  const [studiedIds, setStudiedIds] = useState<Set<number>>(loadStudiedSet);

  useEffect(() => {
    setSelectedCategory('todas');
    setKeyword('');
    let active = true;
    setLoading(true);
    portalApi
      .ensinoMedio(serie)
      .then((res) => {
        if (!active) return;
        setDisciplinas(res.disciplinas);
        setSummary(res.series_summary);
        setRecommendedBooks(res.livros_recomendados || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [serie]);

  const toggleStudied = (id: number) => {
    setStudiedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STUDIED_STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleDownloadCountBump = (item: AttachmentItem) => {
    setDisciplinas((prev) =>
      prev.map((d) => ({
        ...d,
        lista: d.lista.map((a) => (a.id === item.id ? { ...a, downloads: a.downloads + 1 } : a)),
        teorico: d.teorico.map((a) => (a.id === item.id ? { ...a, downloads: a.downloads + 1 } : a)),
        outro: d.outro.map((a) => (a.id === item.id ? { ...a, downloads: a.downloads + 1 } : a)),
      }))
    );
  };

  const allItemsInSerie = useMemo(
    () => disciplinas.flatMap((d) => [...d.lista, ...d.teorico, ...d.outro]),
    [disciplinas]
  );

  const studiedInSerieCount = useMemo(
    () => allItemsInSerie.filter((item) => studiedIds.has(item.id)).length,
    [allItemsInSerie, studiedIds]
  );

  const filteredDisciplinas = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return disciplinas
      .filter((d) => selectedCategory === 'todas' || d.category_slug === selectedCategory)
      .map((d) => {
        const matchFn = (item: AttachmentItem) =>
          !q ||
          item.nome.toLowerCase().includes(q) ||
          (item.descricao || '').toLowerCase().includes(q);

        const lista = selectedTipo === 'teorico' ? [] : d.lista.filter(matchFn);
        const teorico = selectedTipo === 'lista' ? [] : d.teorico.filter(matchFn);
        const outro = selectedTipo === 'todos' ? d.outro.filter(matchFn) : [];

        return { ...d, lista, teorico, outro };
      })
      .filter(
        (d) =>
          d.lista.length + d.teorico.length + d.outro.length > 0 ||
          (selectedCategory === 'todas' && !q && selectedTipo === 'todos')
      );
  }, [disciplinas, selectedCategory, selectedTipo, keyword]);

  const contextualBooks = useMemo(() => {
    if (recommendedBooks.length === 0) return [];
    const isPhysics =
      selectedCategory.startsWith('fisica') ||
      selectedCategory.startsWith('estudos-avancados') ||
      /cinem|dinâm|dinam|energia|eletro|resistor/i.test(keyword);

    if (!isPhysics) return recommendedBooks;

    return [...recommendedBooks].sort((a, b) => {
      const aFis = (a.tags || []).some((t) => t.slug === 'fisica') ? 1 : 0;
      const bFis = (b.tags || []).some((t) => t.slug === 'fisica') ? 1 : 0;
      return bFis - aFis;
    });
  }, [recommendedBooks, selectedCategory, keyword]);

  const progressPct =
    allItemsInSerie.length > 0 ? Math.round((studiedInSerieCount / allItemsInSerie.length) * 100) : 0;

  return (
    <>
      <section className="bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/30 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-goldBright">
            Apoio Pedagógico Gratuito
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold mt-2 text-brand-paper">
            Materiais do Ensino Médio
          </h1>
          <p className="text-brand-blueMuted mt-3 max-w-2xl text-sm sm:text-base">
            Selecione sua série, filtre por disciplina ou tipo de material, visualize os PDFs direto
            na tela e acompanhe seu progresso de estudos.
          </p>

          <div
            className="mt-6 sm:mt-8 grid grid-cols-3 sm:flex sm:flex-wrap gap-2 sm:gap-3"
            role="tablist"
            aria-label="Selecionar série do Ensino Médio"
          >
            {[1, 2, 3].map((s) => {
              const info = summary.find((item) => item.serie === s);
              const active = s === serie;
              return (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSearchParams({ serie: String(s) })}
                  className={`min-h-[44px] px-2 sm:px-5 py-2 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition-colors flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2.5 whitespace-nowrap ${
                    active
                      ? 'bg-brand-gold text-brand-navy shadow-sm'
                      : 'bg-[#1E3659] text-brand-paper hover:bg-[#27446E] border border-[#32517E]'
                  }`}
                >
                  <span>{s}º Ano</span>
                  {info && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-mono ${
                        active ? 'bg-brand-navy text-brand-goldBright' : 'bg-brand-ink text-brand-blueMuted'
                      }`}
                    >
                      {info.total}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6475] dark:text-brand-blueMuted mr-1">
                  <Filter className="w-3.5 h-3.5" />
                  Disciplina:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('todas')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    selectedCategory === 'todas'
                      ? 'bg-brand-navy text-brand-paper dark:bg-brand-gold dark:text-brand-navy'
                      : 'bg-brand-paperDim dark:bg-brand-ink text-brand-navy dark:text-brand-paper hover:bg-brand-goldSoft'
                  }`}
                >
                  Todas
                </button>
                {disciplinas.map((d) => (
                  <button
                    key={d.category_slug}
                    type="button"
                    onClick={() => setSelectedCategory(d.category_slug)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      selectedCategory === d.category_slug
                        ? 'bg-brand-navy text-brand-paper dark:bg-brand-gold dark:text-brand-navy'
                        : 'bg-brand-paperDim dark:bg-brand-ink text-brand-navy dark:text-brand-paper hover:bg-brand-goldSoft'
                    }`}
                  >
                    {d.category_name} ({d.lista.length + d.teorico.length + d.outro.length})
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
                <div className="grid grid-cols-3 sm:inline-flex rounded-xl bg-brand-paperDim dark:bg-brand-ink p-1 text-xs font-semibold w-full sm:w-auto shrink-0">
                  {[
                    { id: 'todos', label: 'Todos' },
                    { id: 'lista', label: 'Listas' },
                    { id: 'teorico', label: 'Teoria' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTipo(t.id as 'todos' | 'lista' | 'teorico')}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg transition-colors text-center ${
                        selectedTipo === t.id
                          ? 'bg-brand-ivory dark:bg-brand-slate text-brand-navy dark:text-brand-paper shadow-sm'
                          : 'text-[#5B6475] dark:text-brand-blueMuted'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 text-[#6A7385] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Filtrar assunto..."
                    aria-label="Filtrar materiais nesta série"
                    className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink text-base sm:text-sm text-brand-navy dark:text-brand-paper focus:outline-none focus:border-brand-royal"
                  />
                </div>
              </div>
            </div>

            {allItemsInSerie.length > 0 && (
              <div className="pt-3 border-t border-brand-border dark:border-[#2C4568] flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-[#4C5667] dark:text-brand-blueMuted shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-brand-teal dark:text-[#8EC9B1]" />
                  <span>
                    Seu progresso no {serie}º ano:{' '}
                    <strong className="font-mono text-brand-navy dark:text-brand-paper">
                      {studiedInSerieCount}/{allItemsInSerie.length}
                    </strong>{' '}
                    ({progressPct}%)
                  </span>
                </div>
                <div className="flex-1 h-2 rounded-full bg-brand-paperDim dark:bg-brand-ink overflow-hidden">
                  <div
                    className="h-full bg-brand-teal dark:bg-[#8EC9B1] rounded-full transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {!loading && contextualBooks.length > 0 && (
            <RecommendedBooksBanner
              books={contextualBooks}
              heading={`Livros recomendados para o ${serie}º Ano do Ensino Médio`}
              subtitle={`Questões resolvidas e comentadas da Prova Paulista (${serie}ª série) e coleções de apoio do Prof. Richard.`}
              onSelectBook={setSelectedBook}
              trackingOrigin={`ensino-medio-${serie}ano`}
            />
          )}

          {loading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-44 rounded-2xl bg-brand-paperDim dark:bg-brand-slate animate-pulse" />
              ))}
            </div>
          ) : filteredDisciplinas.length === 0 ? (
            <div className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-12 text-center">
              <p className="text-[#4C5667] dark:text-brand-blueMuted">
                Nenhum material corresponde aos filtros selecionados para o {serie}º ano.
              </p>
            </div>
          ) : (
            <div className="space-y-10">
              {filteredDisciplinas.map((disc) => {
                const total = disc.lista.length + disc.teorico.length + disc.outro.length;
                return (
                  <section key={disc.category_id} className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-brand-gold/60 pb-3">
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-brand-navy dark:text-brand-paper">
                        {disc.category_name}
                      </h2>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-goldSoft text-brand-goldDeep dark:bg-brand-slate dark:text-brand-goldBright font-mono">
                        {total} {total === 1 ? 'arquivo' : 'arquivos'}
                      </span>
                    </div>

                    {total === 0 ? (
                      <div className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-dashed border-brand-border dark:border-[#2C4568] p-6 text-sm text-[#5B6475] dark:text-brand-blueMuted">
                        Nenhum arquivo publicado nesta disciplina para o {serie}º ano ainda.
                      </div>
                    ) : (
                      <div className="grid lg:grid-cols-2 gap-6">
                        {selectedTipo !== 'teorico' && (
                          <MaterialColumn
                            title="Listas de Exercícios"
                            icon={<FileText className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright" />}
                            emptyText="Nenhuma lista cadastrada."
                            items={disc.lista}
                            studiedIds={studiedIds}
                            onToggleStudied={toggleStudied}
                            onPreview={openPdfPreview}
                            onDownload={handleDownloadCountBump}
                          />
                        )}
                        {selectedTipo !== 'lista' && (
                          <MaterialColumn
                            title="Material Teórico"
                            icon={<BookOpen className="w-4 h-4 text-brand-royal dark:text-brand-blueMuted" />}
                            emptyText="Nenhum material teórico cadastrado."
                            items={disc.teorico}
                            studiedIds={studiedIds}
                            onToggleStudied={toggleStudied}
                            onPreview={openPdfPreview}
                            onDownload={handleDownloadCountBump}
                          />
                        )}
                        {selectedTipo === 'todos' && disc.outro.length > 0 && (
                          <div className="lg:col-span-2">
                            <MaterialColumn
                              title="Outros Materiais"
                              icon={<FolderOpen className="w-4 h-4 text-brand-teal dark:text-[#8EC9B1]" />}
                              emptyText="Nenhum material complementar cadastrado."
                              items={disc.outro}
                              studiedIds={studiedIds}
                              onToggleStudied={toggleStudied}
                              onPreview={openPdfPreview}
                              onDownload={handleDownloadCountBump}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <BookDetailModal
        book={selectedBook}
        booksList={contextualBooks}
        onSelectBook={setSelectedBook}
        onClose={() => setSelectedBook(null)}
        trackingOrigin={`modal-em-${serie}ano`}
      />
    </>
  );
};
