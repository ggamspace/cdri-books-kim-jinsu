# CERTICOS BOOKS

## 프로젝트 개요

CDRI 프론트엔드 사전과제로 도서 검색 서비스 **CERTICOS BOOKS**를 만들었습니다. 제공된 Figma 시안을 바탕으로 화면을 구성하고, 카카오 Daum 책 검색 API를 연동해 도서 검색과 상세보기, 찜 기능을 구현했습니다. 여러 권을 비교할 때 보던 책을 쉽게 다시 찾을 수 있도록 검색 결과와 찜 목록의 스크롤 위치를 각각 유지했습니다.

## 주요 기능 및 기술적 구현 포인트

### 책 소개 높이에 맞춰 동작하는 가상 스크롤

**가상 스크롤을 적용해 처음 렌더링하는 도서 행을 500개에서 13개로 줄였습니다.** [도서 500권을 이용한 jsdom 비교 실험](#도서-500권의-초기-렌더링-비교) 결과이며, 실제 화면에서는 창 크기와 상세보기 상태에 따라 행 수가 달라집니다.

무한 스크롤로 한 번에 10권씩 불러옵니다. 이때 앞서 본 책을 모두 DOM에 남겨 두면 스크롤할수록 브라우저가 관리할 요소가 늘어납니다. 이를 줄이기 위해 검색 결과와 찜 목록이 공유하는 [BookList](./src/components/book/BookList/BookList.tsx)에 TanStack Virtual을 적용했습니다.

- **화면 주변만 렌더링합니다.** [useBookWindow](./src/hooks/useBookWindow.ts)는 화면에 보이는 행에 더해 위아래로 최대 5행씩 미리 렌더링합니다. 키보드 포커스가 있는 행은 화면 밖으로 나가도 유지합니다.
- **상세보기를 열어도 선택한 책의 위치를 유지합니다.** 책 소개를 펼치거나 화면 너비가 바뀌면 행 높이를 다시 측정합니다. 위쪽 책이 접히면서 방금 선택한 책이 움직이면, 펼치기 전후의 위치 차이만큼 스크롤을 보정합니다.
- **화면 너비를 바꿔도 읽던 책을 유지합니다.** 같은 배치에서는 이미 측정한 높이를 재사용합니다. 모바일과 데스크톱 배치가 전환되면 화면 상단에 걸친 책과 그 안에서 읽던 위치를 기준으로 스크롤을 복원합니다.

> **[API 키 없이 확인하기](#api-키-없이-실행)**
>
> `npm ci`와 `npm run test:browser-server`를 차례로 실행한 뒤 [테스트 화면](http://127.0.0.1:4174/)에서 `대량검증`을 검색하세요. 아래로 스크롤하면서 서로 다른 책의 상세보기를 번갈아 열어 보세요.

### 검색 요청과 캐시 최적화

일반 검색과 제목·저자명·출판사 상세검색을 전환하면 이전 조건을 초기화합니다. [useBookSearch](./src/hooks/useBookSearch.ts)는 검색어와 검색 대상별로 결과를 60초간 재사용하고, 조건이 바뀌면 진행 중인 요청을 취소합니다. 다음 페이지 요청이 실패해도 읽던 목록은 유지하고 실패한 페이지만 다시 불러옵니다.

### 검색 기록과 찜 데이터 관리

최근 검색 8개를 검색 조건과 함께 저장합니다. 찜할 때는 그 시점의 도서 정보를 저장해 이후 검색 결과에서 가격이 바뀌어도 처음 찜한 가격을 확인할 수 있습니다. 두 목록 모두 새로고침 후에도 유지됩니다.

## 실행 방법 및 환경 설정

Node.js 22.14.0과 npm 11에서 검증했습니다. 프로젝트 루트에서 의존성을 설치한 뒤 아래 두 실행 방식 중 하나를 선택합니다.

```sh
npm ci
```

### API 키 없이 실행

```sh
npm run test:browser-server
```

[http://127.0.0.1:4174/](http://127.0.0.1:4174/) 상단의 **테스트용 데이터** 표시를 확인하세요. 실제 앱과 같은 화면과 서버 미들웨어를 사용하고, 카카오 응답은 [고정 데이터](./tests/fixtures.mjs)로 대체합니다. 포트가 달라 개발 서버와 검색 기록·찜 목록을 따로 저장합니다.

### 실제 카카오 API로 실행

별도로 전달받은 `.env` 파일이 있다면 프로젝트 루트의 `package.json` 옆에 둡니다. 직접 설정할 때는 [`.env.example`](./.env.example)을 `.env`로 복사하고 [카카오디벨로퍼스에서 발급한 REST API 키](https://developers.kakao.com/docs/ko/app-setting/app#rest-api-key)를 입력합니다.

```dotenv
KAKAO_REST_API_KEY=발급받은_키로_교체
```

```sh
npm run dev
```

터미널에 표시된 주소를 엽니다. 기본 주소는 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)입니다. 키를 변경했다면 서버를 다시 시작하세요. 키가 없으면 화면은 열리지만 검색할 때 설정 오류가 표시됩니다.

> API 키는 서버에서만 읽습니다. 변수 이름에 `VITE_` 접두사를 붙이지 마세요. [`.gitignore`](./.gitignore)에서 실제 키를 담은 `.env`는 제외하고 예제 파일인 `.env.example`만 Git에 포함하도록 설정했습니다.

## 기술 스택 및 라이브러리 선택 이유

React, TypeScript, React Query는 과제의 필수 기술입니다.

| 기술 | 선택 이유와 적용 방식 |
| --- | --- |
| React | 검색 결과와 찜 목록 모두에 표지·가격·상세보기 동작이 필요해 `BookList`와 `BookRow`를 공유했습니다. |
| TypeScript | 검색 조건을 `title`, `person`, `publisher`로 제한하고 가격 정보가 없는 경우를 타입에 반영했습니다. API와 저장소에서 읽은 값은 런타임에도 검사합니다. |
| TanStack Query (React Query) | 검색 조건마다 페이지와 요청 상태를 관리하기 위해 `useInfiniteQuery`를 사용했습니다. 같은 조건의 결과를 재사용하고 검색이 바뀌면 진행 중인 요청을 취소합니다. |
| TanStack Virtual | 상세보기를 펼치면 행 높이가 달라집니다. 실제 높이를 측정하면서 화면 근처의 행만 렌더링할 수 있어 사용했습니다. |
| CSS Modules | 컴포넌트별 스타일 이름이 충돌하지 않도록 범위를 나누고, 공통 색상과 버튼 크기는 CSS 변수로 공유했습니다. |
| Vite | 개발·미리보기 서버에 같은 API 미들웨어를 연결해 브라우저에 키를 노출하지 않고 카카오 검색을 호출할 수 있습니다. |
| Vitest · Testing Library · jsdom | 네트워크 응답과 브라우저 저장소 상태를 제어하며 입력, 조건 변경, 오류 복구를 사용자 동작 단위로 검증합니다. |

## 폴더 구조 및 주요 코드

검색 결과와 찜 목록은 같은 도서 컴포넌트를 사용합니다. 화면을 구성하는 코드는 `pages/`, 검색과 가상 스크롤처럼 상태를 다루는 로직은 `hooks/`에 두었습니다.

```text
.
├── src/
│   ├── main.tsx                    # React와 QueryClient 초기화
│   ├── App.tsx                     # 화면 전환과 찜 상태 연결
│   ├── App.module.css              # 헤더와 페이지 배치
│   ├── pages/
│   │   ├── SearchPage.tsx
│   │   └── FavoritesPage.tsx
│   ├── components/
│   │   ├── book/
│   │   │   ├── FavoritesProvider.tsx  # 검색 결과와 찜 화면에서 공유하는 찜 상태
│   │   │   ├── BookList/          # 가상 목록과 상세보기 위치 보정
│   │   │   ├── BookRow/
│   │   │   │   ├── BookRow.tsx
│   │   │   │   └── BookRow.module.css
│   │   │   ├── BookCover/         # 표지와 찜 버튼
│   │   │   ├── BookPrice/         # 판매가와 할인 정보
│   │   │   ├── BookSkeleton/      # 검색 중 표시하는 도서 행
│   │   │   └── bookLayout.module.css
│   │   ├── search/
│   │   │   ├── SearchForm/        # 일반 검색과 상세검색
│   │   │   ├── SearchHistory/     # 최근 검색 기록
│   │   │   ├── TargetSelect/      # 상세검색 조건 선택
│   │   │   └── SearchResults/     # 검색 결과와 로딩·오류 처리
│   │   └── common/                # 버튼, 아이콘, 결과 요약, 추가 로딩 등
│   ├── hooks/                     # 검색 캐시, 가상화, 검색 기록, 화면별 스크롤
│   ├── api/books.ts               # 검색 쿼리 설정, 페이지 요청과 응답 검증
│   ├── books.ts                   # 도서 타입, 검색 조건 비교, 중복 제거
│   ├── storage.ts                 # 저장 데이터 검증과 검색 기록 규칙
│   ├── utils/                     # 금액·건수 표기와 링크 검사
│   └── styles/
│       ├── variables.css          # 색상, 모서리 반경, 기본 버튼 높이
│       └── global.css             # 기본 글꼴, 포커스, 입력 안내 문구
├── server/books.ts                # 요청 검증, 카카오 인증과 응답 변환
├── vite.config.ts                 # 개발·미리보기 서버에 API 연결
└── tests/                         # 서버·화면 테스트, 고정 응답, 성능 측정
```

### 컴포넌트와 스타일을 찾는 방법

전용 스타일이 있는 컴포넌트는 [BookRow.tsx](./src/components/book/BookRow/BookRow.tsx)와 [BookRow.module.css](./src/components/book/BookRow/BookRow.module.css)처럼 같은 폴더에 둡니다.

- 도서 행과 로딩 화면은 [bookLayout.module.css](./src/components/book/bookLayout.module.css)를 함께 씁니다. `grid-template-areas`에서 화면 너비에 따라 표지, 제목, 가격, 버튼이 어디에 놓이는지 볼 수 있습니다. 가격 글꼴이나 할인 표시 간격은 [BookPrice.module.css](./src/components/book/BookPrice/BookPrice.module.css)에서 조정합니다.
- 상세검색 입력란과 조건 선택 버튼의 높이, 밑줄, 포커스는 [SearchForm.module.css](./src/components/search/SearchForm/SearchForm.module.css)에서 함께 관리합니다. 선택 목록의 모양은 [TargetSelect.module.css](./src/components/search/TargetSelect/TargetSelect.module.css)에서 조정합니다.

## 상태 관리 및 API 연동

### 검색어 입력부터 결과 표시까지

출판사로 `민음사`를 검색하면 브라우저는 `/api/books?query=민음사&page=1&target=publisher`로 요청합니다.

1. [SearchForm](./src/components/search/SearchForm/SearchForm.tsx)은 입력 중인 값과 제출한 검색 조건을 구분합니다. 제출 시 앞뒤 공백을 제거하고, 빈 입력이면 진행 중인 검색을 취소한 뒤 결과와 조건을 초기화합니다.
2. [useBookSearch](./src/hooks/useBookSearch.ts)는 [bookSearchOptions](./src/api/books.ts)에서 정한 `['books', { query, target }]`으로 캐시를 구분합니다. 같은 `민음사`를 일반 검색과 출판사 검색에 각각 입력해도 결과가 섞이지 않습니다.
3. [fetchBookPage](./src/api/books.ts)가 페이지 번호와 검색 조건을 전달합니다. [서버](./server/books.ts)는 요청을 검증하고 카카오로 보낼 때만 인증 헤더를 붙입니다. 각 페이지 요청에 카카오 API를 한 번 호출합니다.
4. [collectBooks](./src/api/books.ts)는 첫 페이지의 총건수를 유지하고 여러 페이지에서 중복된 도서를 한 번만 담습니다. [BookList](./src/components/book/BookList/BookList.tsx)는 ISBN을 우선하는 도서 ID로 행을 구분합니다.

일반 검색은 `target`을 생략합니다. 상세검색은 제목에 `title`, 저자명에 `person`, 출판사에 `publisher`를 지정합니다. 저자명은 카카오 인명 검색 결과를 사용하므로 이름 일부로 찾기 어려울 때는 전체 이름을 입력해 보세요.

### 검색 결과와 사용자 데이터

- **검색 결과**는 마지막 갱신 후 60초 동안 캐시에서 재사용합니다. 오래된 조건을 다시 제출하면 첫 페이지만 남기고 갱신해 이전에 읽은 모든 페이지를 다시 요청하는 일을 줄입니다.
- **오프라인에서 검색하면** 연결 대기 안내를 표시합니다. 연결이 복구되면 대기 중인 검색이나 다음 페이지 요청을 이어서 처리합니다. 이미 불러온 페이지는 재연결만으로 다시 요청하지 않습니다.
- **검색 기록**은 [useSearchHistory](./src/hooks/useSearchHistory.ts)에서 관리합니다. 같은 검색어와 조건을 다시 제출하면 기존 기록을 맨 앞으로 옮깁니다.
- **찜 목록**은 [FavoritesProvider](./src/components/book/FavoritesProvider.tsx)에서 찜한 시점의 도서 정보를 저장합니다. 표지의 하트 버튼과 찜 화면은 `useFavorites()`로 같은 목록을 읽습니다. [usePersistentList](./src/hooks/usePersistentList.ts)가 검색 기록과 찜 목록을 `localStorage`에 저장하고 같은 출처의 다른 탭과 동기화합니다. 저장에 실패하면 현재 탭에서만 유지된다고 안내합니다.

## 성능 최적화 및 측정 결과

[LoadMore](./src/components/common/LoadMore/LoadMore.tsx)는 `IntersectionObserver`로 목록 끝이 화면 아래 160px 이내에 들어오면 다음 10권을 불러옵니다. 요청 중이거나 다음 페이지 조회가 실패하면 자동 로딩을 멈춥니다. 찜 목록에서는 서버 요청 없이 저장해 둔 책을 10권씩 추가로 보여 줍니다.

### 도서 500권의 초기 렌더링 비교

[측정 코드](./tests/BookList.measure.test.tsx)에서는 두 방식 모두 `BookList`에 같은 도서 500권을 한 번에 전달했습니다. 이렇게 하면 10권씩 추가로 불러오는 과정과 분리해 가상화가 초기 렌더링 비용에 미치는 영향을 확인할 수 있습니다.

```sh
npm run measure:list
```

| 측정 항목 | 전체 목록 | 가상화 적용 |
| --- | ---: | ---: |
| 렌더링한 도서 행 | 500개 | 13개 |
| 초기 렌더링 시간 | 74.19 ms | 4.61 ms |
| 추가 힙 사용량 | 43.90 MiB | 1.25 MiB |

macOS(Apple M5), Node.js 22.14.0, jsdom 환경에서 행 높이를 100px로 고정하고 한 번 예열한 뒤 5회 측정했습니다. 시간과 추가 힙 사용량은 중앙값입니다. 네트워크 요청, 실제 브라우저의 레이아웃 계산과 화면 그리기, 스크롤 중의 성능은 측정 범위에서 제외했습니다.

## 테스트 및 검증 방법

### 동작 확인 시나리오

[API 키 없이 실행](#api-키-없이-실행)한 테스트 화면에서 확인할 수 있습니다. 가격 비교는 첫 번째 책이 찜 목록에 없는 상태에서 시작하세요.

| 확인할 기능 | 조작과 기대 결과 |
| --- | --- |
| 가상 스크롤 | `대량검증`을 검색하고 여러 페이지를 내려도 총 500건이 유지됩니다. 개발자 도구에서 `li[data-index]`를 확인하면 스크롤에 따라 렌더링되는 도서 번호가 바뀝니다. |
| 상세보기 위치 보정 | `대량검증`에서 한 권을 펼친 뒤 그 아래 책의 상세보기를 누릅니다. 위쪽 책이 접혀도 방금 선택한 행의 위쪽 경계는 같은 위치에 남습니다. |
| 목록과 상세보기 | `검증`을 검색하면 총 12건 중 첫 10권을 불러옵니다. 책 소개를 펼친 채 다음 페이지를 불러와도 상세보기는 유지됩니다. 구매 링크는 새 탭에서 열립니다. |
| 무한 스크롤 | `검증` 결과 끝까지 내리면 11·12번이 이어집니다. 두 페이지에 공통으로 포함된 10번은 한 번만 표시됩니다. |
| 찜 가격 보존 | `검증`의 첫 책을 찜한 뒤 `바뀐 가격`을 검색합니다. 검색 결과는 9,000원이고, 찜 목록에서 새로고침하면 처음 저장한 13,300원이 표시됩니다. |
| 조건 전환과 초기화 | 출판사로 `문학동네`를 검색하면 일반 입력이 비워집니다. 빈 검색어로 Enter를 누르면 결과와 조건이 초기화되고 기록과 찜은 남습니다. |
| 검색 기록 | 최근 기록을 클릭하면 같은 조건으로 다시 검색합니다. Esc로 기록을 닫으면 입력한 글자가 유지됩니다. |
| 빈 결과와 첫 요청 실패 | `없음`은 총 0건을 표시합니다. `실패`는 건수를 숨기고 오류와 ‘다시 시도’ 버튼을 표시합니다. |
| 다음 페이지 실패 | `다음실패`를 검색하고 목록 끝까지 내리면 기존 10권이 유지됩니다. ‘추가 도서 다시 불러오기’는 실패한 페이지만 다시 요청합니다. |

고정된 오류 응답은 재시도해도 계속 실패합니다. 재시도 후 성공하는 경우는 [화면 테스트](./tests/App.test.tsx)에서 첫 요청과 다음 요청의 응답을 다르게 설정해 검증합니다.

### 검사 명령

| 명령 | 확인 내용 |
| --- | --- |
| `npm test` | 서버 테스트와 화면 테스트를 순서대로 실행 |
| `npm run test:api` | [서버 테스트](./tests/books-api.test.mjs)로 인증 헤더, 검색 조건, 페이지 한도, 오류 응답 검증 |
| `npm run test:ui` | 검색, 취소, 무한 스크롤, 찜, 검색 기록과 오류 복구 검증 |
| `npm run lint` | ESLint와 React 훅 규칙 검사 |
| `npm run format:check` | Prettier 서식 검사. `npm run format`으로 적용 |
| `npm run typecheck` | TypeScript 타입과 미사용 선언 검사 |
| `npm run build` | 타입 검사 후 프로덕션 빌드 |
| `npm run preview` | 빌드 결과를 로컬 서버에서 미리보기 |

## 구현 시 고려한 사항

- **총건수와 조회 범위** — 검색 결과 수는 카카오의 전체 건수를 표시하고, 목록은 한 번에 10권씩 최대 50페이지까지 조회합니다. `pageable_count`가 더 작으면 그 범위까지만 요청합니다. 총건수가 조회 한도를 넘으면 목록 끝에 안내를 표시합니다.
- **화면 크기와 표지 비율** — 데스크톱 목록의 최대 너비는 960px입니다. 530px 이하에서는 저자명과 구매·상세보기 버튼을 제목 아래로 옮깁니다. 표지는 `object-fit: contain`으로 원본 비율을 유지합니다.
- **디자인** — Figma 공개 화면에서 확인한 색상을 [CSS 변수](./src/styles/variables.css)로 정의하고 [전역 스타일](./src/styles/global.css)에 Noto Sans KR 가변 글꼴을 지정했습니다. 원본 에셋 접근이 제한되어 검색·찜 아이콘과 빈 목록 그림은 [인라인 SVG](./src/components/common/Icons/Icons.tsx)로 직접 구현했습니다.
- **목록 탐색** — 키보드로 이동하거나 자동 감지를 지원하지 않는 환경에서는 ‘더 보기’ 버튼을 사용할 수 있습니다. 500px 이상 스크롤하면 ‘맨 위로 이동’ 버튼이 나타납니다.
- **실행 환경** — Vite 개발 서버와 미리보기 서버는 모두 `/api/books`를 제공합니다. 정적 파일만 배포하는 경우 같은 경로에 API 서버를 별도로 연결해야 합니다.

## 참고 자료

- [프론트 사전과제 원문](https://short-freckle-851.notion.site/42aed36c39ba467abf56728bb822dcdd)
- [CERTICOS BOOKS 화면 설계](https://www.figma.com/design/VHM0w7IBWLaaCJp0l9Mkff/certicos-Books?node-id=18-608)
- [Figma 스타일 가이드](https://www.figma.com/design/VHM0w7IBWLaaCJp0l9Mkff/certicos-Books?node-id=753-96)
- [카카오 Daum 책 검색 REST API](https://developers.kakao.com/docs/ko/daum-search/dev-guide#search-book)
