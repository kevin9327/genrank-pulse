/**
 * GenRank Pulse - Main Interactive App Controller
 * Manages URL-synced state, Zero-Key Demo + Live GenRank API v2 BYOK dual mode,
 * 4 data UI states (loading, empty, error, full), and report/artifact exports.
 */
(function (global) {
  "use strict";

  const state = {
    mode: "sample",
    categoryKey: "beauty-skincare-export",
    selectedSlug: "cosrx",
    intentFilter: "all",
    searchQuery: "",
    activeTab: "radar",
    activeArtifact: "jsonld",
    liveCategoryView: null,
    lastLiveSearch: null
  };

  const els = {};

  function byId(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cacheElements() {
    const ids = [
      "mode-status-chip", "mode-status-text", "edition-badge",
      "toggle-api-btn", "export-json-btn", "export-pdf-btn",
      "api-drawer", "return-sample-btn", "api-connect-form",
      "api-key-input", "api-query-input", "api-lang-select", "api-proxy-input",
      "api-submit-btn", "api-feedback-line",
      "tel-ratelimit", "tel-quota-day", "tel-quota-month", "tel-cache-state", "api-log-list",
      "workspace-title", "workspace-subtitle", "category-switcher",
      "brand-select", "intent-select", "question-search-input",
      "tab-btn-radar", "tab-btn-evidence", "tab-btn-copilot",
      "panel-radar", "panel-evidence", "panel-copilot",
      "state-loading", "state-error", "state-empty", "state-full",
      "error-state-title", "error-state-message", "error-retry-btn", "error-fallback-btn",
      "reset-filters-btn",
      "kpi-rank", "kpi-rank-note", "kpi-inclusion", "kpi-inclusion-note",
      "kpi-naver-gap", "kpi-naver-note", "kpi-geo-score", "kpi-geo-note",
      "heatmap-caption", "window-caption", "heatmap-tbody",
      "naver-gap-chart", "trend-chart-title", "trend-chart-caption", "trend-chart",
      "legend-selected-name", "legend-leader-name",
      "evidence-question-title", "question-evidence-list",
      "geo-breakdown-title", "geo-breakdown-caption", "geo-pillars-container", "crawler-audit-grid",
      "citations-tbody", "source-type-chart",
      "copilot-studio-title", "art-tab-jsonld", "art-tab-faq", "art-tab-compare", "art-tab-llms",
      "copy-artifact-btn", "download-artifact-btn", "copy-feedback-line", "artifact-code-output",
      "action-plan-title", "action-plan-list"
    ];
    ids.forEach((id) => {
      els[id] = byId(id);
    });
  }

  function getActiveCategory() {
    if (state.mode === "live" && state.liveCategoryView) {
      return state.liveCategoryView;
    }
    const cats = global.GENRANK_SAMPLE.CATEGORIES;
    return cats[state.categoryKey] || cats[global.GENRANK_SAMPLE.CATEGORY_ORDER[0]];
  }

  function getSelectedBrand(category) {
    const brands = (category && category.brands) || [];
    return brands.find((b) => b.slug === state.selectedSlug) || brands[0] || null;
  }

  function syncUrlState() {
    try {
      const params = new URLSearchParams();
      params.set("cat", state.categoryKey);
      params.set("brand", state.selectedSlug);
      params.set("tab", state.activeTab);
      if (state.intentFilter !== "all") params.set("intent", state.intentFilter);
      const nextHash = `#${params.toString()}`;
      if (global.location.hash !== nextHash) {
        global.history.replaceState(null, "", nextHash);
      }
    } catch (_e) {
      // Ignore hash errors in restricted origins
    }
  }

  function restoreUrlState() {
    try {
      const raw = (global.location.hash || "").replace(/^#/, "");
      if (!raw || !raw.includes("=")) return;
      const params = new URLSearchParams(raw);
      const cat = params.get("cat");
      const brand = params.get("brand");
      const tab = params.get("tab");
      const intent = params.get("intent");
      if (cat && global.GENRANK_SAMPLE.CATEGORIES[cat]) {
        state.categoryKey = cat;
      }
      const activeCat = getActiveCategory();
      if (brand && activeCat.brands.some((b) => b.slug === brand)) {
        state.selectedSlug = brand;
      }
      if (tab && ["radar", "evidence", "copilot"].includes(tab)) {
        state.activeTab = tab;
      }
      if (intent && ["all", "best", "compare", "choose", "transactional"].includes(intent)) {
        state.intentFilter = intent;
      }
    } catch (_e) {
      // Fallback to default state
    }
  }

  function setViewState(viewName, errInfo) {
    els["state-loading"].hidden = viewName !== "loading";
    els["state-error"].hidden = viewName !== "error";
    els["state-empty"].hidden = viewName !== "empty";
    els["state-full"].hidden = viewName !== "full";

    if (viewName === "error" && errInfo) {
      els["error-state-title"].textContent = errInfo.title || "실시간 API 조회를 완료하지 못했습니다";
      els["error-state-message"].textContent = errInfo.message || "다시 시도하거나 샘플 데이터셋으로 전환해 주세요.";
    }
  }

  function renderCategorySwitcher() {
    const order = global.GENRANK_SAMPLE.CATEGORY_ORDER;
    const cats = global.GENRANK_SAMPLE.CATEGORIES;
    const html = order.map((key) => {
      const c = cats[key];
      const active = state.mode === "sample" && state.categoryKey === key;
      return `<button class="groove-btn" type="button" data-cat-key="${escapeHtml(key)}" aria-pressed="${active ? "true" : "false"}">${escapeHtml(c.name_ko)}</button>`;
    }).join("");
    els["category-switcher"].innerHTML = html;
  }

  function renderBrandSelect(category) {
    const html = category.brands.map((b) => {
      const selected = b.slug === state.selectedSlug ? " selected" : "";
      return `<option value="${escapeHtml(b.slug)}"${selected}>${escapeHtml(b.name)} (${b.category_rank}위)</option>`;
    }).join("");
    els["brand-select"].innerHTML = html;
    els["brand-select"].value = state.selectedSlug;
  }

  function renderStatusChrome(category) {
    const isLive = state.mode === "live";
    const chip = els["mode-status-chip"];
    chip.classList.remove("status-chip--live", "status-chip--warn");
    if (isLive) {
      chip.classList.add("status-chip--live");
      els["mode-status-text"].textContent = `실시간 GenRank API v2 (${(category.language || "ko").toUpperCase()})`;
    } else {
      els["mode-status-text"].textContent = "샘플 데이터셋 체험 모드";
    }

    const latestWeek = (category.window && category.window.to_week) || global.GENRANK_SAMPLE.LATEST_RUN.week_start;
    els["edition-badge"].textContent = `기준 주차 ${latestWeek}`;
    els["workspace-title"].textContent = `${category.name_ko} AI 브랜드 순위 레이더`;
    els["workspace-subtitle"].textContent = isLive
      ? `GenRank.com API v2 실시간 조회 결과입니다. 카테고리 내 ${category.brands_ranked}개 브랜드 기준 데이터를 분석합니다.`
      : `ChatGPT, Claude, Gemini, 네이버 AI 브리핑 4대 엔진 교차 추천 순위와 인용 근거 URL을 진단합니다.`;
  }

  function renderTelemetry() {
    const t = global.GENRANK_API.getTelemetry();
    const fmtPair = (obj, fallback) => (obj.remaining != null && obj.limit != null) ? `${obj.remaining} / ${obj.limit}` : fallback;
    els["tel-ratelimit"].textContent = fmtPair(t.rateLimit, "미호출 (공모전 30/분)");
    els["tel-quota-day"].textContent = fmtPair(t.quotaDay, "미호출 (공모전 1,000/일)");
    els["tel-quota-month"].textContent = fmtPair(t.quotaMonth, "미호출 (공모전 10,000/월)");

    if (t.staleAt) {
      els["tel-cache-state"].textContent = `Stale 캐시 (${t.staleAt.slice(0, 16)})`;
    } else if (t.cacheHit304) {
      els["tel-cache-state"].textContent = "ETag 304 캐시 적중";
    } else if (t.lastStatus) {
      els["tel-cache-state"].textContent = `HTTP ${t.lastStatus} (${t.lastEndpoint})`;
    } else {
      els["tel-cache-state"].textContent = "샘플 모드 대기";
    }

    if (t.requestLog.length) {
      els["api-log-list"].innerHTML = t.requestLog.map((entry) => `
        <li class="api-log-row">
          <span>${escapeHtml(entry.time)} GET ${escapeHtml(entry.route)}</span>
          <span>HTTP ${escapeHtml(entry.status)} (${entry.ms}ms) ${escapeHtml(entry.note)}</span>
        </li>
      `).join("");
    }
  }

  function heatToneClass(rank, rate) {
    if (rank === 1 && rate >= 0.70) return "heat-cell--4";
    if (rank <= 2 || rate >= 0.72) return "heat-cell--3";
    if (rank <= 3 || rate >= 0.58) return "heat-cell--2";
    if (rank <= 5 || rate >= 0.45) return "heat-cell--1";
    return "heat-cell--0";
  }

  function renderKpis(brand, category, geo) {
    const diff = (brand.previous_rank || brand.category_rank) - brand.category_rank;
    const diffText = diff > 0 ? `전주 대비 ${diff}계단 상승` : diff < 0 ? `전주 대비 ${Math.abs(diff)}계단 하락` : "전주 대비 순위 유지";
    els["kpi-rank"].textContent = `${brand.category_rank}위`;
    els["kpi-rank-note"].textContent = `${brand.name} (${diffText})`;

    const incPct = Math.round((brand.score_summary.inclusion_rate_4w || 0) * 100);
    els["kpi-inclusion"].textContent = `${incPct}%`;
    els["kpi-inclusion-note"].textContent = `4주 ${brand.score_summary.mentions_4w}회 언급 / ${brand.score_summary.trials_4w}회 측정`;

    const gap = brand.naver_gap_pp || 0;
    els["kpi-naver-gap"].textContent = `${gap > 0 ? "+" : ""}${gap}%p`;
    els["kpi-naver-note"].textContent = `네이버 ${Math.round((brand.naver_rate || 0) * 100)}% / 글로벌 ${Math.round((brand.global_avg_rate || 0) * 100)}%`;

    els["kpi-geo-score"].textContent = `${geo.total}점`;
    els["kpi-geo-note"].textContent = geo.gap_to_leader > 0
      ? `${geo.grade}, 1위 ${geo.leader_name} 대비 -${geo.gap_to_leader}점`
      : `${geo.grade}, 카테고리 최고 수준`;
  }

  function renderRadarTab(brand, category) {
    const win = category.window || { from_week: "2026-11-29", to_week: "2026-12-20" };
    els["window-caption"].textContent = `4주 집계 (${win.from_week} ~ ${win.to_week})`;

    const rowsHtml = category.brands.map((b) => {
      const isSel = b.slug === brand.slug;
      const bGeo = global.GENRANK_COPILOT.computeGeoScore(b, category);
      const gap = b.naver_gap_pp || 0;
      const gapCls = gap <= -10 ? "delta-tag--neg" : gap >= 8 ? "delta-tag--pos" : "delta-tag--flat";
      const gapTxt = `${gap > 0 ? "+" : ""}${gap}%p`;

      const engineCells = (b.cells || []).slice(0, 4).map((c) => {
        const pct = Math.round((c.inclusion_rate || 0) * 100);
        const cls = heatToneClass(c.rank, c.inclusion_rate);
        return `
          <td class="num">
            <span class="heat-cell ${cls}">
              <span class="heat-rank">${c.rank}위</span>
              <span class="heat-pct">${pct}%</span>
            </span>
          </td>
        `;
      }).join("");

      return `
        <tr class="heatmap-row${isSel ? " heatmap-row--selected" : ""}" data-brand-slug="${escapeHtml(b.slug)}">
          <td>
            <button class="brand-select-btn" type="button" data-brand-slug="${escapeHtml(b.slug)}">
              <span>${escapeHtml(b.name)} (${b.category_rank}위)</span>
              <span class="brand-select-sub">${escapeHtml(b.website || b.en_name)}</span>
            </button>
          </td>
          ${engineCells}
          <td class="num"><span class="delta-tag ${gapCls}">${gapTxt}</span></td>
          <td class="num">${bGeo.total}점</td>
        </tr>
      `;
    }).join("");

    els["heatmap-tbody"].innerHTML = rowsHtml;

    els["naver-gap-chart"].innerHTML = global.GENRANK_CHARTS.renderNaverGapSvg(category.brands, brand.slug);

    const leader = category.brands[0] || brand;
    const weeks = category.weeks || global.GENRANK_SAMPLE.WEEKS_8;
    els["trend-chart-title"].textContent = `${brand.name} 8주 AI 추천 순위 추이`;
    els["legend-selected-name"].textContent = brand.name;
    els["legend-leader-name"].textContent = leader.id === brand.id ? "현재 1위 유지 중" : `카테고리 1위 (${leader.name})`;
    els["trend-chart"].innerHTML = global.GENRANK_CHARTS.renderTrendSvg(weeks, brand, leader);
  }

  function renderEvidenceTab(brand, category, geo) {
    const qQuery = state.searchQuery.trim().toLowerCase();
    const filteredQuestions = (category.questions || []).filter((q) => {
      if (state.intentFilter !== "all" && q.intent !== state.intentFilter) return false;
      if (qQuery) {
        const hay = `${q.text} ${q.leader_name} ${q.why_leader_wins}`.toLowerCase();
        if (!hay.includes(qQuery)) return false;
      }
      return true;
    });

    const filteredCitations = (category.citations || []).filter((c) => {
      if (!qQuery) return true;
      const urlsText = (c.top_urls || []).map((u) => `${u.url} ${u.title}`).join(" ");
      return `${c.domain} ${c.type} ${urlsText}`.toLowerCase().includes(qQuery);
    });

    if (state.activeTab === "evidence" && !filteredQuestions.length && !filteredCitations.length) {
      setViewState("empty");
      return;
    }

    els["evidence-question-title"].textContent = `${brand.name} 기준 질문별 추천 격차 및 1위 채택 근거`;

    if (filteredQuestions.length) {
      const intentNames = { best: "최고 추천", compare: "경쟁 비교", choose: "조건 선택", transactional: "구매 전환" };
      const engines = ["ChatGPT", "Claude", "Gemini", "네이버"];
      els["question-evidence-list"].innerHTML = filteredQuestions.map((q) => {
        const brandDetail = (q.per_brand && q.per_brand[brand.slug]) || { ranks: [4, 4, 4, 4], excerpt: "카테고리 평균 노출 수준입니다." };
        const badges = engines.map((name, i) => `<span class="engine-badge">${name} ${brandDetail.ranks[i] || "-"}위</span>`).join("");
        const sigTotal = (q.signals && (q.signals.naver_pc + q.signals.naver_mobile + q.signals.google)) || 0;
        const sigText = sigTotal > 0
          ? `월간 검색 신호 네이버 ${((q.signals.naver_pc + q.signals.naver_mobile) / 1000).toFixed(1)}k / 구글 ${(q.signals.google / 1000).toFixed(1)}k`
          : `의도: ${intentNames[q.intent] || q.intent}`;

        return `
          <div class="question-row">
            <div class="question-top">
              <span class="question-title">${escapeHtml(q.text)}</span>
              <span class="question-signals">${escapeHtml(sigText)}</span>
            </div>
            <div class="question-rank-strip">
              <span class="delta-tag delta-tag--flat">1위: ${escapeHtml(q.leader_name)}</span>
              ${badges}
            </div>
            <p class="question-why"><strong>1위 채택 근거:</strong> ${escapeHtml(q.why_leader_wins)}</p>
            <p class="sheet-caption"><strong>${escapeHtml(brand.name)} 진단:</strong> ${escapeHtml(brandDetail.excerpt)}</p>
          </div>
        `;
      }).join("");
    } else {
      els["question-evidence-list"].innerHTML = `<p class="sheet-caption">현재 질문 의도/검색어 조건에 해당하는 질문이 없습니다. 상단 필터를 변경해 보세요.</p>`;
    }

    // GEO Pillars
    els["geo-breakdown-title"].textContent = `${brand.name} GEO 종합 ${geo.total}점 (${geo.grade})`;
    els["geo-pillars-container"].innerHTML = geo.pillars.map((p) => {
      const pct = Math.round((p.score / p.max) * 100);
      return `
        <div class="pillar-row">
          <div class="pillar-meta">
            <span>${escapeHtml(p.label)}</span>
            <span class="num">${p.score} / ${p.max}점</span>
          </div>
          <div class="pillar-track" aria-hidden="true">
            <div class="pillar-fill" style="width: ${pct}%"></div>
          </div>
          <span class="stat-note">${escapeHtml(p.detail)}</span>
        </div>
      `;
    }).join("");

    // Crawler readiness (entity.site v2.12.0)
    const site = brand.site || {};
    const reading = site.reading || {};
    const crawlers = reading.crawlers || {};
    const statusBadge = (val) => {
      if (val === "open" || val === true) return `<span class="delta-tag delta-tag--pos">허용</span>`;
      if (val === "partial") return `<span class="delta-tag delta-tag--flat">부분</span>`;
      return `<span class="delta-tag delta-tag--neg">차단/미비</span>`;
    };
    const auditItems = [
      { label: "GPTBot", status: crawlers.gptbot },
      { label: "ClaudeBot", status: crawlers.claudebot },
      { label: "Googlebot", status: crawlers.googlebot },
      { label: "Yeti (네이버)", status: crawlers.yeti },
      { label: "sitemap.xml", status: reading.has_sitemap },
      { label: "llms.txt", status: reading.has_llms_txt }
    ];
    els["crawler-audit-grid"].innerHTML = auditItems.map((item) => `
      <div class="crawler-item">
        <span class="crawler-name">${escapeHtml(item.label)}</span>
        ${statusBadge(item.status)}
      </div>
    `).join("");

    // Citations table
    const typeLabels = global.GENRANK_SAMPLE.SOURCE_TYPE_LABELS;
    els["citations-tbody"].innerHTML = filteredCitations.map((c) => {
      const topUrl = c.top_urls && c.top_urls[0];
      const urlHtml = topUrl
        ? `<div class="brand-select-sub"><a class="url-link" href="${escapeHtml(topUrl.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(topUrl.title)}</a></div>`
        : "";
      return `
        <tr>
          <td>
            <strong>${escapeHtml(c.domain)}</strong>
            ${urlHtml}
          </td>
          <td>${escapeHtml(typeLabels[c.type] || c.type)}</td>
          <td class="num">${c.responses}건</td>
          <td class="num">${(c.by_model && c.by_model[0]) || 0}건</td>
          <td class="num">${(c.by_model && c.by_model[3]) || 0}건</td>
        </tr>
      `;
    }).join("");

    els["source-type-chart"].innerHTML = global.GENRANK_CHARTS.renderSourceTypeBarSvg(category.source_types);
  }

  function getArtifactOutput(brand, category, kind) {
    const cp = global.GENRANK_COPILOT;
    if (kind === "faq") {
      return { content: cp.generateFaqMarkdown(brand, category), filename: `${brand.slug}-geo-faq.md`, mime: "text/markdown;charset=utf-8" };
    }
    if (kind === "compare") {
      return { content: cp.generateComparisonTable(brand, category), filename: `${brand.slug}-comparison-table.md`, mime: "text/markdown;charset=utf-8" };
    }
    if (kind === "llms") {
      return { content: cp.generateLlmsTxt(brand, category), filename: `${brand.slug}-llms.txt`, mime: "text/plain;charset=utf-8" };
    }
    return { content: cp.generateJsonLd(brand, category), filename: `${brand.slug}-schema.jsonld.html`, mime: "text/html;charset=utf-8" };
  }

  function renderCopilotTab(brand, category) {
    els["copilot-studio-title"].textContent = `${brand.name} 자동 개선 아티팩트 생성 스튜디오`;
    els["action-plan-title"].textContent = `${brand.name} 우선순위 GEO 개선 액션`;

    const actions = global.GENRANK_COPILOT.diagnoseActions(brand, category);
    els["action-plan-list"].innerHTML = actions.map((act) => `
      <li class="action-item">
        <div class="action-head">
          <span class="action-title">${escapeHtml(act.priority)}: ${escapeHtml(act.title)}</span>
          <span class="delta-tag delta-tag--pos">${escapeHtml(act.impact)}</span>
        </div>
        <p class="action-reason">${escapeHtml(act.reason)}</p>
      </li>
    `).join("");

    const artTabs = ["jsonld", "faq", "compare", "llms"];
    artTabs.forEach((k) => {
      const btn = els[`art-tab-${k}`];
      if (btn) btn.setAttribute("aria-selected", state.activeArtifact === k ? "true" : "false");
    });

    const out = getArtifactOutput(brand, category, state.activeArtifact);
    els["artifact-code-output"].textContent = out.content;
    els["copy-feedback-line"].textContent = "";
  }

  function renderActiveTabVisibility() {
    const tabs = ["radar", "evidence", "copilot"];
    tabs.forEach((t) => {
      const active = state.activeTab === t;
      els[`tab-btn-${t}`].setAttribute("aria-selected", active ? "true" : "false");
      els[`panel-${t}`].hidden = !active;
    });
  }

  function renderAll() {
    const category = getActiveCategory();
    const brand = getSelectedBrand(category);
    if (!brand) {
      setViewState("empty");
      return;
    }

    state.selectedSlug = brand.slug;
    const geo = global.GENRANK_COPILOT.computeGeoScore(brand, category);

    setViewState("full");
    renderStatusChrome(category);
    renderCategorySwitcher();
    renderBrandSelect(category);
    els["intent-select"].value = state.intentFilter;
    renderTelemetry();
    renderKpis(brand, category, geo);
    renderActiveTabVisibility();
    renderRadarTab(brand, category);
    renderEvidenceTab(brand, category, geo);
    renderCopilotTab(brand, category);
    syncUrlState();
  }

  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function runLiveLookup() {
    const apiKey = els["api-key-input"].value.trim();
    const query = els["api-query-input"].value.trim();
    const language = els["api-lang-select"].value || "ko";
    const proxyUrl = els["api-proxy-input"].value.trim() || "/api/genrank";

    els["api-key-input"].removeAttribute("aria-invalid");
    els["api-query-input"].removeAttribute("aria-invalid");
    els["api-feedback-line"].classList.remove("field-helper--error");

    if (!query || query.length < 2) {
      els["api-query-input"].setAttribute("aria-invalid", "true");
      els["api-feedback-line"].classList.add("field-helper--error");
      els["api-feedback-line"].textContent = "조회할 브랜드명 또는 웹사이트 도메인을 2자 이상 입력해 주세요.";
      els["api-query-input"].focus();
      return;
    }

    if (apiKey && !apiKey.startsWith("grk_")) {
      els["api-key-input"].setAttribute("aria-invalid", "true");
      els["api-feedback-line"].classList.add("field-helper--error");
      els["api-feedback-line"].textContent = "GenRank 공식 API 키는 grk_ 접두사로 시작합니다. 키 형식을 확인해 주세요.";
      els["api-key-input"].focus();
      return;
    }

    state.lastLiveSearch = { apiKey: apiKey, query: query, language: language, proxyUrl: proxyUrl };
    els["api-submit-btn"].disabled = true;
    els["api-feedback-line"].textContent = "GenRank API v2에 실시간 데이터를 요청하는 중입니다…";
    setViewState("loading");

    try {
      const res = await global.GENRANK_API.liveSearchAndLoad(query, {
        apiKey: apiKey,
        language: language,
        proxyUrl: proxyUrl
      });
      state.mode = "live";
      state.liveCategoryView = res.categoryView;
      state.selectedSlug = res.categoryView.selectedSlug;
      els["api-feedback-line"].textContent = `실시간 조회 완료: ${res.categoryView.name_ko} 카테고리에서 브랜드 데이터를 반영했습니다.`;
      renderAll();
    } catch (err) {
      renderTelemetry();
      els["api-feedback-line"].classList.add("field-helper--error");
      els["api-feedback-line"].textContent = err.message || "실시간 API 조회에 실패했습니다.";
      setViewState("error", {
        title: `GenRank API 조회 실패 (${err.code || "ERROR"})`,
        message: err.message
      });
    } finally {
      els["api-submit-btn"].disabled = false;
    }
  }

  function bindEvents() {
    els["toggle-api-btn"].addEventListener("click", () => {
      const isHidden = els["api-drawer"].hidden;
      els["api-drawer"].hidden = !isHidden;
      els["toggle-api-btn"].setAttribute("aria-expanded", isHidden ? "true" : "false");
      if (isHidden) {
        els["api-query-input"].focus();
      }
    });

    els["return-sample-btn"].addEventListener("click", () => {
      state.mode = "sample";
      state.liveCategoryView = null;
      global.GENRANK_API.setSampleMode();
      els["api-feedback-line"].classList.remove("field-helper--error");
      els["api-feedback-line"].textContent = "샘플 데이터셋 체험 모드로 전환했습니다.";
      renderAll();
    });

    els["api-connect-form"].addEventListener("submit", (ev) => {
      ev.preventDefault();
      runLiveLookup();
    });

    els["error-retry-btn"].addEventListener("click", () => {
      if (state.lastLiveSearch) {
        runLiveLookup();
      } else {
        renderAll();
      }
    });

    els["error-fallback-btn"].addEventListener("click", () => {
      state.mode = "sample";
      state.liveCategoryView = null;
      global.GENRANK_API.setSampleMode();
      renderAll();
    });

    els["category-switcher"].addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-cat-key]");
      if (!btn) return;
      const key = btn.getAttribute("data-cat-key");
      if (!key || !global.GENRANK_SAMPLE.CATEGORIES[key]) return;
      state.mode = "sample";
      state.liveCategoryView = null;
      global.GENRANK_API.setSampleMode();
      state.categoryKey = key;
      const nextCat = global.GENRANK_SAMPLE.CATEGORIES[key];
      state.selectedSlug = nextCat.brands[Math.min(2, nextCat.brands.length - 1)].slug;
      renderAll();
    });

    els["brand-select"].addEventListener("change", () => {
      state.selectedSlug = els["brand-select"].value;
      renderAll();
    });

    els["intent-select"].addEventListener("change", () => {
      state.intentFilter = els["intent-select"].value;
      renderAll();
    });

    els["question-search-input"].addEventListener("input", () => {
      state.searchQuery = els["question-search-input"].value;
      renderAll();
    });

    els["reset-filters-btn"].addEventListener("click", () => {
      state.intentFilter = "all";
      state.searchQuery = "";
      els["intent-select"].value = "all";
      els["question-search-input"].value = "";
      renderAll();
    });

    ["radar", "evidence", "copilot"].forEach((tab) => {
      els[`tab-btn-${tab}`].addEventListener("click", () => {
        state.activeTab = tab;
        renderAll();
      });
    });

    els["heatmap-tbody"].addEventListener("click", (ev) => {
      const target = ev.target.closest("[data-brand-slug]");
      if (!target) return;
      const slug = target.getAttribute("data-brand-slug");
      if (slug && slug !== state.selectedSlug) {
        state.selectedSlug = slug;
        renderAll();
      }
    });

    ["jsonld", "faq", "compare", "llms"].forEach((artKey) => {
      els[`art-tab-${artKey}`].addEventListener("click", () => {
        state.activeArtifact = artKey;
        const cat = getActiveCategory();
        const brand = getSelectedBrand(cat);
        if (brand) renderCopilotTab(brand, cat);
      });
    });

    els["copy-artifact-btn"].addEventListener("click", async () => {
      const text = els["artifact-code-output"].textContent || "";
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        els["copy-feedback-line"].textContent = "클립보드에 복사했습니다.";
      } catch (_e) {
        els["copy-feedback-line"].textContent = "자동 복사가 차단되었습니다. 코드 영역을 직접 선택해 복사해 주세요.";
      }
    });

    els["download-artifact-btn"].addEventListener("click", () => {
      const cat = getActiveCategory();
      const brand = getSelectedBrand(cat);
      if (!brand) return;
      const out = getArtifactOutput(brand, cat, state.activeArtifact);
      triggerDownload(out.filename, out.content, out.mime);
      els["copy-feedback-line"].textContent = `${out.filename} 파일을 저장했습니다.`;
    });

    els["export-json-btn"].addEventListener("click", () => {
      const cat = getActiveCategory();
      const brand = getSelectedBrand(cat);
      if (!brand) return;
      const report = global.GENRANK_COPILOT.buildJsonReport(brand, cat, state.mode);
      triggerDownload(`genrank-pulse-${brand.slug}-report.json`, JSON.stringify(report, null, 2), "application/json;charset=utf-8");
    });

    els["export-pdf-btn"].addEventListener("click", () => {
      global.print();
    });
  }

  function init() {
    cacheElements();
    restoreUrlState();
    bindEvents();
    renderAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
