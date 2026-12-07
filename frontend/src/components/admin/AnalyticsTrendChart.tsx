import React, { useState } from 'react';
import type { AnalyticsDailyPoint } from '../../types/portal';

interface AnalyticsTrendChartProps {
  data: AnalyticsDailyPoint[];
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

/**
 * Gráfico diário de visitantes únicos e visualizações de página em SVG puro (zero dependências),
 * acompanhado de tabela alternativa acessível para leitores de tela e alternância visual.
 */
export const AnalyticsTrendChart: React.FC<AnalyticsTrendChartProps> = ({ data }) => {
  const [showTable, setShowTable] = useState(false);

  if (!data || data.length === 0) {
    return (
      <p className="text-sm text-slate-500 py-8 text-center">
        Ainda não há pontos diários registrados neste período.
      </p>
    );
  }

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.pageviews, d.visitors))
  );

  const width = 760;
  const height = 220;
  const padL = 38;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const xFor = (idx: number) =>
    data.length === 1 ? padL + chartW / 2 : padL + (idx / (data.length - 1)) * chartW;
  const yFor = (val: number) => padT + chartH - (val / maxVal) * chartH;

  const pageviewPoints = data.map((d, i) => `${xFor(i).toFixed(1)},${yFor(d.pageviews).toFixed(1)}`).join(' ');
  const visitorPoints = data.map((d, i) => `${xFor(i).toFixed(1)},${yFor(d.visitors).toFixed(1)}`).join(' ');

  const pageviewArea =
    data.length > 1
      ? `${padL},${padT + chartH} ${pageviewPoints} ${xFor(data.length - 1).toFixed(1)},${padT + chartH}`
      : '';

  const labelStep = Math.max(1, Math.ceil(data.length / 7));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="w-3 h-1.5 rounded-full bg-sky-400 inline-block" />
            Visualizações
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="w-3 h-1.5 rounded-full bg-amber-400 inline-block" />
            Visitantes únicos
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="text-sky-400 hover:underline font-medium"
        >
          {showTable ? 'Ver gráfico' : 'Ver dados em tabela'}
        </button>
      </div>

      {!showTable ? (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Gráfico diário de visitantes únicos e visualizações de página"
            className="w-full h-auto min-w-[460px]"
          >
            {/* Linhas horizontais de grade */}
            {[0, 0.5, 1].map((frac) => {
              const y = padT + chartH - frac * chartH;
              const val = Math.round(maxVal * frac);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="#1E293B"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#64748B"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {pageviewArea && (
              <polygon points={pageviewArea} fill="rgba(56, 189, 248, 0.12)" />
            )}

            {data.length > 1 ? (
              <>
                <polyline
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={pageviewPoints}
                />
                <polyline
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={visitorPoints}
                />
              </>
            ) : (
              <>
                <circle cx={xFor(0)} cy={yFor(data[0].pageviews)} r="5" fill="#38BDF8" />
                <circle cx={xFor(0)} cy={yFor(data[0].visitors)} r="5" fill="#FBBF24" />
              </>
            )}

            {/* Pontos interativos com tooltip nativo */}
            {data.map((d, idx) => (
              <g key={d.dia}>
                <circle cx={xFor(idx)} cy={yFor(d.pageviews)} r="3" fill="#38BDF8">
                  <title>{`${formatShortDate(d.dia)}: ${d.pageviews} visualizações | ${d.visitors} visitantes | ${d.book_opens} aberturas | ${d.store_clicks} cliques`}</title>
                </circle>
                <circle cx={xFor(idx)} cy={yFor(d.visitors)} r="3" fill="#FBBF24">
                  <title>{`${formatShortDate(d.dia)}: ${d.visitors} visitantes únicos`}</title>
                </circle>
                {(idx % labelStep === 0 || idx === data.length - 1) && (
                  <text
                    x={xFor(idx)}
                    y={height - 8}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {formatShortDate(d.dia)}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      ) : null}

      {/* Tabela sempre disponível para leitores de tela (sr-only quando o gráfico está visível) */}
      <div className={showTable ? 'overflow-x-auto max-h-64 overflow-y-auto rounded-xl border border-slate-800' : 'sr-only'}>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950 text-slate-400">
            <tr>
              <th className="px-3 py-2">Dia</th>
              <th className="px-3 py-2">Visitantes</th>
              <th className="px-3 py-2">Visualizações</th>
              <th className="px-3 py-2">Aberturas de livros</th>
              <th className="px-3 py-2">Cliques em lojas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-300">
            {data.map((row) => (
              <tr key={row.dia}>
                <td className="px-3 py-1.5 font-mono">{formatShortDate(row.dia)}</td>
                <td className="px-3 py-1.5 font-mono">{row.visitors}</td>
                <td className="px-3 py-1.5 font-mono">{row.pageviews}</td>
                <td className="px-3 py-1.5 font-mono">{row.book_opens}</td>
                <td className="px-3 py-1.5 font-mono">{row.store_clicks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
