# GenRank Pulse

**한국어 4대 AI 검색엔진(ChatGPT, Claude, Gemini, 네이버 AI 브리핑) 실시간 GEO 브랜드 순위 레이더 & 자동 개선 액션 코파일럿**

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-c9553d?style=flat-square)](https://kevin9327.github.io/genrank-pulse/)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/kevin9327/genrank-pulse)
[![GenRank API](https://img.shields.io/badge/GenRank_API-v2.13.1_Compatible-2b2520?style=flat-square)](https://www.genrank.com/api/v2/docs.md)
[![Zero CDN](https://img.shields.io/badge/Frontend-Zero_CDN_Static-3c6e47?style=flat-square)](#아키텍처)
[![License: MIT](https://img.shields.io/badge/License-MIT-2b2520?style=flat-square)](./LICENSE)

- **라이브 데모 (Zero-Key 즉시 체험):** https://kevin9327.github.io/genrank-pulse/
- **Vercel 원클릭 배포 (실시간 BYOK API 프록시 포함):** https://vercel.com/new/clone?repository-url=https://github.com/kevin9327/genrank-pulse

> **Source: GenRank.com** — 본 서비스는 GenRank.com API v2 공식 규격(`v2.13.1`, 방법론 `7.1`)에 맞춰 설계되었습니다. 로그인·API 키 없이 바로 모든 화면을 체험할 수 있는 **Zero-Key 한국 시장 샘플 데이터셋(4개 카테고리 · 20개 브랜드)**과, Vercel 서버리스 프록시(`/api/genrank`)를 통해 실제 `grk_` 키로 실시간 조회하는 **BYOK 라이브 모드**를 동시에 지원합니다.

---

## 핵심 기능

1. **4대 AI 검색엔진 교차 추천 순위 히트맵 & 네이버 AI 브리핑 특화 갭 분석**
   - ChatGPT(28%), Claude(20%), Gemini(22%), 네이버 AI 브리핑(30%)의 브랜드별 추천 순위·4주 언급 점유율을 인터랙티브 히트맵으로 비교합니다.
   - 글로벌 LLM 3사 평균 노출률 대비 **네이버 AI 브리핑 노출률 편차(`네이버 갭 %p`)**를 0% 기준선 인라인 SVG 막대 차트와 8주 주간 순위 추이 차트(v7.1 방법론 변경선 표시)로 시각화합니다.
2. **"왜 1위 경쟁사만 추천되는가?" 근거 인용 URL 역추적 & GEO 100점 진단기**
   - 질문 의도(`best`, `compare`, `choose`, `transactional`)별 1위 브랜드 채택 근거, 네이버·구글 검색량 신호, 실제 AI 답변이 인용한 도메인(`blog.naver.com`, `oliveyoung.co.kr`, `hwahae.co.kr`, `yozm.wishket.com` 등)과 최다 인용 URL을 역추적합니다.
   - GenRank API `v2.12.0`의 `entity.site` 구조(`GPTBot`, `ClaudeBot`, `Googlebot`, `Yeti`, `sitemap.xml`, `llms.txt`, 자사 직접 인용 수)를 반영해 4대 영역 **GEO 종합 점수(0~100점)**를 투명하게 산출합니다.
3. **자동 개선 액션 코파일럿 & 원클릭 배포 아티팩트 / PDF·JSON 리포트**
   - 결손 요인을 기준으로 우선순위 개선 액션(`P1`/`P2`)을 자동 정렬합니다.
   - 브랜드 맞춤형 **JSON-LD 스키마**(`Organization` + `Product/SoftwareApplication` + `FAQPage`), **최적화 FAQ**, **1위 경쟁사 객관 비교표**, **`/llms.txt` 초안**을 자동 생성해 원클릭 복사·파일 저장을 지원합니다.
   - **JSON 진단 리포트 내보내기** 및 A4 보고서 전용 `@media print` 기반 **PDF 인쇄 리포트**를 즉시 출력합니다.

---

## GenRank.com API v2 (`v2.13.1`) 연동 방법

GenRank API v2는 브라우저 CORS를 허용하지 않으며 서버 측 `Authorization: Bearer grk_...` 호출을 요구합니다([공식 문서](https://www.genrank.com/api/v2/docs.md)). 본 레포지토리 루트의 [`vercel.json`](./vercel.json)과 [`api/genrank.js`](./api/genrank.js)가 읽기 전용 GET 화이트리스트 프록시 역할을 수행합니다.

### 지원 엔드포인트 및 헤더

| 기능 영역 | GenRank API v2 엔드포인트 / 헤더 | 구현 파일 |
| :--- | :--- | :--- |
| **읽기 전용 서버리스 프록시** | `GET /api/genrank?path=...` → `https://www.genrank.com/api/v2/*` (경로 화이트리스트, SSRF 차단) | [`api/genrank.js`](./api/genrank.js) |
| **브랜드·도메인 실시간 검색** | `GET /entities/search?q=...&language=ko` / `?domain=...` (`ko` / `en` / `ja`) | [`api_client.js`](./api_client.js) |
| **엔티티 통합 진단 & 사이트 준비도** | `GET /entities/{id}/overview?language=ko` (`entity.site`, `categories`, `questions`, `co_mentions`, `sources`, `trend`, `runs`) | [`api_client.js`](./api_client.js), [`copilot.js`](./copilot.js) |
| **4주 엔진별 교차 매트릭스** | `GET /categories/{key}/matrix?language=ko&limit=6&pin={id}` | [`api_client.js`](./api_client.js) |
| **근거 도메인·URL·출처 유형 역추적** | `GET /categories/{key}/citations?language=ko&limit=10&urls=3` | [`api_client.js`](./api_client.js), [`charts.js`](./charts.js) |
| **캐싱 및 할당량 텔레메트리** | `ETag` / `If-None-Match` (`304 Not Modified`), `X-RateLimit-*`, `X-Quota-*`, `X-Quota-Month-*`, `X-GenRank-Stale`, `Retry-After` | 상단 `GenRank API 키 연결` 드로어 |

### 실시간 API 모드 배포 방법 (Vercel 1분 배포)

1. 상단의 **Deploy with Vercel** 버튼 또는 https://vercel.com/new/clone?repository-url=https://github.com/kevin9327/genrank-pulse 로 즉시 배포합니다. (정적 파일과 `api/genrank.js`가 레포 루트에 배치되어 있어 Root Directory 변경 없이 바로 동작합니다.)
2. *(선택)* Vercel 프로젝트 **Environment Variables**에 `GENRANK_API_KEY=grk_...`를 설정하면 방문자가 키 입력 없이도 실시간 조회를 사용할 수 있습니다.
3. 환경변수를 설정하지 않아도 상단 **`GenRank API 키 연결`** 버튼에서 본인의 `grk_` 키를 입력(브라우저 스토리지에 저장하지 않고 메모리에서만 `X-GenRank-Key` 헤더로 전달)하거나, **Zero-Key 샘플 모드**로 즉시 체험할 수 있습니다.

> GitHub Pages 라이브 데모(`https://kevin9327.github.io/genrank-pulse/`)는 정적 호스팅 환경이므로 기본 **Zero-Key 샘플 모드**로 즉시 동작하며, 상단 API 패널의 **프록시 엔드포인트**에 본인의 Vercel 배포 주소(`https://<your-app>.vercel.app/api/genrank`)를 입력하면 실시간 연동도 가능합니다.

---

## 아키텍처

```text
.
├── index.html          # Zero-CDN 정적 UI (Lucide MIT 인라인 SVG, 접근성 탭/필터/드로어)
├── styles.css          # 컴포넌트·레이아웃·A4 인쇄(@media print) 스타일
├── tokens.css          # 디자인 토큰 및 표면 텍스처 변수
├── base.css            # 리셋 및 기본 타이포그래피
├── cotton.svg          # 종이 표면 텍스처 SVG
├── felt.svg            # 워크벤치 텍스처 SVG
├── sample_data.js      # Zero-Key 한국 시장 4개 카테고리 · 20개 브랜드 샘플 데이터셋
├── api_client.js       # GenRank API v2.13.1 클라이언트 (ETag 304 캐시 + 할당량 헤더 파서)
├── charts.js           # 순수 인라인 SVG 차트 (네이버 갭 / 8주 순위 추이 / 출처 유형 누적 바)
├── copilot.js          # GEO 100점 엔진 + JSON-LD / FAQ / 비교표 / llms.txt 자동 생성기
├── app.js              # 상태 관리, URL 해시 동기화, JSON/PDF 내보내기
├── vercel.json         # Vercel 보안 헤더 및 서버리스 함수 설정
└── api/
    └── genrank.js      # GenRank API v2 읽기 전용 GET 화이트리스트 서버리스 프록시
```

---

## 로컬 실행

```bash
python -m http.server 8080
# http://localhost:8080 접속 (Zero-Key 샘플 모드 즉시 실행)
```

---

## 출처 및 라이선스

- **데이터 출처:** `Source: GenRank.com` (GenRank.com 이용약관 준수)
- **아이콘:** Lucide Icons (MIT License, 인라인 SVG)
- **라이선스:** [MIT License](./LICENSE)
