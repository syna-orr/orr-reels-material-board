const STORAGE_KEY = "orr-reels-material-board-state-v1";
const grid = document.querySelector("#materialGrid");
const emptyState = document.querySelector("#emptyState");
const errorState = document.querySelector("#errorState");
const resultCount = document.querySelector("#resultCount");
const boardMeta = document.querySelector("#boardMeta");
const searchInput = document.querySelector("#searchInput");
const dateFilter = document.querySelector("#dateFilter");
const categoryFilter = document.querySelector("#categoryFilter");
const statusFilter = document.querySelector("#statusFilter");

let materials = [];

function loadLocalState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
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

function uniqueValues(key) {
  return [...new Set(materials.map((item) => item[key]).filter(Boolean))].sort().reverse();
}

function fillFilter(select, values) {
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
}

function currentStatus(material, localState) {
  return localState[materialKey(material)]?.status || material.status || "새 소재";
}

function currentMemo(material, localState) {
  return localState[materialKey(material)]?.memo ?? material.memo ?? "";
}

function searchableText(material) {
  return [
    material.title,
    material.category,
    material.hook,
    material.principle,
    material.orrAngle,
    material.firstScene,
    material.sourceLabel,
    material.evidenceNote,
    material.saveCriteria
  ].join(" ").toLocaleLowerCase("ko-KR");
}

function detailSection(title, body, className = "") {
  if (!body) return "";
  return `<section class="${className}"><h3>${escapeHtml(title)}</h3><p>${escapeHtml(body)}</p></section>`;
}

function render() {
  const localState = loadLocalState();
  const query = searchInput.value.trim().toLocaleLowerCase("ko-KR");
  const filtered = materials.filter((material) => {
    if (dateFilter.value && material.batchDate !== dateFilter.value) return false;
    if (categoryFilter.value && material.category !== categoryFilter.value) return false;
    if (statusFilter.value && currentStatus(material, localState) !== statusFilter.value) return false;
    if (query && !searchableText(material).includes(query)) return false;
    return true;
  });

  resultCount.textContent = `전체 ${materials.length}개 중 ${filtered.length}개 표시`;
  emptyState.hidden = filtered.length !== 0;
  grid.innerHTML = filtered.map((material) => {
    const key = materialKey(material);
    const status = currentStatus(material, localState);
    const memo = currentMemo(material, localState);
    const statuses = ["새 소재", "찜", "보류", "제외"]
      .map((value) => `<option ${value === status ? "selected" : ""}>${value}</option>`)
      .join("");

    return `
      <article class="card" data-key="${escapeHtml(key)}">
        <div class="card-top">
          <span class="pill">${escapeHtml(material.category)}</span>
          <span class="date">${escapeHtml(material.batchDate)}</span>
          <span class="reaction">${escapeHtml(material.reactionNote)}</span>
        </div>
        <h2>${escapeHtml(material.title)}</h2>
        <p class="hook">${escapeHtml(material.hook)}</p>
        <p class="principle"><strong>핵심 원리</strong><br>${escapeHtml(material.principle)}</p>
        <p class="source">
          <strong>출처</strong><br>
          ${escapeHtml(material.sourceLabel)}<br>
          <a href="${escapeHtml(material.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(material.sourceUrl)}</a>
        </p>
        <details>
          <summary>상세 보기</summary>
          <div class="detail">
            ${detailSection("왜 반응했는가", material.whyItWorks)}
            ${detailSection("오르르식으로 바꿀 각도", material.orrAngle)}
            ${detailSection("첫 2초 화면", material.firstScene)}
            ${detailSection("하나씩 바꾸는 변화 단계", material.changeSteps)}
            ${detailSection("저장 기준", material.saveCriteria)}
            ${detailSection("근거", material.evidenceNote)}
            ${detailSection("주의", material.caution, "caution")}
          </div>
        </details>
        <div class="actions">
          <label>상태
            <select class="status-select" aria-label="${escapeHtml(material.title)} 상태">${statuses}</select>
          </label>
          <label>메모
            <textarea class="memo-input" placeholder="이 브라우저에만 저장됩니다">${escapeHtml(memo)}</textarea>
          </label>
        </div>
      </article>`;
  }).join("");

  grid.querySelectorAll(".card").forEach((card) => {
    const key = card.dataset.key;
    card.querySelector(".status-select").addEventListener("change", (event) => {
      const state = loadLocalState();
      state[key] = { ...state[key], status: event.target.value };
      saveLocalState(state);
      if (statusFilter.value) render();
    });
    card.querySelector(".memo-input").addEventListener("input", (event) => {
      const state = loadLocalState();
      state[key] = { ...state[key], memo: event.target.value };
      saveLocalState(state);
    });
  });
}

async function init() {
  try {
    const response = await fetch("data/materials.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    materials = Array.isArray(data.materials) ? data.materials : [];
    boardMeta.textContent = `${data.exportedAt || ""} 스냅샷 · 소재 ${materials.length}개`;
    fillFilter(dateFilter, uniqueValues("batchDate"));
    fillFilter(categoryFilter, uniqueValues("category"));
    render();
  } catch (error) {
    console.error(error);
    boardMeta.textContent = "데이터를 불러오지 못했습니다.";
    errorState.hidden = false;
    resultCount.textContent = "";
  }
}

[searchInput, dateFilter, categoryFilter, statusFilter].forEach((element) => {
  element.addEventListener("input", render);
  element.addEventListener("change", render);
});

init();
