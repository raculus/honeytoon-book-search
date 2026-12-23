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
let currentImage = null;
let previousClickedRow = null;
let selectedGenre = "전체";
let selectedBookcase = "전체";

function removeMap() {
  if (currentImage) {
    const imageRow = currentImage.closest("tr.image-row");
    if (imageRow) {
      imageRow.remove();
    }
    currentImage = null;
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

    // 이미지 삭제
    removeMap();

    // 이미지 추가
    const newRow = document.createElement("tr");
    newRow.classList.add("image-row");

    const object = document.createElement("object");
    object.classList.add("inline-map-object");
    object.data = `map?num=${bookcaseNum}`;
    object.type = "text/html";
    object.title = `책장 ${bookcaseNum}번 위치`;
    const td = document.createElement("td");
    td.colSpan = 4;
    td.appendChild(object);
    newRow.appendChild(td);

    this.insertAdjacentElement("afterend", newRow);
    this.classList.add("active-row");

    currentImage = object;
    previousClickedRow = this;
  });
}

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

  let filteredBooks = [];

  bookList.forEach((book) => {
    const bookGenre = book.querySelector(".genre-name").textContent.trim();
    const bookcaseNum = book.querySelector(".bookcase-num").textContent.trim();

    const genreMatch = selectedGenre === "전체" || selectedGenre === bookGenre;
    const bookcaseMatch = selectedBookcase === "전체" || selectedBookcase === bookcaseNum;
    const title = book.querySelector("td:nth-child(2)").textContent.toLowerCase().replace(/\s+/g, "");
    const keywordMatch = title.includes(searchKeyword);

    if (genreMatch && bookcaseMatch && keywordMatch) {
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
}

// 도서명 검색
const searchInput = document.getElementById("searchInput");
searchInput.addEventListener("input", () => {
  applyFilters();
});

const clearSearchBtn = document.getElementById("clearSearchBtn");
if (clearSearchBtn) {
  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchInput.focus();
    applyFilters();
  });
}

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
