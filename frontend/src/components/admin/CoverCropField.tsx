import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, Image as ImageIcon, RotateCcw, Trash2 } from 'lucide-react';

interface CoverCropFieldProps {
  currentImageUrl: string | null;
  removerImagem: boolean;
  onSelectFile: (file: File | null) => void;
  onToggleRemoveCurrent: (remove: boolean) => void;
  error?: string;
}

/**
 * Campo de capa com preview 3:4 imediato e recorte interativo em Canvas (gera WebP otimizado).
 */
export const CoverCropField: React.FC<CoverCropFieldProps> = ({
  currentImageUrl,
  removerImagem,
  onSelectFile,
  onToggleRemoveCurrent,
  error,
}) => {
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [cropMode, setCropMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [croppedPreview, setCroppedPreview] = useState<string | null>(null);
  const imgObjRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!rawFile) {
      setPreviewSrc(null);
      setCroppedPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(rawFile);
    setPreviewSrc(objectUrl);

    const img = new Image();
    img.onload = () => {
      imgObjRef.current = img;
    };
    img.src = objectUrl;

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [rawFile]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setRawFile(file);
    setCroppedPreview(null);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setCropMode(Boolean(file));
    onToggleRemoveCurrent(false);
    onSelectFile(file);
  };

  const applyCrop = () => {
    const img = imgObjRef.current;
    if (!img || !rawFile) return;

    const targetW = 720;
    const targetH = 960; // Proporção editorial 3:4
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseScale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
    const scale = baseScale * zoom;
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;

    const maxShiftX = Math.max(0, (drawW - targetW) / 2);
    const maxShiftY = Math.max(0, (drawH - targetH) / 2);

    const dx = (targetW - drawW) / 2 + (offsetX / 100) * maxShiftX;
    const dy = (targetH - drawH) / 2 + (offsetY / 100) * maxShiftY;

    ctx.fillStyle = '#0E1E36';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, dx, dy, drawW, drawH);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const baseName = rawFile.name.replace(/\.[^.]+$/, '');
        const croppedFile = new File([blob], `${baseName}-capa.webp`, {
          type: 'image/webp',
        });
        if (croppedPreview) URL.revokeObjectURL(croppedPreview);
        setCroppedPreview(URL.createObjectURL(blob));
        setCropMode(false);
        onSelectFile(croppedFile);
      },
      'image/webp',
      0.86
    );
  };

  const resetToOriginal = () => {
    if (croppedPreview) URL.revokeObjectURL(croppedPreview);
    setCroppedPreview(null);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    onSelectFile(rawFile);
  };

  const activePreview =
    croppedPreview || previewSrc || (!removerImagem ? currentImageUrl : null);

  return (
    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <label htmlFor="post-img" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
            <ImageIcon className="w-4 h-4 text-sky-400" />
            Imagem de Capa (JPG, PNG ou WebP até 10MB)
          </label>
          <p className="text-xs text-slate-400 mt-0.5">
            Proporção ideal 3:4. Você pode recortar e converter automaticamente para WebP antes de salvar.
          </p>
        </div>

        <input
          id="post-img"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileInput}
          className="text-xs text-slate-300 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-slate-800 file:text-sky-300 file:font-semibold hover:file:bg-slate-700"
        />
      </div>

      {activePreview && (
        <div className="grid sm:grid-cols-[150px,1fr] gap-5 items-start pt-2 border-t border-slate-800">
          <div className="w-36 aspect-[3/4] rounded-xl overflow-hidden bg-slate-900 border border-slate-700 shadow-lg relative mx-auto sm:mx-0">
            <img
              src={activePreview}
              alt="Pré-visualização da capa"
              style={
                cropMode && previewSrc && !croppedPreview
                  ? {
                      transform: `scale(${zoom}) translate(${offsetX * 0.25}%, ${offsetY * 0.25}%)`,
                    }
                  : undefined
              }
              className="w-full h-full object-cover transition-transform duration-75"
            />
          </div>

          <div className="space-y-3">
            {rawFile ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCropMode((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    {cropMode ? 'Fechar ajuste' : 'Ajustar recorte 3:4'}
                  </button>
                  {croppedPreview && (
                    <button
                      type="button"
                      onClick={resetToOriginal}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Usar arquivo original
                    </button>
                  )}
                </div>

                {cropMode && (
                  <div className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5 text-xs">
                    <div>
                      <div className="flex justify-between text-slate-400 mb-1">
                        <span>Zoom</span>
                        <span>{Math.round(zoom * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={2.4}
                        step={0.05}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        aria-label="Zoom do recorte da capa"
                        className="w-full accent-sky-400"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="block text-slate-400 mb-1">Posição horizontal</span>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          step={2}
                          value={offsetX}
                          onChange={(e) => setOffsetX(Number(e.target.value))}
                          aria-label="Ajuste horizontal da capa"
                          className="w-full accent-sky-400"
                        />
                      </div>
                      <div>
                        <span className="block text-slate-400 mb-1">Posição vertical</span>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          step={2}
                          value={offsetY}
                          onChange={(e) => setOffsetY(Number(e.target.value))}
                          aria-label="Ajuste vertical da capa"
                          className="w-full accent-sky-400"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={applyCrop}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Aplicar recorte 3:4 (WebP)
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-400">Capa atual salva no catálogo.</p>
                <button
                  type="button"
                  onClick={() => onToggleRemoveCurrent(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remover capa atual
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {removerImagem && !rawFile && (
        <div className="flex items-center justify-between rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-300">
          <span>A capa atual será removida ao salvar.</span>
          <button
            type="button"
            onClick={() => onToggleRemoveCurrent(false)}
            className="underline font-semibold"
          >
            Desfazer
          </button>
        </div>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
};
