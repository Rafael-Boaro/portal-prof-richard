import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bold, Code, Heading2, Italic, List, Save, Video } from 'lucide-react';
import {
  BookLinksFields,
  normalizeInitialBookLinks,
} from '../../components/admin/BookLinksFields';
import { CoverCropField } from '../../components/admin/CoverCropField';
import { SeoFieldsSection } from '../../components/admin/SeoFieldsSection';
import { useToast } from '../../contexts/ToastContext';
import { ADMIN_SLUG, ApiError, adminApi } from '../../services/api';
import type { BookPurchaseLink, CategoryItem } from '../../types/portal';

export const AdminPostFormPage: React.FC = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { notify } = useToast();

  const [categorias, setCategorias] = useState<CategoryItem[]>([]);
  const [titulo, setTitulo] = useState('');
  const [subtitulo, setSubtitulo] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [imagemAlt, setImagemAlt] = useState('');
  const [categoryId, setCategoryId] = useState<number>(0);
  const [descricao, setDescricao] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [linkExterno, setLinkExterno] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [formato, setFormato] = useState('');
  const [isbn, setIsbn] = useState('');
  const [editora, setEditora] = useState('');
  const [dataPublicacao, setDataPublicacao] = useState('');
  const [numPaginas, setNumPaginas] = useState('');
  const [preco, setPreco] = useState('');
  const [moeda, setMoeda] = useState('BRL');
  const [linksCompra, setLinksCompra] = useState<BookPurchaseLink[]>(() =>
    normalizeInitialBookLinks()
  );
  const [tags, setTags] = useState('');
  const [status, setStatus] = useState<'publicado' | 'rascunho' | 'agendado'>('publicado');
  const [publicarEm, setPublicarEm] = useState('');
  const [ordem, setOrdem] = useState(0);
  const [destaque, setDestaque] = useState(false);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [imagemFile, setImagemFile] = useState<File | null>(null);
  const [removerImagem, setRemoverImagem] = useState(false);

  const [editorTab, setEditorTab] = useState<'write' | 'preview'>('write');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (isEdit && id) {
          const res = await adminApi.getPost(Number(id));
          if (!active) return;
          setCategorias(res.categorias);
          const p = res.post;
          setTitulo(p.titulo);
          setSubtitulo(p.subtitulo || '');
          setSlug(p.slug || '');
          setSeoTitle(p.seo_title || '');
          setSeoDescription(p.seo_description || '');
          setImagemAlt(p.imagem_alt || '');
          setCategoryId(p.category_id);
          setDescricao(p.descricao || '');
          setConteudo(p.conteudo || '');
          setLinkExterno(p.link_externo || '');
          setVideoUrl(p.video_url || '');
          setFormato(p.formato || '');
          setIsbn(p.isbn || '');
          setEditora(p.editora || '');
          setDataPublicacao(p.data_publicacao || '');
          setNumPaginas(p.num_paginas ? String(p.num_paginas) : '');
          setPreco(p.preco !== null && p.preco !== undefined ? String(p.preco) : '');
          setMoeda(p.moeda || 'BRL');
          setLinksCompra(normalizeInitialBookLinks(p.links_compra));
          setTags((p.tags || []).map((t) => t.nome).join(', '));
          setStatus(p.status);
          setPublicarEm(p.publicar_em ? p.publicar_em.slice(0, 16).replace(' ', 'T') : '');
          setOrdem(p.ordem || 0);
          setDestaque(Boolean(p.destaque));
          setCurrentImage(p.imagem_url || null);
        } else {
          const res = await adminApi.categorias();
          if (!active) return;
          setCategorias(res.categorias);
          const booksCat = res.categorias.find((c) => c.slug === 'livros');
          if (booksCat) setCategoryId(booksCat.id);
        }
      } catch (err) {
        notify(err instanceof ApiError ? err.message : 'Erro ao carregar dados.', 'error');
        navigate(`/${ADMIN_SLUG}/posts`);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate, notify]);

  const isBookCategory = categorias.find((c) => c.id === categoryId)?.slug === 'livros';

  const insertTag = (before: string, after = '') => {
    const el = document.getElementById('post-conteudo') as HTMLTextAreaElement | null;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = conteudo.slice(start, end) || 'texto';
    const next = conteudo.slice(0, start) + before + selected + after + conteudo.slice(end);
    setConteudo(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSaving(true);

    const fd = new FormData();
    fd.append('titulo', titulo);
    fd.append('subtitulo', subtitulo);
    if (isEdit && slug.trim() !== '') fd.append('slug', slug.trim());
    fd.append('seo_title', seoTitle);
    fd.append('seo_description', seoDescription);
    fd.append('imagem_alt', imagemAlt);
    fd.append('category_id', String(categoryId));
    fd.append('descricao', descricao);
    fd.append('conteudo', conteudo);
    fd.append('link_externo', linkExterno);
    fd.append('video_url', videoUrl);
    fd.append('formato', formato);
    fd.append('isbn', isbn);
    fd.append('editora', editora);
    fd.append('data_publicacao', dataPublicacao);
    fd.append('num_paginas', numPaginas);
    fd.append('preco', preco);
    fd.append('moeda', moeda);

    if (isBookCategory) {
      const filledLinks = linksCompra
        .map((l) => ({
          store: (l.store || '').trim(),
          label: (l.label ?? l.subtitle ?? '').trim(),
          url: (l.url || '').trim(),
        }))
        .filter((l) => l.url !== '');
      fd.append('links_compra', filledLinks.length > 0 ? JSON.stringify(filledLinks) : '');
    }

    fd.append('tags', tags);
    fd.append('status', status);
    fd.append('publicar_em', publicarEm ? publicarEm.replace('T', ' ') + ':00' : '');
    fd.append('ordem', String(ordem));
    fd.append('destaque', destaque ? '1' : '0');
    if (removerImagem) fd.append('remover_imagem', '1');
    if (imagemFile) fd.append('imagem', imagemFile);

    try {
      const res =
        isEdit && id
          ? await adminApi.updatePost(Number(id), fd)
          : await adminApi.createPost(fd);
      notify(res.message);
      navigate(`/${ADMIN_SLUG}/posts`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setErrors(err.errors);
        notify(err.message, 'error');
      } else {
        notify('Erro ao salvar publicação.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-slate-400 text-sm">Carregando formulário...</p>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to={`/${ADMIN_SLUG}/posts`}
            className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para Publicações
          </Link>
          <h1 className="text-2xl font-bold text-white">
            {isEdit
              ? isBookCategory
                ? 'Editar Livro'
                : 'Editar Publicação'
              : isBookCategory
                ? 'Novo Livro'
                : 'Nova Publicação'}
          </h1>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5"
      >
        <div className="grid sm:grid-cols-[2fr,1fr] gap-4">
          <div>
            <label htmlFor="post-titulo" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Título *
            </label>
            <input
              id="post-titulo"
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
            {errors.titulo && <p className="text-xs text-red-400 mt-1">{errors.titulo}</p>}
          </div>

          <div>
            <label htmlFor="post-cat" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Categoria *
            </label>
            <select
              id="post-cat"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            >
              <option value={0}>Selecione...</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                  {c.serie ? ` (${c.serie}º Ano)` : ''}
                </option>
              ))}
            </select>
            {errors.category_id && (
              <p className="text-xs text-red-400 mt-1">{errors.category_id}</p>
            )}
          </div>
        </div>

        {isBookCategory && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="post-subtitulo" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Subtítulo / Coleção (opcional)
              </label>
              <input
                id="post-subtitulo"
                type="text"
                value={subtitulo}
                onChange={(e) => setSubtitulo(e.target.value)}
                placeholder="Ex: Coleção Matemática com o Software MAXIMA"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="post-formato" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Formatos disponíveis (opcional)
              </label>
              <input
                id="post-formato"
                type="text"
                value={formato}
                onChange={(e) => setFormato(e.target.value)}
                placeholder="Ex: Impresso e E-book Kindle"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="post-desc" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Descrição curta (exibida nos cards e meta description SEO)
          </label>
          <textarea
            id="post-desc"
            rows={2}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
        </div>

        {/* Editor de Conteúdo Rico */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label htmlFor="post-conteudo" className="text-xs font-semibold text-slate-300">
              {isBookCategory
                ? 'Sinopse Completa / Sumário da Obra (HTML seguro)'
                : 'Conteúdo Completo (HTML seguro / Texto)'}
            </label>
            <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1 text-xs">
              <button
                type="button"
                onClick={() => insertTag('<strong>', '</strong>')}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title="Negrito"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertTag('<em>', '</em>')}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title="Itálico"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertTag('<h2>', '</h2>')}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title="Subtítulo"
              >
                <Heading2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertTag('<ul>\n  <li>', '</li>\n</ul>')}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title="Lista"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertTag('<pre><code>', '</code></pre>')}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title="Bloco de código / fórmula"
              >
                <Code className="w-3.5 h-3.5" />
              </button>
              <span className="mx-1 text-slate-700">|</span>
              <button
                type="button"
                onClick={() => setEditorTab(editorTab === 'write' ? 'preview' : 'write')}
                className="px-2 py-1 rounded bg-slate-800 text-sky-300 font-medium"
              >
                {editorTab === 'write' ? 'Pré-visualizar' : 'Editar'}
              </button>
            </div>
          </div>

          {editorTab === 'write' ? (
            <textarea
              id="post-conteudo"
              rows={8}
              value={conteudo}
              onChange={(e) => setConteudo(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white"
            />
          ) : /<[a-z][\s\S]*>/i.test(conteudo) ? (
            <div
              className="prose-portal min-h-[200px] rounded-xl bg-slate-950 border border-slate-700 p-4 text-sm text-slate-200"
              dangerouslySetInnerHTML={{ __html: conteudo }}
            />
          ) : (
            <div className="min-h-[200px] rounded-xl bg-slate-950 border border-slate-700 p-4 text-sm text-slate-200 whitespace-pre-line">
              {conteudo || 'Sem conteúdo.'}
            </div>
          )}
        </div>

        {/* Vídeo / Link Externo + Tags */}
        <div className="grid sm:grid-cols-2 gap-4">
          {isBookCategory ? (
            <div>
              <label htmlFor="post-video" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 mb-1.5">
                <Video className="w-3.5 h-3.5 text-sky-400" />
                Vídeo de Apresentação (YouTube opcional)
              </label>
              <input
                id="post-video"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              {errors.video_url && (
                <p className="text-xs text-red-400 mt-1">{errors.video_url}</p>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor="post-link" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Link Externo (Khan Academy, YouTube, etc.)
              </label>
              <input
                id="post-link"
                type="url"
                value={linkExterno}
                onChange={(e) => setLinkExterno(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              {errors.link_externo && (
                <p className="text-xs text-red-400 mt-1">{errors.link_externo}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="post-tags" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Tags / Temas (separados por vírgula)
            </label>
            <input
              id="post-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Prova Paulista, 1ª Série EM, Software MAXIMA"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>
        </div>

        {/* Lojas Dinâmicas (N lojas com drag-and-drop e validação HTTPS) */}
        {isBookCategory && (
          <BookLinksFields
            links={linksCompra}
            onChange={setLinksCompra}
            error={errors.links_compra}
          />
        )}

        {/* Capa com Preview e Recorte 3:4 */}
        <CoverCropField
          currentImageUrl={currentImage}
          removerImagem={removerImagem}
          onSelectFile={setImagemFile}
          onToggleRemoveCurrent={setRemoverImagem}
          error={errors.imagem}
        />

        {/* Metadados Estruturados Opcionais (Schema.org Book & Offer) */}
        {isBookCategory && (
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Ficha Técnica / Schema.org Book (todos opcionais)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Preencha apenas dados reais da obra. O preço só gera marcação <code>Offer</code> no JSON-LD se for informado.
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">ISBN</label>
                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="Ex: 978-65-..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Editora</label>
                <input
                  type="text"
                  value={editora}
                  onChange={(e) => setEditora(e.target.value)}
                  placeholder="Ex: Independente / Clube de Autores"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Data de publicação</label>
                <input
                  type="date"
                  value={dataPublicacao}
                  onChange={(e) => setDataPublicacao(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nº de páginas</label>
                <input
                  type="number"
                  min={1}
                  value={numPaginas}
                  onChange={(e) => setNumPaginas(e.target.value)}
                  placeholder="Ex: 180"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Preço real (opcional)</label>
                <input
                  type="text"
                  value={preco}
                  onChange={(e) => setPreco(e.target.value)}
                  placeholder="Ex: 29.90 (vazio = não exibir Offer)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Moeda</label>
                <input
                  type="text"
                  maxLength={3}
                  value={moeda}
                  onChange={(e) => setMoeda(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* SEO & Pré-visualização Google */}
        {isBookCategory && (
          <SeoFieldsSection
            basePath="/livros/"
            slug={slug}
            onSlugChange={setSlug}
            showSlugField={isEdit}
            defaultTitle={titulo ? `${titulo} — Livro Prof. Me. Richard` : ''}
            defaultDescription={descricao}
            seoTitle={seoTitle}
            seoDescription={seoDescription}
            onSeoTitleChange={setSeoTitle}
            onSeoDescriptionChange={setSeoDescription}
            showImageAlt
            imagemAlt={imagemAlt}
            onImagemAltChange={setImagemAlt}
          />
        )}

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="post-status" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Status
            </label>
            <select
              id="post-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            >
              <option value="publicado">Publicado</option>
              <option value="rascunho">Rascunho</option>
              <option value="agendado">Agendado</option>
            </select>
          </div>

          <div>
            <label htmlFor="post-pub" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Agendamento {status === 'agendado' ? '*' : ''}
            </label>
            <input
              id="post-pub"
              type="datetime-local"
              required={status === 'agendado'}
              value={publicarEm}
              onChange={(e) => setPublicarEm(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
            {errors.publicar_em && (
              <p className="text-xs text-red-400 mt-1">{errors.publicar_em}</p>
            )}
          </div>

          <div>
            <label htmlFor="post-ordem" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Ordem na vitrine (menor aparece primeiro)
            </label>
            <input
              id="post-ordem"
              type="number"
              min={0}
              value={ordem}
              onChange={(e) => setOrdem(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={destaque}
            onChange={(e) => setDestaque(e.target.checked)}
            className="rounded border-slate-600 bg-slate-950 text-amber-400"
          />
          <span>
            Exibir em <strong>Mais Procurados &amp; Destaques</strong> (Home e topo de Livros)
          </span>
        </label>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
          <Link
            to={`/${ADMIN_SLUG}/posts`}
            className="px-4 py-2.5 rounded-xl bg-slate-800 text-sm font-medium text-slate-200"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-sm"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Salvando...' : 'Salvar Publicação'}
          </button>
        </div>
      </form>
    </div>
  );
};
