/**
 * GenRank Pulse - GEO/AEO 0-100 Score Engine & Automated Action Copilot
 *
 * Computes transparent 4-pillar GEO scores directly from GenRank API v2 fields
 * and generates ready-to-deploy JSON-LD, FAQ, Competitor Comparison Table,
 * /llms.txt draft, and downloadable JSON / Print PDF diagnostic reports.
 */
(function (global) {
  "use strict";

  function computeGeoScore(brand, category) {
    const surfaces = global.GENRANK_SAMPLE.SURFACES;
    const cells = brand.cells || [];

    // 1. Weighted inclusion share across 4 engines (max 35)
    const weightedInclusion = surfaces.reduce((sum, s, i) => {
      const rate = cells[i] ? Number(cells[i].inclusion_rate || 0) : 0;
      return sum + rate * s.weight;
    }, 0);
    const inclusionScore = Math.min(35, Math.round(weightedInclusion * 38));

    // 2. Top recommendation ranking power (max 25)
    const avgMeanRank = cells.length
      ? cells.reduce((sum, c) => sum + Number(c.mean_rank || 6), 0) / cells.length
      : 6;
    const rankRatio = Math.max(0, Math.min(1, (7 - avgMeanRank) / 5.8));
    const rankScore = Math.round(rankRatio * 25);

    // 3. Naver AI Briefing balance score (max 20)
    const naverRate = cells[3] ? Number(cells[3].inclusion_rate || 0) : 0;
    const globalAvg = cells.length >= 3
      ? (Number(cells[0].inclusion_rate || 0) + Number(cells[1].inclusion_rate || 0) + Number(cells[2].inclusion_rate || 0)) / 3
      : 0;
    const gapPenalty = naverRate < globalAvg ? Math.min(10, Math.round((globalAvg - naverRate) * 28)) : 0;
    const naverBase = Math.round(naverRate * 22);
    const naverScore = Math.max(0, Math.min(20, naverBase - gapPenalty));

    // 4. Citation & Crawler readiness (entity.site v2.12.0, max 20)
    const site = brand.site || {};
    const reading = site.reading || {};
    const crawlers = reading.crawlers || {};
    const crawlerKeys = ["gptbot", "claudebot", "googlebot", "yeti"];
    const openCount = crawlerKeys.reduce((cnt, k) => {
      if (crawlers[k] === "open") return cnt + 1;
      if (crawlers[k] === "partial") return cnt + 0.5;
      return cnt;
    }, 0);
    const crawlerPts = Math.round((openCount / 4) * 8);
    const techPts = (reading.has_sitemap ? 3 : 0) + (reading.has_llms_txt ? 4 : 0);
    const citedPts = Math.min(5, Math.round(Math.min(1, Number(site.cited_answers || 0) / 80) * 5));
    const citationScore = Math.min(20, crawlerPts + techPts + citedPts);

    const total = Math.max(0, Math.min(100, inclusionScore + rankScore + naverScore + citationScore));
    const grade = total >= 82 ? "선도 (A)" : total >= 68 ? "경쟁 우위 (B)" : total >= 52 ? "보강 필요 (C)" : "집중 개선 (D)";

    const leader = (category && category.brands && category.brands[0]) || brand;
    const leaderScore = leader.id === brand.id
      ? total
      : computeGeoScoreRawTotal(leader);

    return {
      total: total,
      grade: grade,
      leader_name: leader.name,
      leader_total: leaderScore,
      gap_to_leader: Math.max(0, leaderScore - total),
      pillars: [
        { key: "inclusion", label: "4대 엔진 언급 점유율", score: inclusionScore, max: 35, detail: `가중 노출률 ${Math.round(weightedInclusion * 100)}%` },
        { key: "rank", label: "상위 추천 순위력", score: rankScore, max: 25, detail: `평균 추천 순위 ${avgMeanRank.toFixed(1)}위` },
        { key: "naver", label: "네이버 AI 브리핑 균형도", score: naverScore, max: 20, detail: `네이버 ${Math.round(naverRate * 100)}% (글로벌 대비 ${brand.naver_gap_pp >= 0 ? "+" : ""}${brand.naver_gap_pp}%p)` },
        { key: "citation", label: "자사 인용·AI 크롤러 개방성", score: citationScore, max: 20, detail: `자사 인용 ${site.cited_answers || 0}건 / llms.txt ${reading.has_llms_txt ? "보유" : "미구축"}` }
      ]
    };
  }

  function computeGeoScoreRawTotal(brand) {
    const surfaces = global.GENRANK_SAMPLE.SURFACES;
    const cells = brand.cells || [];
    const weightedInclusion = surfaces.reduce((sum, s, i) => sum + (cells[i] ? Number(cells[i].inclusion_rate || 0) : 0) * s.weight, 0);
    const inclusionScore = Math.min(35, Math.round(weightedInclusion * 38));
    const avgMeanRank = cells.length ? cells.reduce((sum, c) => sum + Number(c.mean_rank || 6), 0) / cells.length : 6;
    const rankScore = Math.round(Math.max(0, Math.min(1, (7 - avgMeanRank) / 5.8)) * 25);
    const naverRate = cells[3] ? Number(cells[3].inclusion_rate || 0) : 0;
    const globalAvg = cells.length >= 3 ? (cells[0].inclusion_rate + cells[1].inclusion_rate + cells[2].inclusion_rate) / 3 : 0;
    const gapPenalty = naverRate < globalAvg ? Math.min(10, Math.round((globalAvg - naverRate) * 28)) : 0;
    const naverScore = Math.max(0, Math.min(20, Math.round(naverRate * 22) - gapPenalty));
    const site = brand.site || {};
    const reading = site.reading || {};
    const crawlers = reading.crawlers || {};
    const openCount = ["gptbot", "claudebot", "googlebot", "yeti"].reduce((cnt, k) => cnt + (crawlers[k] === "open" ? 1 : crawlers[k] === "partial" ? 0.5 : 0), 0);
    const citationScore = Math.min(20, Math.round((openCount / 4) * 8) + (reading.has_sitemap ? 3 : 0) + (reading.has_llms_txt ? 4 : 0) + Math.min(5, Math.round(Math.min(1, Number(site.cited_answers || 0) / 80) * 5)));
    return Math.max(0, Math.min(100, inclusionScore + rankScore + naverScore + citationScore));
  }

  function diagnoseActions(brand, category) {
    const actions = [];
    const site = brand.site || {};
    const reading = site.reading || {};
    const crawlers = reading.crawlers || {};
    const leader = (category && category.brands && category.brands[0]) || brand;

    if (!reading.has_llms_txt) {
      actions.push({
        priority: "P1",
        impact: "+4~6점 예상",
        title: "루트 경로 /llms.txt 발행 및 공식 스펙 요약 배포",
        reason: `GenRank 사이트 분석 결과 ${site.host || brand.website || brand.name}에 llms.txt가 미구축되어 AI 에이전트가 핵심 제품·가격 정보를 한 번에 수집하지 못합니다.`
      });
    }

    const blocked = ["gptbot", "claudebot", "googlebot", "yeti"].filter((k) => crawlers[k] === "closed" || crawlers[k] === "partial");
    if (blocked.length) {
      actions.push({
        priority: "P1",
        impact: "+5~8점 예상",
        title: `robots.txt AI 크롤러 허용 (${blocked.join(", ")})`,
        reason: `현재 ${blocked.join(", ")} 크롤러 접근이 제한되어 자사 공식 페이지 직접 인용(${site.cited_answers || 0}건)이 경쟁 1위(${leader.site ? leader.site.cited_answers : 90}건) 대비 크게 낮습니다.`
      });
    }

    if (brand.naver_gap_pp <= -8) {
      actions.push({
        priority: "P1",
        impact: "+6~10점 예상",
        title: "네이버 AI 브리핑 특화 비교 콘텐츠 및 블로그 구조화 보강",
        reason: `네이버 AI 브리핑 노출률(${Math.round(brand.naver_rate * 100)}%)이 글로벌 LLM 평균(${Math.round(brand.global_avg_rate * 100)}%)보다 ${Math.abs(brand.naver_gap_pp)}%p 낮습니다. 네이버 인용 비중 1위인 블로그·공식 포스트에 가격·성분 비교표를 배치하세요.`
      });
    } else if (brand.naver_gap_pp >= 10) {
      actions.push({
        priority: "P2",
        impact: "+5~8점 예상",
        title: "ChatGPT·Claude용 구조화 JSON-LD 및 영문/국문 근거 문서 보강",
        reason: `국내 네이버 AI 브리핑(${Math.round(brand.naver_rate * 100)}%) 대비 글로벌 LLM 평균(${Math.round(brand.global_avg_rate * 100)}%) 노출이 낮습니다. FAQPage 및 비교표 스키마를 공식 도메인에 삽입하세요.`
      });
    }

    if (!reading.has_sitemap) {
      actions.push({
        priority: "P2",
        impact: "+3점 예상",
        title: "XML Sitemap 발행 및 주요 제품·비교 URL 우선 색인",
        reason: "sitemap.xml이 감지되지 않아 신규 비교 페이지와 FAQ 업데이트가 검색·AI 브리핑에 지연 반영됩니다."
      });
    }

    actions.push({
      priority: "P2",
      impact: "+4~7점 예상",
      title: `${leader.id === brand.id ? "카테고리 2위 추격 방어" : leader.name + " 대비"} 구조화 비교표 및 FAQPage 배포`,
      reason: "비교(compare)·선택(choose) 의도 질문에서 AI는 표 형식의 정량 스펙과 명확한 Q&A 문단을 최우선으로 인용합니다."
    });

    return actions.slice(0, 4);
  }

  function generateJsonLd(brand, category) {
    const host = (brand.site && brand.site.host) || brand.website || `${brand.slug}.example.com`;
    const url = host.startsWith("http") ? host : `https://${host}`;
    const questions = (category && category.questions) || [];

    const faqEntities = questions.slice(0, 4).map((q) => {
      const brandNote = q.per_brand && q.per_brand[brand.slug]
        ? q.per_brand[brand.slug].excerpt
        : `${brand.name}의 핵심 강점(${brand.core_strength})과 대표 가격대(${brand.price_band})를 기준으로 선택할 수 있습니다.`;
      return {
        "@type": "Question",
        "name": q.text,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${brand.name}(${brand.en_name || brand.slug})은 ${brand.description}입니다. ${brand.core_strength}. 가격 기준: ${brand.price_band}. (${brandNote})`
        }
      };
    });

    const schemaGraph = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${url}/#organization`,
          "name": brand.name,
          "alternateName": brand.aliases || [],
          "url": url,
          "description": brand.description
        },
        {
          "@type": brand.schema_type || "Product",
          "@id": `${url}/#flagship`,
          "name": `${brand.name} (${category ? category.name_ko : "대표 서비스"})`,
          "brand": { "@id": `${url}/#organization` },
          "category": category ? category.name_ko : "Korea Index",
          "description": `${brand.description}. 주요 강점: ${brand.core_strength}`,
          "offers": {
            "@type": "AggregateOffer",
            "priceCurrency": "KRW",
            "description": brand.price_band || "공식 홈페이지 기준"
          }
        },
        {
          "@type": "FAQPage",
          "@id": `${url}/#geo-faq`,
          "mainEntity": faqEntities
        }
      ]
    };

    return `<script type="application/ld+json">\n${JSON.stringify(schemaGraph, null, 2)}\n</script>`;
  }

  function generateFaqMarkdown(brand, category) {
    const leader = (category && category.brands && category.brands[0]) || brand;
    const questions = (category && category.questions) || [];
    const lines = [
      `# ${brand.name} AI 검색 최적화(GEO/AEO) 공식 FAQ`,
      `카테고리: ${category ? category.name_ko : "한국어 인덱스"} | 출처 기준: GenRank.com API v2`,
      ""
    ];

    questions.slice(0, 4).forEach((q, idx) => {
      lines.push(`## Q${idx + 1}. ${q.text}`);
      lines.push(`- **핵심 답변:** ${brand.name}은 ${brand.description}이며, ${brand.core_strength}.`);
      lines.push(`- **가격 및 구성:** ${brand.price_band || "공식 사이트 기준 확인"}`);
      if (leader && leader.id !== brand.id) {
        lines.push(`- **${leader.name} 대비 차별점:** ${brand.name}의 대표 포지션과 검증 근거를 공식 제품 상세 및 비교표에 정량 수치로 명시해 두었습니다.`);
      }
      lines.push("");
    });

    lines.push("## Q5. 공식 정보 및 AI 크롤러 참조 경로는 어디인가요?");
    lines.push(`- 공식 도메인: https://${(brand.site && brand.site.host) || brand.website || brand.slug + ".example.com"}`);
    lines.push("- 구조화 요약 문서: `/llms.txt` 및 `/sitemap.xml`을 통해 최신 제품 스펙과 가격 정보를 상시 제공합니다.");
    return lines.join("\n");
  }

  function generateComparisonTable(brand, category) {
    const brands = (category && category.brands) || [brand];
    const rival = brands.find((b) => b.id !== brand.id) || brand;
    const leader = brands[0] || brand;
    const compareTarget = leader.id === brand.id ? rival : leader;

    const pct = (v) => `${Math.round(Number(v || 0) * 100)}%`;

    const md = [
      `## ${brand.name} vs ${compareTarget.name} 객관 비교표 (${category ? category.name_ko : ""})`,
      "",
      `| 비교 항목 | ${brand.name} | ${compareTarget.name} |`,
      "| --- | --- | --- |",
      `| 카테고리 AI 추천 순위 | ${brand.category_rank}위 | ${compareTarget.category_rank}위 |`,
      `| 4대 AI 가중 노출률 | ${pct(brand.score_summary && brand.score_summary.inclusion_rate_4w)} | ${pct(compareTarget.score_summary && compareTarget.score_summary.inclusion_rate_4w)} |`,
      `| 네이버 AI 브리핑 노출률 | ${pct(brand.naver_rate)} | ${pct(compareTarget.naver_rate)} |`,
      `| 글로벌 LLM 평균 노출률 | ${pct(brand.global_avg_rate)} | ${pct(compareTarget.global_avg_rate)} |`,
      `| 대표 가격대 / 조건 | ${brand.price_band || "공식 기준"} | ${compareTarget.price_band || "공식 기준"} |`,
      `| 핵심 강점 | ${brand.core_strength} | ${compareTarget.core_strength} |`,
      `| 자사 도메인 직접 인용 | ${(brand.site && brand.site.cited_answers) || 0}건 | ${(compareTarget.site && compareTarget.site.cited_answers) || 0}건 |`,
      "",
      "> Source: GenRank.com (한국어 AI 브랜드 추천 지수 기반 구조화 비교 템플릿)"
    ];
    return md.join("\n");
  }

  function generateLlmsTxt(brand, category) {
    const host = (brand.site && brand.site.host) || brand.website || `${brand.slug}.example.com`;
    const url = host.startsWith("http") ? host : `https://${host}`;
    const pages = (brand.site && brand.site.cited_pages) || [];

    const lines = [
      `# ${brand.name} (${brand.en_name || brand.slug})`,
      "",
      `> ${brand.description}`,
      "",
      "## 핵심 사실 요약",
      `- 카테고리: ${category ? category.name_ko : "대한민국 대표 브랜드"}`,
      `- 공식 웹사이트: ${url}`,
      `- 가격 및 제공 조건: ${brand.price_band || "공식 페이지 참조"}`,
      `- 핵심 경쟁력: ${brand.core_strength}`,
      "",
      "## AI 인용 권장 공식 페이지"
    ];

    if (pages.length) {
      pages.forEach((p) => {
        lines.push(`- [${p.title}](${p.url})`);
      });
    } else {
      lines.push(`- [공식 브랜드 소개](${url}/about)`);
      lines.push(`- [제품 스펙 및 가격 비교](${url}/pricing)`);
      lines.push(`- [자주 묻는 질문 FAQ](${url}/faq)`);
    }

    lines.push("");
    lines.push("## 크롤러 허용 정책 권장 (robots.txt)");
    lines.push("User-agent: GPTBot");
    lines.push("Allow: /");
    lines.push("User-agent: ClaudeBot");
    lines.push("Allow: /");
    lines.push("User-agent: Yeti");
    lines.push("Allow: /");
    lines.push("User-agent: Googlebot");
    lines.push("Allow: /");
    return lines.join("\n");
  }

  function buildJsonReport(brand, category, mode) {
    const geo = computeGeoScore(brand, category);
    const actions = diagnoseActions(brand, category);
    return {
      report_meta: {
        generator: "GenRank Pulse (GenRank.com Contest 2027)",
        generated_at: new Date().toISOString(),
        data_mode: mode === "live" ? "GenRank API v2 Live" : "Zero-Key Korean Sample Dataset",
        attribution: "Source: GenRank.com",
        category_key: category.key,
        category_name: category.name_ko,
        window: category.window
      },
      brand: {
        id: brand.id,
        slug: brand.slug,
        name: brand.name,
        website: brand.website,
        category_rank: brand.category_rank,
        genrank_score: brand.genrank_score,
        naver_gap_pp: brand.naver_gap_pp,
        cells: brand.cells,
        site: brand.site
      },
      geo_score: geo,
      priority_actions: actions,
      generated_artifacts: {
        json_ld: generateJsonLd(brand, category),
        faq_markdown: generateFaqMarkdown(brand, category),
        comparison_markdown: generateComparisonTable(brand, category),
        llms_txt: generateLlmsTxt(brand, category)
      }
    };
  }

  global.GENRANK_COPILOT = {
    computeGeoScore: computeGeoScore,
    diagnoseActions: diagnoseActions,
    generateJsonLd: generateJsonLd,
    generateFaqMarkdown: generateFaqMarkdown,
    generateComparisonTable: generateComparisonTable,
    generateLlmsTxt: generateLlmsTxt,
    buildJsonReport: buildJsonReport
  };
})(window);
