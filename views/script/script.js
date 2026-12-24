async function checkUpdates() {
  try {
    const response = await fetch("/check-updates");
    const data = await response.json();

    if (data.isUpdated) {
      console.log("Data updated. Reloading page...");
      location.reload(); // 페이지 새로고침
    }
  } catch (error) {
    console.error("Error checking updates:", error);
  }
}

// 60초마다 확인
setInterval(checkUpdates, 60000);

const trList = document.querySelectorAll("tbody#bookList tr");
let currentMap = null;
let previousClickedRow = null;
let selectedGenre = "전체";
let selectedBookcase = "전체";
let selectedInitial = "전체";
const mapDialog = document.querySelector("#mapDialog");
const mapDialogTitle = document.querySelector("#mapDialogTitle");
const bookcaseMap = document.querySelector("#bookcaseMap");
const closeMapDialog = document.querySelector("#closeMapDialog");

const initialFilters = Array.from(document.querySelectorAll(".initial-filter"));
const initialFilterByCodePoint = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];
const normalizedInitials = {
  "ㄲ": "ㄱ",
  "ㄸ": "ㄷ",
  "ㅃ": "ㅂ",
  "ㅆ": "ㅅ",
  "ㅉ": "ㅈ",
};

function getTitleInitial(title) {
  const firstCharacter = title.trimStart().charAt(0);
  const codePoint = firstCharacter.codePointAt(0);

  if (codePoint >= 0xac00 && codePoint <= 0xd7a3) {
    const initial = initialFilterByCodePoint[Math.floor((codePoint - 0xac00) / 588)];
    return normalizedInitials[initial] || initial;
  }

  if (/^[a-z]$/i.test(firstCharacter)) {
    return "A-Z";
  }

  return "기타";
}

function removeMap() {
  if (mapDialog.open) {
    mapDialog.close();
  }
  if (currentMap) {
    currentMap.removeAttribute("data");
    currentMap = null;
  }
  if (previousClickedRow) {
    previousClickedRow.classList.remove("active-row");
    previousClickedRow = null;
  }
}

for (let i = 0; i < trList.length; i++) {
  trList[i].addEventListener("click", function () {
    const bookcaseNum = parseInt(trList[i].getElementsByClassName("bookcase-num")[0].textContent, 10);

    if (isNaN(bookcaseNum)) {
      removeMap();
      return;
    }

    // 이미지 토글
    if (this === previousClickedRow) {
      removeMap();
      return;
    }

    removeMap();

    mapDialogTitle.textContent = `책장 ${bookcaseNum}번 위치`;
    bookcaseMap.data = `map?num=${bookcaseNum}`;
    this.classList.add("active-row");

    currentMap = bookcaseMap;
    previousClickedRow = this;
    mapDialog.showModal();
  });
}

closeMapDialog.addEventListener("click", removeMap);
mapDialog.addEventListener("click", (event) => {
  if (event.target === mapDialog) {
    removeMap();
  }
});
mapDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  removeMap();
});

// 검색 필터링
function applyFilters() {
  removeMap();
  const bookList = document.querySelectorAll("#bookList > tr");
  const searchInputEl = document.querySelector("#searchInput");
  const clearBtn = document.querySelector("#clearSearchBtn");
  const rawKeyword = searchInputEl.value;
  const searchKeyword = rawKeyword.toLowerCase().replace(/\s+/g, "");

  if (clearBtn) {
    clearBtn.classList.toggle("hide", rawKeyword.length === 0);
  }

  const matchingBooks = [];

  bookList.forEach((book) => {
    const bookGenre = book.querySelector(".genre-name").textContent.trim();
    const bookcaseNum = book.querySelector(".bookcase-num").textContent.trim();

    const genreMatch = selectedGenre === "전체" || selectedGenre === bookGenre;
    const bookcaseMatch = selectedBookcase === "전체" || selectedBookcase === bookcaseNum;
    const titleElement = book.querySelector("td:nth-child(2)");
    const title = titleElement.textContent.toLowerCase().replace(/\s+/g, "");
    const keywordMatch = title.includes(searchKeyword);

    if (genreMatch && bookcaseMatch && keywordMatch) {
      matchingBooks.push({ book, initial: getTitleInitial(titleElement.textContent) });
    } else {
      book.style.display = "none";
    }
  });

  const initialCounts = new Map(initialFilters.map((button) => [button.dataset.initial, 0]));
  matchingBooks.forEach(({ initial }) => {
    initialCounts.set(initial, initialCounts.get(initial) + 1);
  });

  if (selectedInitial !== "전체" && initialCounts.get(selectedInitial) === 0) {
    selectedInitial = "전체";
  }

  initialFilters.forEach((button) => {
    const initial = button.dataset.initial;
    const count = initial === "전체" ? matchingBooks.length : initialCounts.get(initial);
    button.disabled = initial !== "전체" && count === 0;
    button.title = `${initial} ${count}건`;
    button.classList.toggle("active", selectedInitial === initial);
  });

  const filteredBooks = [];
  matchingBooks.forEach(({ book, initial }) => {
    if (selectedInitial === "전체" || selectedInitial === initial) {
      filteredBooks.push(book);
    } else {
      book.style.display = "none";
    }
  });

  const resultCountEl = document.querySelector("#resultCount");
  if (resultCountEl) {
    resultCountEl.textContent = filteredBooks.length;
  }

  const emptyStateEl = document.querySelector("#emptyState");
  if (emptyStateEl) {
    emptyStateEl.classList.toggle("hide", filteredBooks.length > 0);
  }

  if (filteredBooks.length === 1) {
    filteredBooks[0].click();
  }

  // 홀수번째 책과 짝수번째 책에 다른 스타일을 적용한다.
  filteredBooks.forEach((book, index) => {
    if (index % 2 === 0) {
      book.classList.remove("odd");
      book.classList.add("even");
    } else {
      book.classList.remove("even");
      book.classList.add("odd");
    }
    book.style.display = "table-row";
  });

  if (typeof updateTableScrollbar === "function") {
    updateTableScrollbar();
  }
}

// 투명 오버레이 스크롤바
const tableWrapEl = document.querySelector(".table-wrap");
const tableTheadEl = document.querySelector(".book-table thead");
const tableScrollbar = document.getElementById("tableScrollbar");
const tableScrollbarThumb = document.getElementById("tableScrollbarThumb");
let scrollbarRafId = null;
let scrollFadeTimer = null;
let isDraggingThumb = false;
let dragStartY = 0;
let dragStartScrollTop = 0;

function updateTableScrollbar() {
  if (!tableWrapEl || !tableScrollbar || !tableScrollbarThumb) return;

  const headerHeight = tableTheadEl ? tableTheadEl.offsetHeight : 0;
  tableScrollbar.style.top = `${headerHeight + 4}px`;

  const { scrollTop, scrollHeight, clientHeight } = tableWrapEl;
  const maxScrollTop = scrollHeight - clientHeight;

  if (maxScrollTop <= 1) {
    tableScrollbar.classList.add("hide");
    return;
  }

  tableScrollbar.classList.remove("hide");

  const trackHeight = tableScrollbar.clientHeight;
  const visibleHeight = Math.max(0, clientHeight - headerHeight);
  const ratio = Math.min(1, visibleHeight / Math.max(1, scrollHeight - headerHeight));
  const thumbHeight = Math.min(trackHeight, Math.max(36, Math.round(trackHeight * ratio)));
  const maxThumbTop = Math.max(0, trackHeight - thumbHeight);
  const thumbTop = maxScrollTop > 0 ? (scrollTop / maxScrollTop) * maxThumbTop : 0;

  tableScrollbarThumb.style.height = `${thumbHeight}px`;
  tableScrollbarThumb.style.transform = `translateY(${thumbTop}px)`;
}

function scheduleScrollbarUpdate() {
  if (scrollbarRafId !== null) return;
  scrollbarRafId = requestAnimationFrame(() => {
    scrollbarRafId = null;
    updateTableScrollbar();
  });
}

if (tableWrapEl && tableScrollbar && tableScrollbarThumb) {
  tableWrapEl.addEventListener(
    "scroll",
    () => {
      scheduleScrollbarUpdate();
      tableScrollbar.classList.add("is-scrolling");
      clearTimeout(scrollFadeTimer);
      scrollFadeTimer = setTimeout(() => {
        tableScrollbar.classList.remove("is-scrolling");
      }, 700);
    },
    { passive: true }
  );

  window.addEventListener("resize", scheduleScrollbarUpdate);

  tableScrollbarThumb.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingThumb = true;
    dragStartY = e.clientY;
    dragStartScrollTop = tableWrapEl.scrollTop;
    tableScrollbar.classList.add("is-dragging");
    document.body.style.userSelect = "none";
    tableScrollbarThumb.setPointerCapture(e.pointerId);
  });

  tableScrollbarThumb.addEventListener("pointermove", (e) => {
    if (!isDraggingThumb) return;
    const trackHeight = tableScrollbar.clientHeight;
    const thumbHeight = tableScrollbarThumb.offsetHeight;
    const maxThumbTop = Math.max(1, trackHeight - thumbHeight);
    const maxScrollTop = tableWrapEl.scrollHeight - tableWrapEl.clientHeight;
    const deltaY = e.clientY - dragStartY;
    tableWrapEl.scrollTop = dragStartScrollTop + (deltaY / maxThumbTop) * maxScrollTop;
  });

  const stopDraggingThumb = (e) => {
    if (!isDraggingThumb) return;
    isDraggingThumb = false;
    tableScrollbar.classList.remove("is-dragging");
    document.body.style.userSelect = "";
    if (e && tableScrollbarThumb.hasPointerCapture(e.pointerId)) {
      tableScrollbarThumb.releasePointerCapture(e.pointerId);
    }
  };

  tableScrollbarThumb.addEventListener("pointerup", stopDraggingThumb);
  tableScrollbarThumb.addEventListener("pointercancel", stopDraggingThumb);

  tableScrollbar.addEventListener("pointerdown", (e) => {
    if (e.target === tableScrollbarThumb) return;
    const rect = tableScrollbar.getBoundingClientRect();
    const clickY = e.clientY - rect.top;
    const thumbHeight = tableScrollbarThumb.offsetHeight;
    const maxThumbTop = Math.max(1, rect.height - thumbHeight);
    const maxScrollTop = tableWrapEl.scrollHeight - tableWrapEl.clientHeight;
    const targetThumbTop = Math.min(maxThumbTop, Math.max(0, clickY - thumbHeight / 2));
    tableWrapEl.scrollTop = (targetThumbTop / maxThumbTop) * maxScrollTop;
  });
}

// 도서명 검색
const searchInput = document.getElementById("searchInput");
searchInput.addEventListener("input", () => {
  selectedInitial = "전체";
  applyFilters();
});

const clearSearchBtn = document.getElementById("clearSearchBtn");
if (clearSearchBtn) {
  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    selectedInitial = "전체";
    searchInput.focus();
    applyFilters();
  });
}

initialFilters.forEach((button) => {
  button.addEventListener("click", () => {
    selectedInitial = button.dataset.initial;
    const tableWrap = document.querySelector(".table-wrap");
    tableWrap.scrollTop = 0;
    applyFilters();
  });
});

// 장르 선택
const genreItems = document.querySelectorAll(".genre-item");
genreItems.forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    const clickedCode = item.dataset.code;
    selectedGenre = clickedCode;
    document.querySelector("#dropbtn-genre .dropbtn-label").textContent = `장르: ${clickedCode}`;
    applyFilters();
  });
});

// 책장 선택
const bookcaseItems = document.querySelectorAll(".bookcase-item");
bookcaseItems.forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    const clickedCode = item.dataset.code;
    selectedBookcase = clickedCode;
    document.querySelector("#dropbtn-bookcase .dropbtn-label").textContent = `책장: ${clickedCode}`;
    applyFilters();
  });
});

applyFilters();
