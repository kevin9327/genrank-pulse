/**
 * GenRank Pulse - High-Fidelity Korean Market Sample Dataset
 * Structured 1:1 against GenRank.com API v2 (v2.13.1, methodology 7.1) schemas:
 *   - /models?language=ko
 *   - /runs?language=ko
 *   - /categories/{key}/matrix?language=ko
 *   - /categories/{key}/citations?language=ko
 *   - /entities/{id}/overview?language=ko (including entity.site v2.12.0)
 *
 * Clearly disclosed as Zero-Key Demo Dataset when operating without a live grk_ API key.
 */
(function (global) {
  "use strict";

  const SURFACES = [
    {
      model_id: "openai/gpt-5.6-search",
      short_name: "ChatGPT",
      name: "ChatGPT",
      provider: "OpenAI",
      role: "scored",
      weight: 0.28,
      web_search: true,
      collection: "api",
      region_focus: "global"
    },
    {
      model_id: "anthropic/claude-4.5-sonnet",
      short_name: "Claude",
      name: "Claude",
      provider: "Anthropic",
      role: "scored",
      weight: 0.20,
      web_search: true,
      collection: "api",
      region_focus: "global"
    },
    {
      model_id: "google/gemini-2.5-pro",
      short_name: "Gemini",
      name: "Gemini",
      provider: "Google",
      role: "scored",
      weight: 0.22,
      web_search: true,
      collection: "api",
      region_focus: "global"
    },
    {
      model_id: "naver/ai-briefing",
      short_name: "네이버 AI 브리핑",
      name: "네이버 AI 브리핑",
      provider: "Naver",
      role: "scored",
      weight: 0.30,
      web_search: true,
      collection: "serp",
      region_focus: "kr"
    }
  ];

  const WEEKS_8 = [
    { week_start: "2026-11-01", label: "11/01", methodology_version: "7.0" },
    { week_start: "2026-11-08", label: "11/08", methodology_version: "7.0" },
    { week_start: "2026-11-15", label: "11/15", methodology_version: "7.0" },
    { week_start: "2026-11-22", label: "11/22", methodology_version: "7.0" },
    { week_start: "2026-11-29", label: "11/29", methodology_version: "7.0" },
    { week_start: "2026-12-06", label: "12/06", methodology_version: "7.0" },
    { week_start: "2026-12-13", label: "12/13", methodology_version: "7.1" },
    { week_start: "2026-12-20", label: "12/20", methodology_version: "7.1" }
  ];

  const SOURCE_TYPE_LABELS = {
    portal: "포털 / 블로그",
    shopping: "쇼핑 / 마켓",
    community: "커뮤니티 / 카페",
    media: "언론 / 매거진",
    reference: "백과 / 리뷰DB",
    directory: "디렉토리 / 스토어",
    social: "소셜 / 영상",
    public: "공공 / 기관",
    other: "브랜드 공식 / 기타"
  };

  const LATEST_RUN = {
    id: "run-2026-12-20-ko-national",
    week_start: "2026-12-20",
    scope: "national",
    language: "ko",
    status: "completed",
    methodology_version: "7.1",
    questions_total: 4280,
    questions_completed: 4280,
    completed_at: "2026-12-21T03:18:00+09:00"
  };

  function buildBrand(cfg) {
    const trialsPerEngine = 80;
    const cells = SURFACES.map((s, idx) => {
      const rate = cfg.rates[idx];
      const mentions = Math.round(trialsPerEngine * rate);
      return {
        model_id: s.model_id,
        trials: trialsPerEngine,
        mentions: mentions,
        inclusion_rate: Number((mentions / trialsPerEngine).toFixed(3)),
        rank: cfg.ranks[idx],
        mean_rank: cfg.meanRanks[idx],
        cited: Math.round(mentions * cfg.ownCiteRatio[idx])
      };
    });
    const totalTrials = cells.reduce((a, c) => a + c.trials, 0);
    const totalMentions = cells.reduce((a, c) => a + c.mentions, 0);
    const weightedInclusion = SURFACES.reduce((acc, s, idx) => acc + cells[idx].inclusion_rate * s.weight, 0);
    const globalAvgRate = (cells[0].inclusion_rate + cells[1].inclusion_rate + cells[2].inclusion_rate) / 3;
    const naverRate = cells[3].inclusion_rate;
    const naverGapPp = Math.round((naverRate - globalAvgRate) * 100);

    return {
      id: cfg.id,
      slug: cfg.slug,
      name: cfg.name,
      en_name: cfg.en_name,
      aliases: cfg.aliases,
      website: cfg.website,
      description: cfg.description,
      schema_type: cfg.schema_type,
      category_rank: cfg.category_rank,
      previous_rank: cfg.previous_rank,
      genrank_score: cfg.genrank_score,
      price_band: cfg.price_band,
      core_strength: cfg.core_strength,
      weakness_note: cfg.weakness_note,
      score_summary: {
        inclusion_rate_4w: Number(weightedInclusion.toFixed(3)),
        trials_4w: totalTrials,
        mentions_4w: totalMentions,
        questions: cfg.questionsCount
      },
      naver_gap_pp: naverGapPp,
      global_avg_rate: Number(globalAvgRate.toFixed(3)),
      naver_rate: Number(naverRate.toFixed(3)),
      cells: cells,
      trend_ranks: cfg.trendRanks,
      trend_scores: cfg.trendScores,
      site: cfg.site,
      co_mentions: cfg.co_mentions
    };
  }

  const CATEGORIES = {
    "beauty-skincare-export": {
      key: "beauty-skincare-export",
      name_ko: "K-뷰티 수출 스킨케어",
      name_en: "K-Beauty Export Skincare",
      name_ja: "K-ビューティー輸出スキンケア",
      level: 2,
      geo_mode: "country",
      questions_count: 142,
      brands_ranked: 86,
      window: { from_week: "2026-11-29", to_week: "2026-12-20", weeks: 4 },
      source_types: [
        { type: "portal", share: 0.31, naver_share: 0.56, global_share: 0.21 },
        { type: "shopping", share: 0.24, naver_share: 0.22, global_share: 0.25 },
        { type: "reference", share: 0.16, naver_share: 0.08, global_share: 0.19 },
        { type: "community", share: 0.13, naver_share: 0.09, global_share: 0.15 },
        { type: "media", share: 0.09, naver_share: 0.03, global_share: 0.12 },
        { type: "other", share: 0.07, naver_share: 0.02, global_share: 0.08 }
      ],
      brands: [
        buildBrand({
          id: "ent-kbeauty-boj",
          slug: "beauty-of-joseon",
          name: "조선미녀",
          en_name: "Beauty of Joseon",
          aliases: ["Beauty of Joseon", "BOJ", "맑은쌀선크림"],
          website: "beautyofjoseon.com",
          description: "한방 원료와 쌀 추출물 기반의 글로벌 수출 선도 K-뷰티 스킨케어 브랜드",
          schema_type: "Product",
          category_rank: 1,
          previous_rank: 1,
          genrank_score: 842.6,
          price_band: "18,000원 ~ 24,000원",
          core_strength: "미국 아마존 선크림 1위 레퍼런스 및 전 성분 비교 데이터 다수 인용",
          weakness_note: "국내 네이버 스마트스토어 후기 비중이 올리브영 대비 상대적으로 낮음",
          questionsCount: 118,
          rates: [0.85, 0.80, 0.825, 0.725],
          ranks: [1, 1, 1, 2],
          meanRanks: [1.4, 1.6, 1.5, 2.2],
          ownCiteRatio: [0.44, 0.48, 0.42, 0.24],
          trendRanks: [2, 2, 1, 1, 1, 1, 1, 1],
          trendScores: [768, 785, 801, 812, 824, 830, 839, 842.6],
          site: {
            host: "beautyofjoseon.com",
            cited_answers: 96,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: true,
              crawlers: { gptbot: "open", claudebot: "open", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 1480, graph_rank: 38210 },
            cited_pages: [
              { url: "https://beautyofjoseon.com/products/relief-sun-rice-probiotics", title: "맑은 쌀 선크림 SPF50+ 전성분 및 임상 시험 요약", responses: 38 }
            ]
          },
          co_mentions: ["아누아", "코스알엑스", "토리든", "라운드랩"]
        }),
        buildBrand({
          id: "ent-kbeauty-anua",
          slug: "anua",
          name: "아누아",
          en_name: "Anua",
          aliases: ["Anua", "어성초77토너", "더파운더즈"],
          website: "anua.kr",
          description: "어성초 77 진정 토너로 국내외 민감성 스킨케어 시장을 선도하는 K-뷰티 브랜드",
          schema_type: "Product",
          category_rank: 2,
          previous_rank: 3,
          genrank_score: 764.2,
          price_band: "19,000원 ~ 28,000원",
          core_strength: "어성초 진정 토너 네이버 블로그·화해 성분 리뷰 인용 최상위",
          weakness_note: "Claude·Gemini 영문/국문 비교 질문에서 임상 수치 구조화 문서 부족",
          questionsCount: 109,
          rates: [0.75, 0.65, 0.70, 0.8125],
          ranks: [2, 3, 2, 1],
          meanRanks: [2.1, 2.9, 2.4, 1.5],
          ownCiteRatio: [0.28, 0.25, 0.30, 0.34],
          trendRanks: [4, 4, 3, 3, 3, 2, 2, 2],
          trendScores: [672, 688, 704, 718, 731, 745, 756, 764.2],
          site: {
            host: "anua.kr",
            cited_answers: 64,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "partial", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 940, graph_rank: 61400 },
            cited_pages: [
              { url: "https://anua.kr/product/heartleaf-77-soothing-toner", title: "어성초 77 수딩 토너 피부 저자극 테스트 상세", responses: 24 }
            ]
          },
          co_mentions: ["조선미녀", "라운드랩", "토리든", "코스알엑스"]
        }),
        buildBrand({
          id: "ent-kbeauty-cosrx",
          slug: "cosrx",
          name: "코스알엑스",
          en_name: "COSRX",
          aliases: ["COSRX", "스네일뮤신", "달팽이에센스"],
          website: "cosrx.com",
          description: "스네일 뮤신 에센스 등 기능성 고함량 라인으로 글로벌 인지도를 구축한 스킨케어 브랜드",
          schema_type: "Product",
          category_rank: 3,
          previous_rank: 2,
          genrank_score: 718.5,
          price_band: "16,000원 ~ 26,000원",
          core_strength: "ChatGPT·Claude 글로벌 스킨케어 레퍼런스 및 레딧 커뮤니티 언급 강세",
          weakness_note: "네이버 AI 브리핑 언급률이 글로벌 LLM 평균 대비 -29%p 하락 (국내 블로그·스마트스토어 최신화 공백)",
          questionsCount: 102,
          rates: [0.80, 0.775, 0.7375, 0.475],
          ranks: [2, 2, 3, 5],
          meanRanks: [1.9, 2.2, 2.6, 4.6],
          ownCiteRatio: [0.36, 0.34, 0.31, 0.12],
          trendRanks: [1, 1, 2, 2, 2, 3, 3, 3],
          trendScores: [780, 772, 760, 752, 744, 735, 725, 718.5],
          site: {
            host: "cosrx.com",
            cited_answers: 52,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "open", googlebot: "open", yeti: "partial" }
            },
            links: { linking_domains: 1820, graph_rank: 29450 },
            cited_pages: [
              { url: "https://www.cosrx.com/products/advanced-snail-96-mucin-power-essence", title: "어드밴스드 스네일 96 뮤신 파워 에센스 공식 안내", responses: 21 }
            ]
          },
          co_mentions: ["조선미녀", "아누아", "토리든", "라운드랩"]
        }),
        buildBrand({
          id: "ent-kbeauty-torriden",
          slug: "torriden",
          name: "토리든",
          en_name: "Torriden",
          aliases: ["Torriden", "다이브인세럼", "저분자히알루론산"],
          website: "torriden.com",
          description: "5D 복합 저분자 히알루론산 다이브인 라인 중심의 수분 특화 클린뷰티 브랜드",
          schema_type: "Product",
          category_rank: 4,
          previous_rank: 5,
          genrank_score: 648.9,
          price_band: "17,000원 ~ 25,000원",
          core_strength: "네이버 AI 브리핑 수분세럼·올리브영 어워즈 질문에서 상위 3위 안정권",
          weakness_note: "ChatGPT·Claude 영문 성분·효능 구조화 페이지 및 FAQPage 마크업 미비",
          questionsCount: 94,
          rates: [0.5875, 0.50, 0.625, 0.7375],
          ranks: [4, 5, 4, 2],
          meanRanks: [3.8, 4.4, 3.5, 2.3],
          ownCiteRatio: [0.19, 0.16, 0.22, 0.29],
          trendRanks: [5, 5, 5, 4, 5, 4, 4, 4],
          trendScores: [590, 602, 610, 621, 618, 632, 641, 648.9],
          site: {
            host: "torriden.com",
            cited_answers: 37,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "closed", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 520, graph_rank: 108400 },
            cited_pages: [
              { url: "https://torriden.com/product/dive-in-serum", title: "다이브인 저분자 히알루론산 세럼 제품 정보", responses: 14 }
            ]
          },
          co_mentions: ["라운드랩", "아누아", "조선미녀", "코스알엑스"]
        }),
        buildBrand({
          id: "ent-kbeauty-roundlab",
          slug: "round-lab",
          name: "라운드랩",
          en_name: "Round Lab",
          aliases: ["Round Lab", "1025독도토너", "자작나무수분선크림"],
          website: "roundlab.co.kr",
          description: "울릉도 해양심층수 독도 토너와 자작나무 선크림으로 대표되는 저자극 스킨케어 브랜드",
          schema_type: "Product",
          category_rank: 5,
          previous_rank: 4,
          genrank_score: 612.4,
          price_band: "15,000원 ~ 25,000원",
          core_strength: "국내 네이버 쇼핑·화해 어워즈 토너/선크림 인용 밀도 우수",
          weakness_note: "글로벌 AI 엔진(Claude·ChatGPT)에서 자사 공식몰 직접 인용률 15% 미만",
          questionsCount: 88,
          rates: [0.55, 0.4625, 0.5625, 0.70],
          ranks: [5, 6, 5, 3],
          meanRanks: [4.2, 4.9, 4.1, 2.7],
          ownCiteRatio: [0.14, 0.11, 0.18, 0.25],
          trendRanks: [3, 3, 4, 4, 4, 5, 5, 5],
          trendScores: [648, 642, 636, 631, 625, 620, 616, 612.4],
          site: {
            host: "roundlab.co.kr",
            cited_answers: 29,
            reading: {
              robots_found: true,
              has_sitemap: false,
              has_llms_txt: false,
              crawlers: { gptbot: "partial", claudebot: "closed", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 480, graph_rank: 124900 },
            cited_pages: [
              { url: "https://roundlab.co.kr/product/dokdo-toner", title: "1025 독도 토너 공식 제품 스펙", responses: 11 }
            ]
          },
          co_mentions: ["토리든", "아누아", "조선미녀", "코스알엑스"]
        })
      ],
      citations: [
        {
          domain: "blog.naver.com",
          type: "portal",
          responses: 148,
          questions: 64,
          models: 4,
          by_model: [24, 14, 28, 82],
          top_urls: [
            {
              url: "https://blog.naver.com/kbeauty_lab/2238124901",
              title: "2026 올리브영 민감성 진정 토너 5종 성분표·pH 실측 비교",
              responses: 34,
              cited_brands: ["조선미녀", "아누아", "라운드랩"]
            },
            {
              url: "https://blog.naver.com/derma_note/2238198442",
              title: "수분 세럼 4종 보습력·끈적임 테스트 및 피부타입별 추천",
              responses: 26,
              cited_brands: ["아누아", "토리든", "조선미녀"]
            }
          ]
        },
        {
          domain: "oliveyoung.co.kr",
          type: "shopping",
          responses: 119,
          questions: 58,
          models: 4,
          by_model: [31, 21, 33, 34],
          top_urls: [
            {
              url: "https://www.oliveyoung.co.kr/store/main/getBestList.do?dispCatNo=10000010001",
              title: "올리브영 스킨케어 부문 실시간 랭킹 및 실구매 리뷰 요약",
              responses: 41,
              cited_brands: ["아누아", "토리든", "라운드랩", "조선미녀"]
            }
          ]
        },
        {
          domain: "hwahae.co.kr",
          type: "reference",
          responses: 94,
          questions: 51,
          models: 4,
          by_model: [29, 25, 24, 16],
          top_urls: [
            {
              url: "https://www.hwahae.co.kr/rankings/skincare/toner",
              title: "화해 어워즈 스킨·토너 주의성분 0개 베스트 순위",
              responses: 37,
              cited_brands: ["조선미녀", "아누아", "토리든", "라운드랩"]
            }
          ]
        },
        {
          domain: "amazon.com",
          type: "shopping",
          responses: 86,
          questions: 39,
          models: 3,
          by_model: [38, 26, 20, 2],
          top_urls: [
            {
              url: "https://www.amazon.com/Best-Sellers-Beauty-Korean-Skincare/zgbs/beauty",
              title: "Amazon Best Sellers: Korean Facial Skin Care & Sunscreen",
              responses: 32,
              cited_brands: ["조선미녀", "코스알엑스", "아누아"]
            }
          ]
        },
        {
          domain: "reddit.com",
          type: "community",
          responses: 72,
          questions: 36,
          models: 3,
          by_model: [31, 24, 15, 2],
          top_urls: [
            {
              url: "https://www.reddit.com/r/AsianBeauty/comments/kbeauty_2026_sunscreen_guide",
              title: "r/AsianBeauty 2026 Korean Sunscreen & Essence Comparison Megathread",
              responses: 28,
              cited_brands: ["조선미녀", "코스알엑스", "라운드랩"]
            }
          ]
        },
        {
          domain: "allurekorea.com",
          type: "media",
          responses: 51,
          questions: 29,
          models: 4,
          by_model: [18, 14, 13, 6],
          top_urls: [
            {
              url: "https://www.allurekorea.com/2026/11/best-of-beauty-kskincare",
              title: "얼루어 베스트 오브 뷰티 2026: 글로벌 수출 K-스킨케어 어워드",
              responses: 22,
              cited_brands: ["조선미녀", "코스알엑스", "토리든"]
            }
          ]
        }
      ],
      questions: [
        {
          slug: "kbeauty-sensitive-soothing-toner-best",
          text: "민감성 피부 진정 토너 추천 브랜드",
          intent: "best",
          signals: { naver_pc: 6400, naver_mobile: 28900, google: 14200 },
          leader_name: "아누아",
          why_leader_wins: "네이버 블로그 실측 pH 비교표와 화해 주의성분 0개 인증 수치가 본문에 구조화되어 네이버 AI 브리핑과 ChatGPT 모두 1순위로 인용합니다.",
          per_brand: {
            "beauty-of-joseon": { ranks: [2, 2, 2, 3], excerpt: "쌀 추출물 저자극 토너로 언급되나, 진정 특화 성분(어성초·시카) 비교 근거가 부족해 2~3위에 머무릅니다." },
            "anua": { ranks: [1, 1, 1, 1], excerpt: "어성초 추출물 77% 함량과 화해 어워즈 수상 이력이 4대 엔진 모두에서 최우선 추천 근거로 인용됩니다." },
            "cosrx": { ranks: [3, 3, 4, 6], excerpt: "프로폴리스·시카 토너가 글로벌 엔진에서는 상위권이나 국내 네이버 AI 브리핑 최신 블로그 인용이 12%에 그칩니다." },
            "torriden": { ranks: [4, 5, 3, 2], excerpt: "수분 진정 대안으로 네이버 AI 브리핑에서는 2위이나 Claude 비교 답변에서는 근거 URL 부재로 5위입니다." },
            "round-lab": { ranks: [3, 4, 3, 2], excerpt: "1025 독도 토너가 국내 포털에서는 강세이나 글로벌 LLM용 공식 영문·국문 FAQ 구조화 데이터가 누락되었습니다." }
          }
        },
        {
          slug: "kbeauty-amazon-sunscreen-compare",
          text: "미국 아마존 인기 K-뷰티 선크림 비교",
          intent: "compare",
          signals: { naver_pc: 4100, naver_mobile: 18400, google: 21500 },
          leader_name: "조선미녀",
          why_leader_wins: "공식 제품 페이지에 SPF50+ PA++++ 임상 시험 기관·백탁 여부·가격 비교표와 JSON-LD Product 스키마가 완비되어 있습니다.",
          per_brand: {
            "beauty-of-joseon": { ranks: [1, 1, 1, 1], excerpt: "아마존 베스트셀러 1위 레퍼런스와 공식 임상 수치가 모든 AI 엔진의 비교표 첫 행에 고정됩니다." },
            "anua": { ranks: [4, 5, 4, 3], excerpt: "토너 인지도는 높으나 선크림 카테고리 전용 비교표 및 성분 요약 페이지가 부족합니다." },
            "cosrx": { ranks: [2, 2, 2, 5], excerpt: "알로에 수딩 선크림이 글로벌 LLM 2위이나 네이버 AI 브리핑에서는 국내 경쟁 제품 대비 인용량이 절반 이하입니다." },
            "torriden": { ranks: [5, 6, 4, 4], excerpt: "수분 선크림 라인의 해외 리뷰·수출 성과 요약 데이터가 검색되지 않아 비교 후보에서 밀립니다." },
            "round-lab": { ranks: [2, 3, 2, 2], excerpt: "자작나무 선크림이 조선미녀의 핵심 대안으로 동시 언급되나 공식 사이트 직접 인용 비중이 낮습니다." }
          }
        },
        {
          slug: "kbeauty-hydrating-serum-value",
          text: "수분 세럼 가성비 브랜드 추천",
          intent: "choose",
          signals: { naver_pc: 5200, naver_mobile: 24300, google: 11800 },
          leader_name: "토리든",
          why_leader_wins: "ml당 단가와 5D 저분자 히알루론산 스펙이 올리브영 리뷰·네이버 블로그에 반복 인용되어 가성비 질문 1위를 차지합니다.",
          per_brand: {
            "beauty-of-joseon": { ranks: [2, 1, 2, 3], excerpt: "글로우 세럼이 글로벌 가성비 1~2위로 추천되나 국내 용량 대비 단가 비교 언급이 적습니다." },
            "anua": { ranks: [3, 4, 3, 2], excerpt: "PDRN·어성초 세럼이 최근 상승 중이나 가성비 기준 가격 비교 데이터가 부족합니다." },
            "cosrx": { ranks: [1, 2, 2, 4], excerpt: "스네일 96 에센스가 100ml 대용량 가성비로 글로벌 1위이나 네이버 AI 브리핑에서는 4위입니다." },
            "torriden": { ranks: [2, 3, 1, 1], excerpt: "다이브인 세럼이 네이버 AI 브리핑과 Gemini에서 1순위로 추천됩니다." },
            "round-lab": { ranks: [5, 5, 4, 3], excerpt: "자작나무 수분 세럼이 3~5위권에 머무르며 대표 제품 포지셔닝이 분산되어 있습니다." }
          }
        },
        {
          slug: "kbeauty-acne-gentle-cleanser",
          text: "여드름성 피부 저자극 클렌징 폼 추천",
          intent: "transactional",
          signals: { naver_pc: 4800, naver_mobile: 22100, google: 12900 },
          leader_name: "코스알엑스",
          why_leader_wins: "약산성 굿모닝 젤 클렌저의 pH 5.0~6.0 수치와 논코메도제닉 임상 정보가 커뮤니티와 공식몰에 일관되게 기재되어 있습니다.",
          per_brand: {
            "beauty-of-joseon": { ranks: [2, 2, 2, 3], excerpt: "그린 플럼 클렌저가 저자극 대안으로 안정적으로 2~3위에 노출됩니다." },
            "anua": { ranks: [2, 3, 2, 1], excerpt: "어성초 포어 딥 클렌징 폼이 네이버 AI 브리핑에서 1위를 기록합니다." },
            "cosrx": { ranks: [1, 1, 1, 4], excerpt: "글로벌 3대 LLM에서 모두 1위이나 네이버 AI 브리핑에서는 4위로 큰 격차가 발생합니다." },
            "torriden": { ranks: [4, 5, 4, 3], excerpt: "다이브인 클렌징 폼의 여드름성 피부 적합 임상 Q&A가 부족합니다." },
            "round-lab": { ranks: [3, 4, 3, 2], excerpt: "독도 클렌저가 국내 포털 2위이나 Claude에서는 4위로 하락합니다." }
          }
        }
      ]
    },

    "software-b2b-saas": {
      key: "software-b2b-saas",
      name_ko: "B2B SaaS 협업·CRM",
      name_en: "B2B SaaS Collaboration & CRM",
      name_ja: "B2B SaaS コラボレーション・CRM",
      level: 2,
      geo_mode: "country",
      questions_count: 116,
      brands_ranked: 64,
      window: { from_week: "2026-11-29", to_week: "2026-12-20", weeks: 4 },
      source_types: [
        { type: "media", share: 0.27, naver_share: 0.24, global_share: 0.29 },
        { type: "portal", share: 0.25, naver_share: 0.51, global_share: 0.14 },
        { type: "other", share: 0.21, naver_share: 0.11, global_share: 0.26 },
        { type: "community", share: 0.13, naver_share: 0.08, global_share: 0.15 },
        { type: "reference", share: 0.09, naver_share: 0.04, global_share: 0.11 },
        { type: "directory", share: 0.05, naver_share: 0.02, global_share: 0.05 }
      ],
      brands: [
        buildBrand({
          id: "ent-saas-channel",
          slug: "channel-talk",
          name: "채널톡",
          en_name: "Channel Talk",
          aliases: ["Channel Talk", "채널코퍼레이션", "ALF"],
          website: "channel.io",
          description: "AI 에이전트 ALF와 CRM 마케팅·팀 메신저를 통합 제공하는 올인원 비즈니스 메신저",
          schema_type: "SoftwareApplication",
          category_rank: 1,
          previous_rank: 1,
          genrank_score: 816.4,
          price_band: "월 36,000원 ~ (사용량 기반)",
          core_strength: "공식 문서·요금 비교표·카페24/아임웹 연동 가이드가 4대 AI 엔진 모두에서 직접 인용",
          weakness_note: "엔터프라이즈 보안 인증(ISO27001/SOC2) 영문 요약 대비 국문 FAQ 노출 보강 여지",
          questionsCount: 98,
          rates: [0.825, 0.7875, 0.80, 0.85],
          ranks: [1, 1, 1, 1],
          meanRanks: [1.5, 1.7, 1.6, 1.3],
          ownCiteRatio: [0.54, 0.51, 0.49, 0.41],
          trendRanks: [1, 1, 1, 1, 1, 1, 1, 1],
          trendScores: [774, 782, 790, 796, 801, 808, 812, 816.4],
          site: {
            host: "channel.io",
            cited_answers: 112,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: true,
              crawlers: { gptbot: "open", claudebot: "open", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 2340, graph_rank: 21800 },
            cited_pages: [
              { url: "https://channel.io/ko/pricing", title: "채널톡 요금제 및 ALF AI 상담 기능 비교표", responses: 42 }
            ]
          },
          co_mentions: ["플렉스", "노션", "잔디", "리멤버"]
        }),
        buildBrand({
          id: "ent-saas-notion",
          slug: "notion",
          name: "노션",
          en_name: "Notion",
          aliases: ["Notion", "노션AI", "노션 워크스페이스"],
          website: "notion.so",
          description: "문서·위키·프로젝트 관리를 통합하는 글로벌 올인원 협업 워크스페이스",
          schema_type: "SoftwareApplication",
          category_rank: 2,
          previous_rank: 2,
          genrank_score: 758.1,
          price_band: "무료 ~ 인당 월 $10",
          core_strength: "ChatGPT·Claude·Gemini 협업툴 추천 1~2위 독점, 글로벌 템플릿 생태계 인용 압도적",
          weakness_note: "네이버 AI 브리핑 한국 중소기업 전자결재·근태 연계 질문에서 국산 SaaS에 밀려 -24%p 갭 발생",
          questionsCount: 91,
          rates: [0.85, 0.8375, 0.8125, 0.5875],
          ranks: [1, 1, 2, 3],
          meanRanks: [1.6, 1.5, 1.9, 3.3],
          ownCiteRatio: [0.46, 0.49, 0.43, 0.16],
          trendRanks: [2, 2, 2, 2, 2, 2, 2, 2],
          trendScores: [740, 744, 749, 751, 753, 755, 757, 758.1],
          site: {
            host: "notion.so",
            cited_answers: 88,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: true,
              crawlers: { gptbot: "open", claudebot: "open", googlebot: "open", yeti: "partial" }
            },
            links: { linking_domains: 19400, graph_rank: 2840 },
            cited_pages: [
              { url: "https://www.notion.so/ko/pricing", title: "Notion 요금제 비교: 무료, 플러스, 비즈니스, 엔터프라이즈", responses: 33 }
            ]
          },
          co_mentions: ["채널톡", "잔디", "플렉스", "리멤버"]
        }),
        buildBrand({
          id: "ent-saas-flex",
          slug: "flex-team",
          name: "플렉스",
          en_name: "flex",
          aliases: ["flex", "플렉스팀", "HR SaaS"],
          website: "flex.team",
          description: "근태관리·급여정산·전자계약·성과평가를 통합한 국내 대표 올인원 HR 플랫폼",
          schema_type: "SoftwareApplication",
          category_rank: 3,
          previous_rank: 4,
          genrank_score: 694.8,
          price_band: "인당 월 6,000원 ~ (모듈별)",
          core_strength: "네이버 AI 브리핑 HR·근태·급여 정산 질문 1위, 공식 HR 블로그 아티클 인용 강세",
          weakness_note: "Claude·ChatGPT에서 경쟁사 대비 상세 요금·도입 규모별 비교표 구조화 부족",
          questionsCount: 84,
          rates: [0.65, 0.575, 0.675, 0.80],
          ranks: [3, 4, 3, 1],
          meanRanks: [2.8, 3.6, 2.7, 1.6],
          ownCiteRatio: [0.34, 0.29, 0.36, 0.45],
          trendRanks: [4, 4, 4, 3, 3, 3, 3, 3],
          trendScores: [628, 639, 651, 662, 671, 680, 689, 694.8],
          site: {
            host: "flex.team",
            cited_answers: 61,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "partial", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 810, graph_rank: 74200 },
            cited_pages: [
              { url: "https://flex.team/blog/attendance-hr-saas-guide", title: "중소기업 근태관리·급여정산 HR SaaS 도입 체크리스트", responses: 27 }
            ]
          },
          co_mentions: ["채널톡", "잔디", "노션", "리멤버"]
        }),
        buildBrand({
          id: "ent-saas-jandi",
          slug: "jandi",
          name: "잔디",
          en_name: "JANDI",
          aliases: ["JANDI", "토스랩", "업무용 메신저"],
          website: "jandi.com",
          description: "조직도 기반 업무용 메신저와 드라이브·화상회의를 제공하는 국산 협업툴",
          schema_type: "SoftwareApplication",
          category_rank: 4,
          previous_rank: 3,
          genrank_score: 638.5,
          price_band: "인당 월 5,000원 ~ 9,000원",
          core_strength: "슬랙 대안 한국어 협업툴·조직도 지원 질문에서 안정적인 2~3위",
          weakness_note: "AI 요약·자동화 신기능 문서가 LLM 학습/검색 인용 소스에 미반영, llms.txt 미구축",
          questionsCount: 79,
          rates: [0.60, 0.525, 0.5875, 0.6875],
          ranks: [4, 4, 4, 2],
          meanRanks: [3.4, 3.9, 3.5, 2.5],
          ownCiteRatio: [0.22, 0.19, 0.25, 0.31],
          trendRanks: [3, 3, 3, 4, 4, 4, 4, 4],
          trendScores: [660, 656, 651, 648, 645, 643, 640, 638.5],
          site: {
            host: "jandi.com",
            cited_answers: 34,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "closed", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 690, graph_rank: 86500 },
            cited_pages: [
              { url: "https://www.jandi.com/landing/kr/pricing", title: "잔디 요금제 및 슬랙 기능 비교 안내", responses: 16 }
            ]
          },
          co_mentions: ["노션", "채널톡", "플렉스", "리멤버"]
        }),
        buildBrand({
          id: "ent-saas-remember",
          slug: "remember-app",
          name: "리멤버",
          en_name: "Remember",
          aliases: ["Remember", "리멤버앤컴퍼니", "명함관리"],
          website: "rememberapp.co.kr",
          description: "명함 관리 기반 B2B 네트워크·채용·세일즈 리드 솔루션을 운영하는 비즈니스 플랫폼",
          schema_type: "SoftwareApplication",
          category_rank: 5,
          previous_rank: 5,
          genrank_score: 582.0,
          price_band: "B2B 리드·채용 별도 견적",
          core_strength: "국내 명함관리 및 경력직 인재 검색·B2B 타겟 마케팅 질문에서 독보적 인용",
          weakness_note: "일반 B2B SaaS·CRM 통합 비교 질문에서 카테고리 확장 포지셔닝이 약하고 사이트 크롤러 일부 차단",
          questionsCount: 68,
          rates: [0.4875, 0.425, 0.5125, 0.65],
          ranks: [5, 6, 5, 3],
          meanRanks: [4.3, 4.8, 4.1, 2.9],
          ownCiteRatio: [0.16, 0.14, 0.19, 0.24],
          trendRanks: [5, 5, 5, 5, 5, 5, 5, 5],
          trendScores: [548, 554, 560, 566, 570, 574, 579, 582.0],
          site: {
            host: "rememberapp.co.kr",
            cited_answers: 25,
            reading: {
              robots_found: true,
              has_sitemap: false,
              has_llms_txt: false,
              crawlers: { gptbot: "closed", claudebot: "closed", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 610, graph_rank: 95200 },
            cited_pages: [
              { url: "https://business.rememberapp.co.kr", title: "리멤버 비즈니스 B2B 리드 및 채용 솔루션", responses: 12 }
            ]
          },
          co_mentions: ["플렉스", "채널톡", "노션", "잔디"]
        })
      ],
      citations: [
        {
          domain: "yozm.wishket.com",
          type: "media",
          responses: 124,
          questions: 54,
          models: 4,
          by_model: [36, 29, 32, 27],
          top_urls: [
            {
              url: "https://yozm.wishket.com/magazine/detail/b2b-saas-crm-2026",
              title: "스타트업 실무자가 비교한 국내 B2B SaaS 협업·CRM 툴 7종",
              responses: 39,
              cited_brands: ["채널톡", "노션", "플렉스", "잔디"]
            }
          ]
        },
        {
          domain: "blog.naver.com",
          type: "portal",
          responses: 112,
          questions: 48,
          models: 4,
          by_model: [16, 11, 19, 66],
          top_urls: [
            {
              url: "https://blog.naver.com/hr_ops_kr/2238051120",
              title: "50인 미만 중소기업 근태관리·급여 SaaS 플렉스 vs 시프티 실사용 비교",
              responses: 31,
              cited_brands: ["플렉스", "잔디", "채널톡"]
            }
          ]
        },
        {
          domain: "channel.io",
          type: "other",
          responses: 96,
          questions: 41,
          models: 4,
          by_model: [28, 23, 25, 20],
          top_urls: [
            {
              url: "https://channel.io/ko/blog/crm-chatbot-comparison",
              title: "자사몰 AI 챗봇 CRM 도입 가이드 및 ROI 사례 비교",
              responses: 34,
              cited_brands: ["채널톡", "노션"]
            }
          ]
        },
        {
          domain: "disquiet.io",
          type: "community",
          responses: 68,
          questions: 34,
          models: 4,
          by_model: [24, 19, 17, 8],
          top_urls: [
            {
              url: "https://disquiet.io/@saas_maker/makerlog/kr-b2b-saas-stack-2026",
              title: "2026 한국 스타트업 필수 SaaS 스택 정리 (CRM, HR, 문서)",
              responses: 24,
              cited_brands: ["채널톡", "플렉스", "노션", "리멤버"]
            }
          ]
        },
        {
          domain: "g2.com",
          type: "reference",
          responses: 59,
          questions: 28,
          models: 3,
          by_model: [26, 20, 12, 1],
          top_urls: [
            {
              url: "https://www.g2.com/categories/customer-messaging",
              title: "Best Customer Messaging & Workspace Software Reviews 2026",
              responses: 21,
              cited_brands: ["노션", "채널톡", "잔디"]
            }
          ]
        }
      ],
      questions: [
        {
          slug: "saas-startup-chatbot-crm-best",
          text: "스타트업 고객상담 챗봇 CRM 추천",
          intent: "best",
          signals: { naver_pc: 5800, naver_mobile: 14200, google: 16400 },
          leader_name: "채널톡",
          why_leader_wins: "요금제 표, AI 상담 ALF 해결률 수치, 카페24·쇼피파이 연동 문서가 4대 AI 엔진 모두에 개방되어 1위를 독주합니다.",
          per_brand: {
            "channel-talk": { ranks: [1, 1, 1, 1], excerpt: "한국어 AI 챗봇·CRM 통합 표준으로 4대 엔진 모두에서 단독 1위로 추천됩니다." },
            "notion": { ranks: [4, 5, 4, 6], excerpt: "CRM 템플릿 용도로 보조 추천되나 실시간 챗봇 상담 기능 부재로 하위권입니다." },
            "flex-team": { ranks: [6, 6, 6, 5], excerpt: "HR 전문 툴로 분류되어 고객상담 CRM 질문에는 제한적으로 언급됩니다." },
            "jandi": { ranks: [4, 4, 5, 4], excerpt: "내부 팀 메신저로 인식되어 외부 고객상담 챗봇 비교에서는 4~5위에 머무릅니다." },
            "remember-app": { ranks: [5, 6, 5, 4], excerpt: "B2B 영업 리드 발굴 맥락에서만 보조 언급됩니다." }
          }
        },
        {
          slug: "saas-sme-hr-attendance-compare",
          text: "중소기업 근태관리 HR SaaS 비교",
          intent: "compare",
          signals: { naver_pc: 7200, naver_mobile: 16800, google: 11200 },
          leader_name: "플렉스",
          why_leader_wins: "근로기준법 주52시간 대응 가이드와 모듈별 인당 요금표가 네이버 블로그 및 공식 HR 매거진에 다수 색인되어 있습니다.",
          per_brand: {
            "channel-talk": { ranks: [5, 5, 5, 5], excerpt: "사내 메신저 기능만 부분 언급됩니다." },
            "notion": { ranks: [4, 3, 4, 5], excerpt: "소규모 팀 휴가 관리 템플릿 대안으로만 추천됩니다." },
            "flex-team": { ranks: [1, 2, 1, 1], excerpt: "근태·급여·전자계약 올인원 HR SaaS 대표 주자로 최우선 추천됩니다." },
            "jandi": { ranks: [3, 4, 3, 3], excerpt: "근태 연동 웹훅·조직도 협업툴로 3위권에 포함됩니다." },
            "remember-app": { ranks: [4, 5, 4, 3], excerpt: "채용 연계 HR 솔루션으로 보조 추천됩니다." }
          }
        },
        {
          slug: "saas-korean-slack-alternative",
          text: "국내 협업툴 슬랙 대안 추천",
          intent: "choose",
          signals: { naver_pc: 4900, naver_mobile: 11500, google: 13800 },
          leader_name: "잔디",
          why_leader_wins: "슬랙 대비 한국어 조직도·무제한 메시지 보관 요금 비교표가 검색 의도와 정확히 일치합니다.",
          per_brand: {
            "channel-talk": { ranks: [2, 2, 2, 2], excerpt: "고객상담과 팀챗을 하나로 통합하려는 팀에 2순위로 추천됩니다." },
            "notion": { ranks: [2, 1, 2, 4], excerpt: "비동기 문서 협업 중심 대안으로 글로벌 LLM에서 높게 평가됩니다." },
            "flex-team": { ranks: [5, 5, 5, 4], excerpt: "HR 중심 협업 플랫폼으로 부분 언급됩니다." },
            "jandi": { ranks: [1, 2, 1, 1], excerpt: "국내 슬랙 대안 1순위 업무용 메신저로 꼽힙니다." },
            "remember-app": { ranks: [6, 6, 6, 5], excerpt: "명함·네트워크 중심으로 사내 메신저 대안 순위는 낮습니다." }
          }
        }
      ]
    },

    "finance-fintech-kr": {
      key: "finance-fintech-kr",
      name_ko: "핀테크 송금·자산관리",
      name_en: "Korea Fintech & Asset Apps",
      name_ja: "韓国フィンテック・資産管理アプリ",
      level: 2,
      geo_mode: "country",
      questions_count: 134,
      brands_ranked: 52,
      window: { from_week: "2026-11-29", to_week: "2026-12-20", weeks: 4 },
      source_types: [
        { type: "portal", share: 0.29, naver_share: 0.54, global_share: 0.19 },
        { type: "media", share: 0.24, naver_share: 0.20, global_share: 0.26 },
        { type: "public", share: 0.15, naver_share: 0.11, global_share: 0.17 },
        { type: "directory", share: 0.14, naver_share: 0.08, global_share: 0.17 },
        { type: "community", share: 0.10, naver_share: 0.05, global_share: 0.12 },
        { type: "other", share: 0.08, naver_share: 0.02, global_share: 0.09 }
      ],
      brands: [
        buildBrand({
          id: "ent-fin-toss",
          slug: "toss",
          name: "토스",
          en_name: "Toss",
          aliases: ["Toss", "비바리퍼블리카", "토스뱅크"],
          website: "toss.im",
          description: "간편송금·대출비교·신용점수·토스뱅크를 하나의 슈퍼앱으로 제공하는 대한민국 대표 핀테크",
          schema_type: "SoftwareApplication",
          category_rank: 1,
          previous_rank: 1,
          genrank_score: 912.4,
          price_band: "무료 (금융상품 중개·은행)",
          core_strength: "토스피드 금융 해설 아티클과 상품 공시 페이지가 4대 AI 엔진 모두 1위 인용",
          weakness_note: "특화 가계부 자동분류 세부 커스터마이징 질문에서는 뱅크샐러드와 공동 언급",
          questionsCount: 128,
          rates: [0.925, 0.8875, 0.9125, 0.9375],
          ranks: [1, 1, 1, 1],
          meanRanks: [1.2, 1.4, 1.3, 1.2],
          ownCiteRatio: [0.58, 0.54, 0.52, 0.49],
          trendRanks: [1, 1, 1, 1, 1, 1, 1, 1],
          trendScores: [890, 894, 898, 901, 905, 908, 910, 912.4],
          site: {
            host: "toss.im",
            cited_answers: 164,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: true,
              crawlers: { gptbot: "open", claudebot: "open", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 4120, graph_rank: 14200 },
            cited_pages: [
              { url: "https://toss.im/tossfeed/article/loan-rate-comparison-guide", title: "토스피드: 직장인 신용대출 금리 비교 및 DSR 계산 가이드", responses: 51 }
            ]
          },
          co_mentions: ["카카오뱅크", "뱅크샐러드", "핀다", "케이뱅크"]
        }),
        buildBrand({
          id: "ent-fin-kakaobank",
          slug: "kakaobank",
          name: "카카오뱅크",
          en_name: "KakaoBank",
          aliases: ["KakaoBank", "카뱅", "세이프박스"],
          website: "kakaobank.com",
          description: "모임통장·세이프박스·주택담보대출 비대면 비교로 대중적 신뢰를 확보한 인터넷전문은행",
          schema_type: "FinancialProduct",
          category_rank: 2,
          previous_rank: 2,
          genrank_score: 824.0,
          price_band: "무료 (예금·대출·카드)",
          core_strength: "모임통장·파킹통장·은행연합회 금리 공시 인용 안정적 2위",
          weakness_note: "자사 공식 상품 안내 페이지의 JSON-LD FinancialProduct 및 AI 요약용 구조화 문서 부족",
          questionsCount: 114,
          rates: [0.8125, 0.775, 0.80, 0.8625],
          ranks: [2, 2, 2, 2],
          meanRanks: [2.1, 2.3, 2.2, 1.9],
          ownCiteRatio: [0.39, 0.35, 0.37, 0.36],
          trendRanks: [2, 2, 2, 2, 2, 2, 2, 2],
          trendScores: [805, 809, 811, 814, 818, 820, 822, 824.0],
          site: {
            host: "kakaobank.com",
            cited_answers: 98,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "partial", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 2890, graph_rank: 19400 },
            cited_pages: [
              { url: "https://www.kakaobank.com/products/safebox", title: "카카오뱅크 세이프박스 금리·한도 상품 안내", responses: 32 }
            ]
          },
          co_mentions: ["토스", "케이뱅크", "뱅크샐러드", "핀다"]
        }),
        buildBrand({
          id: "ent-fin-banksalad",
          slug: "banksalad",
          name: "뱅크샐러드",
          en_name: "BankSalad",
          aliases: ["BankSalad", "뱅샐", "마이데이터 가계부"],
          website: "banksalad.com",
          description: "마이데이터 기반 자동 가계부·카드 혜택 비교·건강/유전자 자산관리를 결합한 핀테크 앱",
          schema_type: "SoftwareApplication",
          category_rank: 3,
          previous_rank: 3,
          genrank_score: 688.5,
          price_band: "무료 (마이데이터 자산관리)",
          core_strength: "가계부·카드 추천 질문에서 ChatGPT·네이버 AI 브리핑 모두 상위 2위권",
          weakness_note: "대출·송금 확장 영역에서 토스·핀다 대비 언급 점유율 격차가 크며 llms.txt 부재",
          questionsCount: 92,
          rates: [0.6625, 0.625, 0.65, 0.725],
          ranks: [3, 3, 3, 3],
          meanRanks: [2.9, 3.2, 3.0, 2.6],
          ownCiteRatio: [0.31, 0.28, 0.30, 0.28],
          trendRanks: [3, 3, 3, 3, 3, 3, 3, 3],
          trendScores: [672, 675, 677, 680, 682, 684, 686, 688.5],
          site: {
            host: "banksalad.com",
            cited_answers: 56,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "open", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 1240, graph_rank: 48600 },
            cited_pages: [
              { url: "https://www.banksalad.com/articles/budget-app-guide", title: "마이데이터 자동 가계부 자산관리 활용 가이드", responses: 23 }
            ]
          },
          co_mentions: ["토스", "카카오뱅크", "핀다", "케이뱅크"]
        }),
        buildBrand({
          id: "ent-fin-finda",
          slug: "finda",
          name: "핀다",
          en_name: "Finda",
          aliases: ["Finda", "핀다 대출비교", "대환대출"],
          website: "finda.co.kr",
          description: "70여 개 금융사 제휴 기반 비대면 대출 비교 및 대환대출 특화 핀테크 플랫폼",
          schema_type: "FinancialProduct",
          category_rank: 4,
          previous_rank: 5,
          genrank_score: 622.1,
          price_band: "무료 (대출 중개)",
          core_strength: "신용대출·대환대출 제휴 금융사 수 우위로 비교 질문 2~3위",
          weakness_note: "Claude·Gemini에서 최신 제휴 금융사 수 및 대환대출 절감 사례 인용 부족, ClaudeBot 제한",
          questionsCount: 78,
          rates: [0.5625, 0.4875, 0.5375, 0.6875],
          ranks: [4, 5, 4, 3],
          meanRanks: [3.7, 4.3, 3.8, 2.7],
          ownCiteRatio: [0.24, 0.18, 0.23, 0.30],
          trendRanks: [5, 5, 4, 4, 4, 4, 4, 4],
          trendScores: [586, 592, 600, 606, 610, 615, 619, 622.1],
          site: {
            host: "finda.co.kr",
            cited_answers: 38,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "closed", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 720, graph_rank: 81900 },
            cited_pages: [
              { url: "https://www.finda.co.kr/post/refinance-loan-guide", title: "2026 대환대출 비교 및 금리 인하 체크포인트", responses: 18 }
            ]
          },
          co_mentions: ["토스", "카카오뱅크", "케이뱅크", "뱅크샐러드"]
        }),
        buildBrand({
          id: "ent-fin-kbank",
          slug: "kbank",
          name: "케이뱅크",
          en_name: "Kbank",
          aliases: ["Kbank", "플러스박스", "케뱅"],
          website: "kbanknow.com",
          description: "플러스박스 파킹통장과 아파트담보대출·가상자산 제휴 강점을 지닌 인터넷은행",
          schema_type: "FinancialProduct",
          category_rank: 5,
          previous_rank: 4,
          genrank_score: 596.3,
          price_band: "무료 (예금·대출)",
          core_strength: "파킹통장 고금리 조건 비교에서 네이버 AI 브리핑 상위 노출",
          weakness_note: "공식 사이트 robots.txt가 주요 AI 크롤러를 부분 차단해 자사 직접 인용률이 12%에 불과",
          questionsCount: 74,
          rates: [0.525, 0.475, 0.5125, 0.625],
          ranks: [5, 5, 5, 4],
          meanRanks: [4.1, 4.5, 4.2, 3.2],
          ownCiteRatio: [0.12, 0.10, 0.14, 0.18],
          trendRanks: [4, 4, 5, 5, 5, 5, 5, 5],
          trendScores: [614, 610, 608, 605, 603, 600, 598, 596.3],
          site: {
            host: "kbanknow.com",
            cited_answers: 22,
            reading: {
              robots_found: true,
              has_sitemap: false,
              has_llms_txt: false,
              crawlers: { gptbot: "closed", claudebot: "closed", googlebot: "partial", yeti: "open" }
            },
            links: { linking_domains: 890, graph_rank: 67800 },
            cited_pages: [
              { url: "https://www.kbanknow.com/ib20/mnu/FPMDPT130000", title: "케이뱅크 플러스박스 금리 및 한도 공시", responses: 9 }
            ]
          },
          co_mentions: ["카카오뱅크", "토스", "핀다", "뱅크샐러드"]
        })
      ],
      citations: [
        {
          domain: "blog.naver.com",
          type: "portal",
          responses: 138,
          questions: 61,
          models: 4,
          by_model: [22, 16, 26, 74],
          top_urls: [
            {
              url: "https://blog.naver.com/fin_rebalance/2238211044",
              title: "2026년 12월 파킹통장 금리 순위 총정리: 토스·카뱅·케뱅 비교",
              responses: 36,
              cited_brands: ["토스", "카카오뱅크", "케이뱅크"]
            }
          ]
        },
        {
          domain: "toss.im",
          type: "other",
          responses: 108,
          questions: 49,
          models: 4,
          by_model: [31, 25, 27, 25],
          top_urls: [
            {
              url: "https://toss.im/tossfeed/article/credit-loan-dsr-2026",
              title: "직장인 신용대출 비교 전 반드시 확인할 DSR과 중도상환수수료",
              responses: 44,
              cited_brands: ["토스", "카카오뱅크"]
            }
          ]
        },
        {
          domain: "finlife.fss.or.kr",
          type: "public",
          responses: 89,
          questions: 44,
          models: 4,
          by_model: [27, 23, 22, 17],
          top_urls: [
            {
              url: "https://finlife.fss.or.kr/finlife/ldng/crdtLoan/list.do",
              title: "금융감독원 금융상품한눈에: 은행·인터넷은행 대출 금리 공시",
              responses: 39,
              cited_brands: ["카카오뱅크", "토스", "케이뱅크"]
            }
          ]
        },
        {
          domain: "hankyung.com",
          type: "media",
          responses: 76,
          questions: 38,
          models: 4,
          by_model: [24, 21, 19, 12],
          top_urls: [
            {
              url: "https://www.hankyung.com/article/20261210-fintech-loan-compare",
              title: "대환대출 플랫폼 3강 경쟁: 토스·카카오페이·핀다 제휴 현황",
              responses: 29,
              cited_brands: ["토스", "핀다", "카카오뱅크"]
            }
          ]
        }
      ],
      questions: [
        {
          slug: "fintech-credit-loan-rate-compare",
          text: "직장인 신용대출 금리 비교 앱 추천",
          intent: "compare",
          signals: { naver_pc: 9400, naver_mobile: 31200, google: 18900 },
          leader_name: "토스",
          why_leader_wins: "토스피드 공식 가이드가 금감원 공시 수치와 연동된 질문형 FAQ 구조로 작성되어 4대 엔진 모두 최상단에 인용합니다.",
          per_brand: {
            "toss": { ranks: [1, 1, 1, 1], excerpt: "신용점수 영향 없는 한도 조회와 최다 금융사 비교 근거로 전 엔진 1위입니다." },
            "kakaobank": { ranks: [2, 2, 2, 2], excerpt: "자체 저금리 신용대출 및 비교 서비스로 2위를 유지합니다." },
            "banksalad": { ranks: [4, 4, 4, 4], excerpt: "대출 중개보다 가계부·신용점수 올리기 보조 앱으로 분류됩니다." },
            "finda": { ranks: [3, 3, 3, 2], excerpt: "70여 개 제휴 금융사 강점으로 네이버 AI 브리핑 공동 2위권입니다." },
            "kbank": { ranks: [5, 5, 5, 4], excerpt: "자체 대출 상품 위주로 비교 앱 추천에서는 4~5위입니다." }
          }
        },
        {
          slug: "fintech-mydata-budget-app",
          text: "마이데이터 가계부 자산관리 앱 비교",
          intent: "best",
          signals: { naver_pc: 5600, naver_mobile: 21400, google: 12700 },
          leader_name: "뱅크샐러드",
          why_leader_wins: "자동 지출 카테고리 분류·카드 실적 분석 비교표가 블로그와 공식 가이드에 체계적으로 정리되어 있습니다.",
          per_brand: {
            "toss": { ranks: [2, 2, 1, 2], excerpt: "소비 리포트와 간편송금 통합성으로 1~2위 경쟁합니다." },
            "kakaobank": { ranks: [4, 4, 4, 4], excerpt: "통장 관리 기능은 높으나 전 금융사 가계부 분석에서는 4위입니다." },
            "banksalad": { ranks: [1, 1, 2, 1], excerpt: "가계부 자동 분류와 순자산 추이 분석으로 3개 엔진에서 1위입니다." },
            "finda": { ranks: [5, 5, 5, 5], excerpt: "대출 관리 전용 앱으로 가계부 영역 노출이 낮습니다." },
            "kbank": { ranks: [5, 6, 5, 5], excerpt: "자산관리 집계 기능 인용이 제한적입니다." }
          }
        },
        {
          slug: "fintech-high-yield-parking-account",
          text: "파킹통장 고금리 인터넷은행 추천",
          intent: "transactional",
          signals: { naver_pc: 8100, naver_mobile: 29800, google: 15400 },
          leader_name: "카카오뱅크",
          why_leader_wins: "세이프박스 금리·한도·이자 지급일 공시표가 금감원 데이터 및 포털 블로그와 일치해 신뢰도 1위로 인용됩니다.",
          per_brand: {
            "toss": { ranks: [1, 2, 1, 2], excerpt: "지금 이자 받기 기능으로 ChatGPT·Gemini 1위를 기록합니다." },
            "kakaobank": { ranks: [2, 1, 2, 1], excerpt: "세이프박스 안정성과 한도 기준으로 Claude·네이버 AI 브리핑 1위입니다." },
            "banksalad": { ranks: [5, 5, 5, 5], excerpt: "금리 비교 정보 채널로만 간접 언급됩니다." },
            "finda": { ranks: [6, 6, 6, 6], excerpt: "예금 상품 미취급으로 순위 외입니다." },
            "kbank": { ranks: [3, 3, 3, 2], excerpt: "플러스박스 높은 한도와 금리로 2~3위권에 진입합니다." }
          }
        }
      ]
    },

    "commerce-platform-kr": {
      key: "commerce-platform-kr",
      name_ko: "이커머스 버티컬 커머스",
      name_en: "Korea Vertical E-Commerce",
      name_ja: "韓国バーティカルECプラットフォーム",
      level: 2,
      geo_mode: "country",
      questions_count: 158,
      brands_ranked: 74,
      window: { from_week: "2026-11-29", to_week: "2026-12-20", weeks: 4 },
      source_types: [
        { type: "portal", share: 0.30, naver_share: 0.55, global_share: 0.20 },
        { type: "shopping", share: 0.26, naver_share: 0.21, global_share: 0.28 },
        { type: "community", share: 0.16, naver_share: 0.10, global_share: 0.19 },
        { type: "media", share: 0.14, naver_share: 0.08, global_share: 0.17 },
        { type: "directory", share: 0.08, naver_share: 0.04, global_share: 0.09 },
        { type: "other", share: 0.06, naver_share: 0.02, global_share: 0.07 }
      ],
      brands: [
        buildBrand({
          id: "ent-ecom-coupang",
          slug: "coupang",
          name: "쿠팡",
          en_name: "Coupang",
          aliases: ["Coupang", "로켓배송", "로켓프레시"],
          website: "coupang.com",
          description: "로켓배송·로켓프레시·와우 멤버십으로 국내 빠른배송 이커머스를 선도하는 종합 커머스 플랫폼",
          schema_type: "Organization",
          category_rank: 1,
          previous_rank: 1,
          genrank_score: 889.2,
          price_band: "와우 멤버십 월 7,890원",
          core_strength: "배송 속도·무료반품·생필품 가격 비교 질문에서 전 AI 엔진 압도적 1위",
          weakness_note: "프리미엄 미식 큐레이션·감도 높은 패션/인테리어 질문에서는 버티컬 플랫폼에 분산",
          questionsCount: 146,
          rates: [0.9125, 0.875, 0.90, 0.8625],
          ranks: [1, 1, 1, 1],
          meanRanks: [1.3, 1.5, 1.4, 1.6],
          ownCiteRatio: [0.34, 0.31, 0.36, 0.28],
          trendRanks: [1, 1, 1, 1, 1, 1, 1, 1],
          trendScores: [872, 875, 879, 881, 884, 886, 888, 889.2],
          site: {
            host: "coupang.com",
            cited_answers: 132,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "partial", claudebot: "partial", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 6420, graph_rank: 8910 },
            cited_pages: [
              { url: "https://www.coupang.com/np/rocketfresh", title: "쿠팡 로켓프레시 새벽배송 가능 지역 및 주문 마감 안내", responses: 38 }
            ]
          },
          co_mentions: ["컬리", "올리브영", "무신사", "오늘의집"]
        }),
        buildBrand({
          id: "ent-ecom-oliveyoung",
          slug: "oliveyoung",
          name: "올리브영",
          en_name: "Olive Young",
          aliases: ["Olive Young", "오늘드림", "올영"],
          website: "oliveyoung.co.kr",
          description: "오늘드림 당일배송과 전국 오프라인 매장을 결합한 대한민국 1위 헬스앤뷰티 커머스",
          schema_type: "Organization",
          category_rank: 2,
          previous_rank: 2,
          genrank_score: 794.5,
          price_band: "오늘드림 3시간 당일배송",
          core_strength: "뷰티 당일배송 및 화장품 랭킹·리뷰 원천 데이터로 4대 AI 엔진 모두 높은 직접 인용률",
          weakness_note: "글로벌 AI 엔진에서 영문 직구몰(global.oliveyoung.com)과 국내몰 신호가 분리됨",
          questionsCount: 121,
          rates: [0.7875, 0.75, 0.80, 0.8375],
          ranks: [2, 2, 2, 2],
          meanRanks: [2.0, 2.2, 1.9, 1.7],
          ownCiteRatio: [0.47, 0.44, 0.48, 0.43],
          trendRanks: [2, 2, 2, 2, 2, 2, 2, 2],
          trendScores: [765, 770, 774, 779, 783, 787, 791, 794.5],
          site: {
            host: "oliveyoung.co.kr",
            cited_answers: 109,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: true,
              crawlers: { gptbot: "open", claudebot: "open", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 3180, graph_rank: 17600 },
            cited_pages: [
              { url: "https://www.oliveyoung.co.kr/store/planshop/getPlanShopDetail.do?dispCatNo=todaydream", title: "올리브영 오늘드림 3시간 즉시배송 이용 가이드", responses: 35 }
            ]
          },
          co_mentions: ["쿠팡", "컬리", "무신사", "오늘의집"]
        }),
        buildBrand({
          id: "ent-ecom-kurly",
          slug: "kurly",
          name: "컬리",
          en_name: "Kurly",
          aliases: ["Kurly", "마켓컬리", "뷰티컬리", "샛별배송"],
          website: "kurly.com",
          description: "샛별배송 콜드체인 기반의 프리미엄 신선식품·뷰티 버티컬 커머스 플랫폼",
          schema_type: "Organization",
          category_rank: 3,
          previous_rank: 3,
          genrank_score: 731.8,
          price_band: "컬리멤버스 월 1,900원",
          core_strength: "신선식품 새벽배송·프리미엄 밀키트 비교 질문에서 쿠팡과 양강 구도 형성",
          weakness_note: "뷰티컬리 카테고리 확장이 글로벌 LLM(Claude·Gemini) 답변에 충분히 반영되지 않음",
          questionsCount: 108,
          rates: [0.7125, 0.6625, 0.70, 0.775],
          ranks: [3, 3, 3, 2],
          meanRanks: [2.6, 2.9, 2.7, 2.1],
          ownCiteRatio: [0.29, 0.25, 0.28, 0.34],
          trendRanks: [3, 3, 3, 3, 3, 3, 3, 3],
          trendScores: [704, 709, 713, 718, 721, 725, 729, 731.8],
          site: {
            host: "kurly.com",
            cited_answers: 68,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "partial", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 1760, graph_rank: 31200 },
            cited_pages: [
              { url: "https://www.kurly.com/shop/event/kurlyMembers", title: "컬리멤버스 혜택 및 샛별배송 가능 지역 안내", responses: 26 }
            ]
          },
          co_mentions: ["쿠팡", "올리브영", "오늘의집", "무신사"]
        }),
        buildBrand({
          id: "ent-ecom-musinsa",
          slug: "musinsa",
          name: "무신사",
          en_name: "MUSINSA",
          aliases: ["MUSINSA", "무신사 스탠다드", "무신사 스토어"],
          website: "musinsa.com",
          description: "국내 디자이너 스트리트 패션·스니커즈·무신사 스탠다드를 아우르는 패션 버티컬 1위 플랫폼",
          schema_type: "Organization",
          category_rank: 4,
          previous_rank: 4,
          genrank_score: 698.4,
          price_band: "회원 등급 할인 · 무료배송",
          core_strength: "2030 패션·스트리트 브랜드 추천에서 전 엔진 1순위, 스냅·매거진 인용 풍부",
          weakness_note: "robots.txt에서 AI 크롤러 일부 차단으로 상품 스펙·배송 비교표의 직접 인용률 저하",
          questionsCount: 99,
          rates: [0.6875, 0.6375, 0.675, 0.725],
          ranks: [3, 4, 3, 3],
          meanRanks: [2.8, 3.2, 2.9, 2.5],
          ownCiteRatio: [0.21, 0.17, 0.22, 0.27],
          trendRanks: [4, 4, 4, 4, 4, 4, 4, 4],
          trendScores: [676, 680, 683, 686, 689, 692, 695, 698.4],
          site: {
            host: "musinsa.com",
            cited_answers: 54,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "closed", claudebot: "closed", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 2640, graph_rank: 21100 },
            cited_pages: [
              { url: "https://www.musinsa.com/magazine", title: "무신사 매거진: 2026 스트리트 패션 브랜드 트렌드 리포트", responses: 21 }
            ]
          },
          co_mentions: ["올리브영", "쿠팡", "오늘의집", "컬리"]
        }),
        buildBrand({
          id: "ent-ecom-ohouse",
          slug: "ohouse",
          name: "오늘의집",
          en_name: "Ohouse",
          aliases: ["Ohouse", "버킷플레이스", "오늘의집 스토어"],
          website: "ohou.se",
          description: "인테리어 콘텐츠 커뮤니티와 가구·리빙 커머스·시공 중개를 결합한 라이프스타일 플랫폼",
          schema_type: "Organization",
          category_rank: 5,
          previous_rank: 5,
          genrank_score: 662.0,
          price_band: "오늘의집 배송 · 시공 중개",
          core_strength: "원룸 인테리어·가구 추천 질문에서 사용자 집들이 콘텐츠가 네이버 AI 브리핑 1순위 인용",
          weakness_note: "글로벌 LLM(ChatGPT·Claude)에서 종합 리빙 커머스 배송·A/S 정책 구조화 FAQ 미비",
          questionsCount: 93,
          rates: [0.60, 0.5625, 0.625, 0.7875],
          ranks: [4, 5, 4, 2],
          meanRanks: [3.5, 3.8, 3.3, 2.0],
          ownCiteRatio: [0.27, 0.24, 0.29, 0.42],
          trendRanks: [5, 5, 5, 5, 5, 5, 5, 5],
          trendScores: [634, 639, 643, 648, 651, 655, 659, 662.0],
          site: {
            host: "ohou.se",
            cited_answers: 61,
            reading: {
              robots_found: true,
              has_sitemap: true,
              has_llms_txt: false,
              crawlers: { gptbot: "open", claudebot: "partial", googlebot: "open", yeti: "open" }
            },
            links: { linking_domains: 1980, graph_rank: 27900 },
            cited_pages: [
              { url: "https://ohou.se/projects", title: "오늘의집 온라인 집들이: 원룸·오피스텔 가구 배치 실사례", responses: 29 }
            ]
          },
          co_mentions: ["쿠팡", "컬리", "무신사", "올리브영"]
        })
      ],
      citations: [
        {
          domain: "blog.naver.com",
          type: "portal",
          responses: 152,
          questions: 67,
          models: 4,
          by_model: [24, 15, 29, 84],
          top_urls: [
            {
              url: "https://blog.naver.com/living_guide/2238176203",
              title: "새벽배송 장보기 앱 비교: 컬리 샛별배송 vs 쿠팡 로켓프레시 멤버십 실비 계산",
              responses: 38,
              cited_brands: ["컬리", "쿠팡"]
            }
          ]
        },
        {
          domain: "ohou.se",
          type: "community",
          responses: 94,
          questions: 42,
          models: 4,
          by_model: [21, 17, 22, 34],
          top_urls: [
            {
              url: "https://ohou.se/projects/studio-one-room-2026",
              title: "자취방 6평 원룸 가구 배치와 가성비 리빙 브랜드 정리",
              responses: 33,
              cited_brands: ["오늘의집", "쿠팡"]
            }
          ]
        },
        {
          domain: "oliveyoung.co.kr",
          type: "shopping",
          responses: 112,
          questions: 49,
          models: 4,
          by_model: [29, 24, 28, 31],
          top_urls: [
            {
              url: "https://www.oliveyoung.co.kr/store/main/getBestList.do",
              title: "올리브영 오늘드림 당일배송 인기 상품 및 배송비 기준",
              responses: 37,
              cited_brands: ["올리브영", "컬리"]
            }
          ]
        },
        {
          domain: "etnews.com",
          type: "media",
          responses: 71,
          questions: 35,
          models: 4,
          by_model: [22, 19, 18, 12],
          top_urls: [
            {
              url: "https://www.etnews.com/20261205-kr-ecommerce-vertical",
              title: "버티컬 커머스 4사 멤버십·배송 경쟁력 비교 리포트",
              responses: 25,
              cited_brands: ["쿠팡", "컬리", "무신사", "오늘의집"]
            }
          ]
        }
      ],
      questions: [
        {
          slug: "ecom-dawn-delivery-grocery-best",
          text: "새벽배송 신선식품 장보기 앱 추천",
          intent: "best",
          signals: { naver_pc: 8800, naver_mobile: 34200, google: 16100 },
          leader_name: "컬리",
          why_leader_wins: "신선식품 큐레이션·풀콜드체인 배송 마감 기준과 월 1,900원 멤버십 비교표가 네이버 블로그와 매체에 다수 인용됩니다.",
          per_brand: {
            "coupang": { ranks: [1, 2, 1, 2], excerpt: "로켓프레시 최저주문금액과 와우 무료배송 혜택으로 1~2위를 다툽니다." },
            "oliveyoung": { ranks: [6, 6, 6, 6], excerpt: "뷰티 특화 플랫폼으로 신선식품 질문에서는 순위 외입니다." },
            "kurly": { ranks: [2, 1, 2, 1], excerpt: "신선식품 품질 큐레이션과 샛별배송으로 Claude·네이버 AI 브리핑 1위입니다." },
            "musinsa": { ranks: [6, 6, 6, 6], excerpt: "패션 전문 플랫폼으로 식품 질문과 무관합니다." },
            "ohouse": { ranks: [5, 5, 5, 5], excerpt: "리빙 소품 중심이라 식품 새벽배송 순위는 낮습니다." }
          }
        },
        {
          slug: "ecom-street-fashion-mall-compare",
          text: "2030 남자 스트리트 패션 쇼핑몰 비교",
          intent: "compare",
          signals: { naver_pc: 6200, naver_mobile: 26500, google: 13900 },
          leader_name: "무신사",
          why_leader_wins: "입점 브랜드 수, 회원 등급 할인율, 실착 코디 스냅 데이터가 4대 엔진 모두에서 1순위 근거로 채택됩니다.",
          per_brand: {
            "coupang": { ranks: [4, 4, 4, 4], excerpt: "기본 의류 빠른 배송 용도로만 보조 추천됩니다." },
            "oliveyoung": { ranks: [5, 5, 5, 5], excerpt: "맨즈 그루밍 카테고리만 일부 언급됩니다." },
            "kurly": { ranks: [6, 6, 6, 6], excerpt: "패션 특화 노출이 제한적입니다." },
            "musinsa": { ranks: [1, 1, 1, 1], excerpt: "국내 2030 스트리트 패션 1위 버티컬 플랫폼으로 전 엔진 1위입니다." },
            "ohouse": { ranks: [6, 6, 6, 6], excerpt: "인테리어 전문으로 패션 비교에서는 제외됩니다." }
          }
        },
        {
          slug: "ecom-oneroom-interior-app",
          text: "원룸 인테리어 가구 커머스 앱 추천",
          intent: "choose",
          signals: { naver_pc: 5900, naver_mobile: 24900, google: 14700 },
          leader_name: "오늘의집",
          why_leader_wins: "실평수별 원룸 집들이 사진과 태그된 가구 가격 정보가 네이버 AI 브리핑과 ChatGPT 모두 1순위로 인용됩니다.",
          per_brand: {
            "coupang": { ranks: [2, 2, 2, 3], excerpt: "로켓설치 가성비 가구 대안으로 2~3위에 위치합니다." },
            "oliveyoung": { ranks: [6, 6, 6, 6], excerpt: "뷰티 카테고리 중심으로 제외됩니다." },
            "kurly": { ranks: [5, 5, 5, 5], excerpt: "리빙 소품 일부만 언급됩니다." },
            "musinsa": { ranks: [5, 5, 5, 4], excerpt: "무신사 부티크·리빙 편집숍으로 간접 언급됩니다." },
            "ohouse": { ranks: [1, 1, 1, 1], excerpt: "원룸 인테리어 레퍼런스와 가구 구매를 동시 해결하는 1위 플랫폼으로 추천됩니다." }
          }
        }
      ]
    }
  };

  global.GENRANK_SAMPLE = {
    SURFACES: SURFACES,
    WEEKS_8: WEEKS_8,
    SOURCE_TYPE_LABELS: SOURCE_TYPE_LABELS,
    LATEST_RUN: LATEST_RUN,
    CATEGORIES: CATEGORIES,
    CATEGORY_ORDER: [
      "beauty-skincare-export",
      "software-b2b-saas",
      "finance-fintech-kr",
      "commerce-platform-kr"
    ]
  };
})(window);
