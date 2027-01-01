const STORAGE_KEY = "orr-reels-material-board-state-v2";
const LEGACY_STORAGE_KEY = "orr-reels-material-board-state-v1";
const STATUSES = ["새 소재", "제작 중", "올림", "보류", "제외"];
const PAGE_DATE_GROUPS = 7;

const searchInput = document.querySelector("#searchInput");
const categoryFilters = document.querySelector("#categoryFilters");
const sourceFilters = document.querySelector("#sourceFilters");
const statusFilters = document.querySelector("#statusFilters");
const dateFilter = document.querySelector("#dateFilter");
const statusSummary = document.querySelector("#statusSummary");
const resultCount = document.querySelector("#resultCount");
const groupsEl = document.querySelector("#materialGroups");
const moreButton = document.querySelector("#moreButton");
const emptyState = document.querySelector("#emptyState");
const errorState = document.querySelector("#errorState");

let materials = [];
let activeCategory = "";
let activeSource = "";
let activeStatus = "";
let visibleDateGroups = PAGE_DATE_GROUPS;
const openKeys = new Set();

function normalizeStatus(status) {
  if (status === "찜") return "제작 중";
  return STATUSES.includes(status) ? status : "새 소재";
}

function loadLocalState() {
  try {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (current) return current;
    const legacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY)) || {};
    Object.values(legacy).forEach((item) => {
      if (item?.status) item.status = normalizeStatus(item.status);
    });
    return legacy;
  } catch {
    return {};
  }
}

function saveLocalState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function materialKey(material) {
  return `${material.batchDate}|${material.sourceUrl}|${material.title}`;
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function sourceType(material) {
  if (material.materialType) return material.materialType;
  return String(material.sourceUrl || "").includes("instagram.com") ? "레퍼런스" : "연구·과정";
}

function referenceInfo(material) {
  const url = material.referenceUrl || (String(material.sourceUrl || "").includes("instagram.com") ? material.sourceUrl : "");
  const label = material.referenceLabel || (url ? material.sourceLabel : "");
  return { url, label, summary: material.referenceSummary || "" };
}

function evidenceInfo(material) {
  const url = material.evidenceUrl || (String(material.sourceUrl || "").includes("instagram.com") ? "" : material.sourceUrl || "");
  const label = material.evidenceLabel || (url ? material.sourceLabel : "");
  return { url, label };
}

function currentStatus(material, localState) {
  return normalizeStatus(localState[materialKey(material)]?.status || material.status);
}

function currentMemo(material, localState) {
  return localState[materialKey(material)]?.memo ?? material.memo ?? "";
}

function uniqueValues(values) {
  return [...new Set(values.filter(Boolean))];
}

function renderPills(container, values, activeValue, onSelect) {
  const allValues = ["", ...values];
  container.innerHTML = allValues.map((value) => `
    <button type="button" class="filter-pill ${value === activeValue ? "active" : ""}" data-value="${escapeHtml(value)}">
      ${escapeHtml(value || "전체")}
    </button>`).join("");
  container.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      onSelect(button.dataset.value);
      visibleDateGroups = PAGE_DATE_GROUPS;
      render();
    });
  });
}

function searchableText(material) {
  return [
    material.title, material.category, material.hook, material.principle,
    material.whyItWorks, material.orrAngle, material.firstScene,
    material.changeSteps, material.saveCriteria, material.evidenceNote,
    material.caution, material.sourceLabel, material.reactionNote,
    material.materialType, material.referenceLabel, material.referenceSummary,
    material.evidenceLabel
  ].join(" ").toLocaleLowerCase("ko-KR");
}

function formatDateHeading(dateText) {
  const date = new Date(`${dateText}T00:00:00+09:00`);
  if (Number.isNaN(date.getTime())) return dateText;
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "long"
  }).format(date);
}

function detailSection(title, body, options = {}) {
  if (!body) return "";
  const bodyHtml = options.hook
    ? `<div class="hook-box">${escapeHtml(body)}</div>`
    : `<p>${escapeHtml(body)}</p>`;
  const copyButton = options.copy
    ? `<button type="button" class="small-copy" data-copy-text="${escapeHtml(body)}">복사</button>`
    : "";
  return `
    <section class="detail-section">
      <div class="detail-head"><h3>${escapeHtml(title)}</h3>${copyButton}</div>
      ${bodyHtml}
    </section>`;
}

function materialText(material) {
  const reference = referenceInfo(material);
  const evidence = evidenceInfo(material);
  return [
    `[${material.category}] ${material.title}`,
    `소재 종류: ${sourceType(material)}`,
    "",
    `후킹: ${material.hook}`,
    "",
    `핵심 원리: ${material.principle}`,
    "",
    `왜 반응했는가: ${material.whyItWorks}`,
    "",
    `오르르식으로 바꿀 각도: ${material.orrAngle}`,
    "",
    `첫 2초 화면: ${material.firstScene}`,
    "",
    `변화 단계:\n${material.changeSteps}`,
    "",
    `저장 기준: ${material.saveCriteria}`,
    "",
    `근거: ${material.evidenceNote}`,
    "",
    `주의: ${material.caution}`,
    "",
    reference.url
      ? `레퍼런스 릴스: ${reference.label} ${reference.url}`
      : "레퍼런스 릴스: 없음",
    `원본 내용 요약: ${reference.summary || "없음"}`,
    `확인된 반응: ${material.reactionNote || "확인된 반응 없음"}`,
    evidence.url
      ? `근거 출처: ${evidence.label} ${evidence.url}`
      : "근거 출처: 없음"
  ].join("\n");
}

function researchRequestText(material) {
  return `아래 릴스 소재를 깊이 조사하고, 실제 제작할 수 있는 원고까지 작성해줘.

소재에 적힌 근거와 숫자를 그대로 믿지 말고, 인터넷에서 원본 자료를 다시 확인해줘. 과장되거나 잘못 연결된 주장이 있으면 수정하고, 근거가 약하면 솔직하게 말해줘.

## 소재 카드 읽는 법 (중요)

아래 소재 카드는 원본 게시물이나 연구의 전사가 아니다. 소재보드가 원본을 바탕으로 만든 제작 제안이 섞여 있다.

- ‘레퍼런스 릴스’, ‘원본 내용 요약’, ‘확인된 반응’, ‘근거 출처’는 원본에서 다시 확인해야 할 정보다.
- ‘레퍼런스 릴스: 없음’이면 원본 릴스가 없는 연구·과정 소재다. 없는 원본 릴스나 반응을 지어내지 마라.
- ‘제목’, ‘후킹’, ‘핵심 원리’, ‘왜 반응했는가’, ‘오르르식으로 바꿀 각도’, ‘첫 2초 화면’, ‘변화 단계’, ‘저장 기준’은 보드가 만든 제작 제안·예시·해석이다.
- 카드 속 음식, 상품, 인물, 가격, 장면 같은 구체적인 예시는 원본에 있었다고 가정하지 마라. 원본 확인 전까지 실제 사례가 아니다.
- 보드가 만든 예시는 원본을 베낀 내용이 아니므로, 표절을 피하려고 억지로 버릴 필요는 없다. 더 좋은 장면이 있으면 수정하거나 교체해도 된다.
- 원본 사실과 카드 예시가 다르면, 원본 사실은 원본대로 적고 카드 예시는 ‘제작용 예시’라고 구분해라.

## 조사 기준

1. 원본 연구와 자료를 우선 확인해줘.
   - 연구자, 발표 연도, 연구 대상, 방법, 실제 결과를 확인해줘.
   - 숫자가 있다면 무엇을 측정한 숫자인지 정확히 적어줘.
   - 실험, 관찰, 설문, 모델, 책 속 시연, 개인 사례를 구분해줘.

2. 반대 근거나 한계도 찾아줘.
   - 효과가 나타나지 않거나 약해지는 조건
   - 다른 설명이 가능한 부분
   - 한국 시청자에게 그대로 적용하기 어려운 부분

3. 사실과 해석을 분리해줘.
   - 연구가 직접 증명한 것
   - 메뉴·서비스·홈페이지에 적용한 해석
   - 검증되지 않아 빼야 할 주장

4. 원고에 써도 되는 문장과 쓰면 안 되는 문장을 구분해줘.

## 원고 기준

- 길이는 35~45초
- 첫 2초에 시청자가 멈추고 스스로 판단할 이유가 있어야 함
- 심리학 용어나 개념 이름부터 설명하지 말 것
- 익숙한 구매·선택 장면으로 시작할 것
- 외국 사례와 숫자는 한국인이 이해하기 쉬운 장면으로 바꿀 것
- 없는 재료·과정·성과를 지어내라고 권하지 말 것
- 판매나 전환이 보장되는 것처럼 말하지 말 것
- 마지막은 사업자가 자기 메뉴·서비스·홈페이지에서 확인할 수 있는 기준으로 끝낼 것
- 댓글 유도 문구는 쓰지 말 것

## 출력 형식

### 1. 한 줄 결론
이 소재를 어떤 각도로 써야 하는지 정리해줘.

### 2. 원본 근거 확인
- 연구·자료 이름
- 연구자 또는 기관
- 발표 연도
- 연구 방법과 대상
- 실제 결과
- 사용할 수 있는 범위
- 사용할 수 없는 범위
- 원본 링크

### 3. 사실과 해석
- 사실:
- 해석:
- 빼야 할 과장:

### 4. 써도 되는 문장 / 쓰면 안 되는 문장
각 문장과 이유를 적어줘.

### 5. 첫 2초 장면
- 화면에 보이는 것
- 인물의 행동
- 화면 자막
- 시청자가 멈추는 이유
- 시청자가 스스로 판단하게 되는 질문

### 6. 장면 구성
- 0~2초:
- 2~6초:
- 6~15초:
- 15~25초:
- 25~35초:
- 35~45초:

각 장면마다 화면, 자막, 내레이션을 적어줘.

### 7. 최종 원고
바로 녹음하거나 AI 음성으로 만들 수 있는 완성 원고로 작성해줘.

### 8. 캡션 초안
첫 줄 후킹, 핵심 설명, 근거와 한계, 저장 기준, 출처를 포함해줘.

### 9. 제작 메모
- 필요한 이미지와 화면
- AI 영상 생성 시 주의할 점
- 편집에서 따로 얹어야 할 글자와 숫자
- 제작 난이도
- 조회수, 저장, 사업자 공감, 문의 전환 가능성

마지막에 이 소재를 “제작 추천 / 각도 수정 후 제작 / 보류” 중 하나로 판정해줘.

---

## 조사할 소재 (보드 제작 제안 포함)

${materialText(material)}`;
}

async function copyText(text, button) {
  const original = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "복사됨";
  } catch {
    button.textContent = "복사 실패";
  }
  window.setTimeout(() => { button.textContent = original; }, 1400);
}

function cardHtml(material, index, localState) {
  const key = materialKey(material);
  const status = currentStatus(material, localState);
  const memo = currentMemo(material, localState);
  const source = sourceType(material);
  const categoryClass = ["가격·신뢰", "브랜드 인상", "AI 시대"].includes(material.category) ? "alt" : "";
  const statusOptions = STATUSES.map((value) =>
    `<option ${value === status ? "selected" : ""}>${value}</option>`).join("");

  return `
    <article class="card ${openKeys.has(key) ? "open" : ""}" data-key="${escapeHtml(key)}">
      <div class="card-main">
        <button type="button" class="card-toggle" aria-expanded="${openKeys.has(key)}">
          <span class="number-badge">${String(index + 1).padStart(2, "0")}</span>
          <span>
            <span class="card-title">${escapeHtml(material.title)}</span>
            <span class="tag-row">
              <span class="tag category ${categoryClass}">${escapeHtml(material.category)}</span>
              <span class="tag">${source}</span>
              ${material.reactionNote ? `<span class="reaction">${escapeHtml(material.reactionNote)}</span>` : ""}
            </span>
          </span>
        </button>
        <select class="status-select" data-status="${status}" aria-label="${escapeHtml(material.title)} 상태">
          ${statusOptions}
        </select>
      </div>
      <div class="card-detail">
        <div class="copy-actions">
          <button type="button" class="copy-button primary research-copy">클로드에게 자세히 요청 복사</button>
          <button type="button" class="copy-button material-copy">소재 내용만 복사</button>
        </div>
        ${detailSection("후킹", material.hook, { hook: true, copy: true })}
        ${detailSection("핵심 원리", material.principle)}
        ${detailSection("왜 반응했는가", material.whyItWorks)}
        ${detailSection("오르르식으로 바꿀 각도", material.orrAngle)}
        ${detailSection("첫 2초 화면", material.firstScene)}
        ${detailSection("하나씩 바꾸는 변화 단계", material.changeSteps)}
        ${detailSection("저장 기준", material.saveCriteria)}
        ${detailSection("근거", material.evidenceNote)}
        ${detailSection("주의", material.caution)}
        <section class="detail-section">
          <h3>레퍼런스 릴스</h3>
          ${referenceInfo(material).url ? `<p>${escapeHtml(referenceInfo(material).label)}<br>
            <a class="source-link" href="${escapeHtml(referenceInfo(material).url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(referenceInfo(material).url)}</a>
          </p>` : "<p>레퍼런스 릴스 없음</p>"}
        </section>
        ${detailSection("원본 내용 요약", referenceInfo(material).summary)}
        ${detailSection("확인된 반응", material.reactionNote)}
        <section class="detail-section">
          <h3>근거 출처</h3>
          ${evidenceInfo(material).url ? `<p>${escapeHtml(evidenceInfo(material).label)}<br>
            <a class="source-link" href="${escapeHtml(evidenceInfo(material).url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(evidenceInfo(material).url)}</a>
          </p>` : "<p>근거 출처 없음</p>"}
        </section>
        <section class="detail-section">
          <h3>메모</h3>
          <textarea class="memo-input" placeholder="메모를 입력하세요">${escapeHtml(memo)}</textarea>
        </section>
      </div>
    </article>`;
}

function renderSummary(localState) {
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  materials.forEach((material) => { counts[currentStatus(material, localState)] += 1; });
  statusSummary.innerHTML = STATUSES.map((status) =>
    `<span class="summary-chip">${status} <strong>${counts[status]}</strong></span>`).join("");
}

function render() {
  const localState = loadLocalState();
  const query = searchInput.value.trim().toLocaleLowerCase("ko-KR");
  const filtered = materials.filter((material) => {
    if (activeCategory && material.category !== activeCategory) return false;
    if (activeSource && sourceType(material) !== activeSource) return false;
    if (activeStatus && currentStatus(material, localState) !== activeStatus) return false;
    if (dateFilter.value && material.batchDate !== dateFilter.value) return false;
    if (query && !searchableText(material).includes(query)) return false;
    return true;
  });

  renderSummary(localState);
  renderPills(categoryFilters, uniqueValues(materials.map((item) => item.category)), activeCategory, (value) => { activeCategory = value; });
  renderPills(sourceFilters, ["레퍼런스", "연구·과정"], activeSource, (value) => { activeSource = value; });
  renderPills(statusFilters, STATUSES, activeStatus, (value) => { activeStatus = value; });

  const grouped = new Map();
  filtered.forEach((material) => {
    if (!grouped.has(material.batchDate)) grouped.set(material.batchDate, []);
    grouped.get(material.batchDate).push(material);
  });
  const dates = [...grouped.keys()].sort().reverse();
  const visibleDates = dates.slice(0, visibleDateGroups);

  resultCount.textContent = `전체 ${materials.length}개 중 ${filtered.length}개 표시`;
  emptyState.hidden = filtered.length !== 0;
  groupsEl.innerHTML = visibleDates.map((date) => `
    <section class="date-group">
      <div class="date-head">
        <h2>${escapeHtml(formatDateHeading(date))}</h2>
        <span>${escapeHtml(date)} · ${grouped.get(date).length}개</span>
      </div>
      <div class="card-list">
        ${grouped.get(date).map((material, index) => cardHtml(material, index, localState)).join("")}
      </div>
    </section>`).join("");

  const remainingDates = dates.length - visibleDates.length;
  moreButton.hidden = remainingDates <= 0;
  moreButton.textContent = `이전 소재 더 보기 (${remainingDates}일 더 있음)`;

  groupsEl.querySelectorAll(".card").forEach((card) => {
    const key = card.dataset.key;
    const material = materials.find((item) => materialKey(item) === key);
    card.querySelector(".card-toggle").addEventListener("click", () => {
      if (openKeys.has(key)) openKeys.delete(key); else openKeys.add(key);
      render();
    });
    card.querySelector(".status-select").addEventListener("change", (event) => {
      const state = loadLocalState();
      state[key] = { ...state[key], status: event.target.value };
      saveLocalState(state);
      render();
    });
    card.querySelector(".memo-input").addEventListener("input", (event) => {
      const state = loadLocalState();
      state[key] = { ...state[key], memo: event.target.value };
      saveLocalState(state);
    });
    card.querySelector(".research-copy").addEventListener("click", (event) => {
      copyText(researchRequestText(material), event.currentTarget);
    });
    card.querySelector(".material-copy").addEventListener("click", (event) => {
      copyText(materialText(material), event.currentTarget);
    });
    card.querySelectorAll("[data-copy-text]").forEach((button) => {
      button.addEventListener("click", () => copyText(button.dataset.copyText, button));
    });
  });
}

async function init() {
  try {
    const response = await fetch("data/materials.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    materials = Array.isArray(data.materials) ? data.materials : [];
    const dates = uniqueValues(materials.map((item) => item.batchDate)).sort().reverse();
    dates.forEach((date) => {
      const option = document.createElement("option");
      option.value = date;
      option.textContent = date;
      dateFilter.append(option);
    });
    render();
  } catch (error) {
    console.error(error);
    errorState.hidden = false;
    resultCount.textContent = "";
  }
}

searchInput.addEventListener("input", () => {
  visibleDateGroups = PAGE_DATE_GROUPS;
  render();
});
dateFilter.addEventListener("change", () => {
  visibleDateGroups = PAGE_DATE_GROUPS;
  render();
});
moreButton.addEventListener("click", () => {
  visibleDateGroups += PAGE_DATE_GROUPS;
  render();
});

init();
