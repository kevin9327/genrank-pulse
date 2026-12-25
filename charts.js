/**
 * GenRank Pulse - Pure Inline SVG Visualizations (Zero-CDN)
 * Follows Hallmark data-viz.md:
 *   - Inline SVG built for real data, tabular numerals, zero-baseline bars
 *   - Warm Coral lightness ramp tokens (--color-series-1..4, --color-heat-0..4)
 *   - No dual axes, no pie/donut walls, no mark shadows, full ARIA labels
 */
(function (global) {
  "use strict";

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /**
   * 1. Naver AI Briefing Gap Horizontal Bar Chart (Global LLM Avg vs Naver AI Briefing)
   */
  function renderNaverGapSvg(brands, selectedSlug) {
    const rowH = 54;
    const padTop = 32;
    const padBottom = 26;
    const padLeft = 104;
    const padRight = 84;
    const width = 560;
    const chartW = width - padLeft - padRight;
    const height = padTop + brands.length * rowH + padBottom;

    const gridTicks = [0, 25, 50, 75, 100];
    let gridLines = "";
    let tickLabels = "";
    gridTicks.forEach((pct) => {
      const x = padLeft + (chartW * pct) / 100;
      gridLines += `<line x1="${x.toFixed(1)}" y1="${padTop - 6}" x2="${x.toFixed(1)}" y2="${height - padBottom}" class="svg-gridline" />`;
      tickLabels += `<text x="${x.toFixed(1)}" y="${height - 8}" text-anchor="middle" class="svg-axis-label">${pct}%</text>`;
    });

    let rowsSvg = "";
    brands.forEach((b, idx) => {
      const yBase = padTop + idx * rowH;
      const isSel = b.slug === selectedSlug;
      const globalPct = Math.round((b.global_avg_rate || 0) * 100);
      const naverPct = Math.round((b.naver_rate || 0) * 100);
      const gap = b.naver_gap_pp || 0;
      const globalW = Math.max(2, (chartW * globalPct) / 100);
      const naverW = Math.max(2, (chartW * naverPct) / 100);

      const gapStr = gap > 0 ? `+${gap}%p` : `${gap}%p`;
      const gapClass = gap <= -10 ? "svg-gap-neg" : gap >= 8 ? "svg-gap-pos" : "svg-gap-flat";

      if (isSel) {
        rowsSvg += `<rect x="0" y="${yBase - 4}" width="${width}" height="${rowH - 4}" rx="4" class="svg-row-active" />`;
      }

      rowsSvg += `
        <text x="${padLeft - 12}" y="${yBase + 18}" text-anchor="end" class="${isSel ? "svg-brand-selected" : "svg-brand-label"}">${escapeHtml(b.name)}</text>
        <text x="${padLeft - 12}" y="${yBase + 34}" text-anchor="end" class="svg-sub-label">#${b.category_rank}</text>
        <rect x="${padLeft}" y="${yBase + 6}" width="${globalW.toFixed(1)}" height="12" rx="2" class="svg-bar-global" />
        <text x="${(padLeft + globalW + 6).toFixed(1)}" y="${yBase + 16}" class="svg-val-label">${globalPct}%</text>
        <rect x="${padLeft}" y="${yBase + 23}" width="${naverW.toFixed(1)}" height="12" rx="2" class="svg-bar-naver" />
        <text x="${(padLeft + naverW + 6).toFixed(1)}" y="${yBase + 33}" class="svg-val-label">${naverPct}%</text>
        <text x="${width - 8}" y="${yBase + 26}" text-anchor="end" class="${gapClass}">${gapStr}</text>
      `;
    });

    return `
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="글로벌 AI 평균 대비 네이버 AI 브리핑 언급 점유율 비교 막대 차트">
        <text x="${padLeft}" y="16" class="svg-legend-title">글로벌 LLM 평균 (ChatGPT, Claude, Gemini) 대비 네이버 AI 브리핑</text>
        <text x="${width - 8}" y="16" text-anchor="end" class="svg-legend-title">네이버 갭</text>
        ${gridLines}
        ${rowsSvg}
        ${tickLabels}
      </svg>
    `;
  }

  /**
   * 2. 8-Week Rank Trend Line Chart (Selected Brand vs Category Leader)
   */
  function renderTrendSvg(weeks, selectedBrand, leaderBrand) {
    const width = 560;
    const height = 236;
    const padTop = 26;
    const padRight = 28;
    const padBottom = 34;
    const padLeft = 44;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const wList = weeks && weeks.length ? weeks : global.GENRANK_SAMPLE.WEEKS_8;
    const maxRank = 6;
    const xAt = (i) => padLeft + (wList.length > 1 ? (plotW * i) / (wList.length - 1) : plotW / 2);
    const yAt = (rank) => {
      const clamped = Math.max(1, Math.min(maxRank, Number(rank || maxRank)));
      return padTop + ((clamped - 1) / (maxRank - 1)) * plotH;
    };

    let gridSvg = "";
    [1, 2, 3, 4, 5, 6].forEach((rk) => {
      const y = yAt(rk);
      gridSvg += `<line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" class="svg-gridline" />`;
      gridSvg += `<text x="${padLeft - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="svg-axis-label">${rk}위</text>`;
    });

    let xLabels = "";
    let versionMark = "";
    wList.forEach((w, i) => {
      const x = xAt(i);
      xLabels += `<text x="${x.toFixed(1)}" y="${height - 10}" text-anchor="middle" class="svg-axis-label">${escapeHtml(w.label)}</text>`;
      if (i > 0 && w.methodology_version !== wList[i - 1].methodology_version) {
        versionMark += `
          <line x1="${x.toFixed(1)}" y1="${padTop}" x2="${x.toFixed(1)}" y2="${padTop + plotH}" class="svg-version-line" />
          <text x="${(x + 4).toFixed(1)}" y="${padTop + 11}" class="svg-sub-label">v${escapeHtml(w.methodology_version)}</text>
        `;
      }
    });

    const buildLine = (ranks) => {
      const arr = Array.isArray(ranks) && ranks.length ? ranks : wList.map(() => selectedBrand.category_rank || 1);
      const pts = wList.map((_, i) => {
        const val = arr[Math.min(i, arr.length - 1)];
        return { x: xAt(i), y: yAt(val), val: val };
      });
      const d = pts.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      return { d: d, pts: pts };
    };

    const selSeries = buildLine(selectedBrand.trend_ranks);
    const sameAsLeader = leaderBrand.id === selectedBrand.id;
    const leadSeries = sameAsLeader ? null : buildLine(leaderBrand.trend_ranks);

    let leaderPathSvg = "";
    if (leadSeries) {
      const lastLead = leadSeries.pts[leadSeries.pts.length - 1];
      leaderPathSvg = `
        <path d="${leadSeries.d}" fill="none" class="svg-line-leader" />
        <circle cx="${lastLead.x.toFixed(1)}" cy="${lastLead.y.toFixed(1)}" r="4" class="svg-dot-leader" />
      `;
    }

    const firstSel = selSeries.pts[0];
    const lastSel = selSeries.pts[selSeries.pts.length - 1];

    return `
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(selectedBrand.name)} 주간 AI 추천 순위 추이 선 차트">
        ${gridSvg}
        ${versionMark}
        ${leaderPathSvg}
        <path d="${selSeries.d}" fill="none" class="svg-line-selected" />
        <circle cx="${firstSel.x.toFixed(1)}" cy="${firstSel.y.toFixed(1)}" r="4" class="svg-dot-selected" />
        <circle cx="${lastSel.x.toFixed(1)}" cy="${lastSel.y.toFixed(1)}" r="5" class="svg-dot-selected" />
        <text x="${(lastSel.x - 2).toFixed(1)}" y="${(lastSel.y - 10).toFixed(1)}" text-anchor="end" class="svg-brand-selected">${lastSel.val}위</text>
        ${xLabels}
      </svg>
    `;
  }

  /**
   * 3. Source-Type Stacked Horizontal Bar (Naver AI Briefing vs Global LLM)
   */
  function renderSourceTypeBarSvg(sourceTypes) {
    const labels = global.GENRANK_SAMPLE.SOURCE_TYPE_LABELS;
    const width = 560;
    const height = 112;
    const barX = 116;
    const barW = 428;
    const barH = 22;

    const topTypes = (sourceTypes || []).slice(0, 5);
    const toneClasses = ["svg-seg-1", "svg-seg-2", "svg-seg-3", "svg-seg-4", "svg-seg-5"];

    function buildRow(y, rowLabel, prop) {
      const total = topTypes.reduce((acc, t) => acc + Number(t[prop] || 0), 0) || 1;
      let cursor = barX;
      let segs = `<text x="${barX - 12}" y="${y + 15}" text-anchor="end" class="svg-brand-label">${escapeHtml(rowLabel)}</text>`;
      topTypes.forEach((t, idx) => {
        const share = Number(t[prop] || 0) / total;
        const w = Math.max(0, share * barW);
        if (w >= 2) {
          segs += `<rect x="${cursor.toFixed(1)}" y="${y}" width="${Math.max(1, w - 2).toFixed(1)}" height="${barH}" rx="2" class="${toneClasses[idx % toneClasses.length]}" />`;
          if (w >= 46) {
            const pctText = `${Math.round(share * 100)}%`;
            const textCls = idx <= 1 ? "svg-seg-text-light" : "svg-seg-text-dark";
            segs += `<text x="${(cursor + w / 2 - 1).toFixed(1)}" y="${y + 15}" text-anchor="middle" class="${textCls}">${pctText}</text>`;
          }
        }
        cursor += w;
      });
      return segs;
    }

    let legend = "";
    let lx = 0;
    topTypes.forEach((t, idx) => {
      const text = labels[t.type] || t.type;
      legend += `
        <rect x="${lx}" y="92" width="10" height="10" rx="2" class="${toneClasses[idx % toneClasses.length]}" />
        <text x="${lx + 14}" y="101" class="svg-sub-label">${escapeHtml(text)}</text>
      `;
      lx += 110;
    });

    return `
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="네이버 AI 브리핑과 글로벌 LLM의 인용 출처 도메인 유형 비중 누적 막대 차트">
        ${buildRow(12, "네이버 브리핑", "naver_share")}
        ${buildRow(46, "글로벌 LLM", "global_share")}
        ${legend}
      </svg>
    `;
  }

  global.GENRANK_CHARTS = {
    renderNaverGapSvg: renderNaverGapSvg,
    renderTrendSvg: renderTrendSvg,
    renderSourceTypeBarSvg: renderSourceTypeBarSvg
  };
})(window);
