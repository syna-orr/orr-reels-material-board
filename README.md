# 릴스 소재 벤치마킹 보드

`@orr.design_` 릴스 소재를 벤치마킹하기 위한 정적 웹앱입니다. GitHub Pages에서도 그대로 열 수 있습니다.

## 중요한 구분

- 매일 새 소재를 수집하는 자동 업데이트는 **Muse의 소재보드**에서 일어납니다.
- 이 GitHub 정적 버전의 `data/materials.json`은 매일 Muse 보드에서 GitHub로 동기화되는 스냅샷입니다.
- 따라서 Muse 보드에 새 소재가 쌓이면 매일 동기화 시점에 이 저장소의 데이터에도 반영됩니다.

## 기능

- 날짜별로 쌓이는 1열 소재 카드 목록
- 분야·출처·상태 알약 필터와 날짜 필터
- 제목·근거·후킹·원고 검색
- 카드를 눌러 상세 펼치기
- 조사 요청과 소재 내용 복사
  - 훅
  - 핵심 원리
  - 왜 반응했는가
  - 오르르식으로 바꿀 각도
  - 첫 2초 화면
  - 하나씩 바꾸는 변화 단계
  - 저장 기준
  - 근거와 주의
  - 벤치마킹 출처 링크와 확인된 반응
- 새 소재·제작 중·올림·보류·제외 상태와 메모를 브라우저 `localStorage`에 저장

상태와 메모는 서버나 GitHub에 저장되지 않고, 현재 브라우저에만 남습니다.

## 파일 구성

```text
.
├── index.html
├── styles.css
├── app.js
├── data/
│   └── materials.json
└── README.md
```

## 로컬 실행

JSON 파일을 불러오므로 `index.html`을 파일로 직접 열기보다 간단한 웹 서버를 사용하는 편이 안전합니다.

```bash
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000`을 엽니다.

## GitHub Pages

저장소에 이 폴더의 파일들을 올린 뒤 GitHub 저장소의 **Settings → Pages**에서 배포 브랜치와 루트 폴더를 선택하면 됩니다.

## 데이터 형식

`data/materials.json`의 `materials` 배열에 소재 객체를 추가하면 보드에 표시됩니다. 주요 필드는 다음과 같습니다.

- `batchDate`: 수집 날짜
- `category`: 카테고리
- `title`: 소재 제목
- `hook`: 첫 문장 훅
- `principle`: 핵심 원리
- `whyItWorks`: 벤치마킹 게시물이 반응한 이유
- `orrAngle`: 오르르식으로 바꿀 각도
- `firstScene`: 첫 2초 화면
- `changeSteps`: 하나씩 바꾸는 변화 단계
- `saveCriteria`: 저장 기준
- `evidenceNote`: 근거와 해석 구분
- `caution`: 과장·복제 주의
- `sourceLabel`, `sourceUrl`: 출처
- `reactionNote`: 확인된 반응
- `status`, `memo`: 초기 상태와 메모

개인정보, 토큰, 내부 식별자는 데이터에 포함하지 않습니다.
