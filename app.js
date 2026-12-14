const books = [
  { id: 1, title: "Война и мир", author: "Л. Н. Толстой", year: 1869, genre: "Роман", available: true, rating: 4.6 },
  { id: 2, title: "Мастер и Маргарита", author: "М. А. Булгаков", year: 1967, genre: "Роман", available: true, rating: 4.8 },
  { id: 3, title: "Солярис", author: "С. Лем", year: 1961, genre: "Фантастика", available: false, rating: 4.3 },
  { id: 4, title: "Понедельник начинается в субботу", author: "А. и Б. Стругацкие", year: 1965, genre: "Фантастика", available: true, rating: 4.5 },
  { id: 5, title: "Собачье сердце", author: "М. А. Булгаков", year: 1925, genre: "Повесть", available: true, rating: 4.4 },
  { id: 6, title: "Гиперион", author: "Д. Симмонс", year: 1989, genre: "Фантастика", available: false, rating: 4.2 }
];

const users = [
  { id: 1, login: "anna", name: "Анна", password: "1234" },
  { id: 2, login: "boris", name: "Борис", password: "qwerty" }
];

const loans = [
  { id: 1, userId: 1, bookId: 1, takenAt: "2026-09-01", returnedAt: "2026-09-20", rating: 5 },
  { id: 2, userId: 1, bookId: 5, takenAt: "2026-09-25", returnedAt: "2026-10-10", rating: 4 },
  { id: 3, userId: 1, bookId: 2, takenAt: "2026-11-02", returnedAt: null, rating: null },
  { id: 4, userId: 1, bookId: 3, takenAt: "2026-11-10", returnedAt: null, rating: null },
  { id: 5, userId: 2, bookId: 6, takenAt: "2026-10-30", returnedAt: null, rating: null }
];

class Library {
  constructor({ books, users, loans }) {
    this.books = books;
    this.users = users;
    this.loans = loans;
    this.currentUser = null;
  }

  find({ query = "", genre = "", sortKey = "", sortDir = 1 } = {}) {
    const q = String(query).toLowerCase().trim();

    let result = this.books.filter(b => {
      const matchQ = !q
        || b.title.toLowerCase().includes(q)
        || b.author.toLowerCase().includes(q);
      const matchGenre = !genre || b.genre === genre;
      return matchQ && matchGenre;
    });

    if (sortKey) {
      const copy = [...result];
      copy.sort((a, b) => {
        const va = a[sortKey];
        const vb = b[sortKey];
        if (typeof va === "number" && typeof vb === "number") {
          return (va - vb) * sortDir;
        }
        return String(va).localeCompare(String(vb), "ru") * sortDir;
      });
      result = copy;
    }

    return result;
  }

  takeBook(bookId) {
    if (!this.currentUser) {
      throw new Error("Войдите, чтобы взять книгу");
    }
    const book = this.books.find(b => b.id === bookId);
    if (!book) {
      throw new Error("Книга не найдена");
    }
    if (!book.available) {
      throw new Error("Книга уже выдана");
    }

    const maxId = this.loans.length
      ? Math.max(...this.loans.map(l => l.id))
      : 0;
    const today = new Date().toISOString().slice(0, 10);

    this.loans.push({
      id: maxId + 1,
      userId: this.currentUser.id,
      bookId: bookId,
      takenAt: today,
      returnedAt: null,
      rating: null
    });

    book.available = false;
    return book;
  }

  getActiveLoans(userId) {
    return this.loans.filter(l => l.userId === userId && !l.returnedAt);
  }
}

const library = new Library({ books, users, loans });
library.currentUser = users[0];

const state = {
  query: "",
  genre: "",
  sortKey: "",
  sortDir: 1
};

function createRow(book) {
  const tr = document.createElement("tr");
  tr.className = "book" + (book.available ? "" : " unavailable");
  tr.dataset.id = book.id;
  tr.dataset.genre = book.genre;
  tr.dataset.available = String(book.available);

  tr.innerHTML =
    '<td class="title"></td>' +
    '<td class="author"></td>' +
    '<td class="year"></td>' +
    '<td class="genre"></td>' +
    '<td class="rating"></td>' +
    '<td><button class="take" type="button" ' +
    (book.available ? "" : "disabled") + ">" +
    (book.available ? "Взять" : "Выдана") +
    "</button></td>";

  tr.querySelector(".title").textContent = book.title;
  tr.querySelector(".author").textContent = book.author;
  tr.querySelector(".year").textContent = book.year;
  tr.querySelector(".genre").textContent = book.genre;

  const ratingCell = tr.querySelector(".rating");
  ratingCell.dataset.value = book.rating;
  if (book.rating >= 4.7) ratingCell.classList.add("top");
  const full = Math.round(book.rating);
  ratingCell.textContent =
    "★".repeat(full) + "☆".repeat(5 - full) +
    " " + Number(book.rating).toFixed(1);

  const btn = tr.querySelector("button.take");
  btn.addEventListener("click", () => take(book.id));

  return tr;
}

function renderCatalog(list) {
  const body = document.querySelector("#books tbody");
  body.replaceChildren();
  list.forEach(b => body.append(createRow(b)));
}

function renderMyBooks() {
  const my = document.getElementById("my-list");
  if (!my) return;
  my.replaceChildren();
  if (!library.currentUser) return;

  const active = library.getActiveLoans(library.currentUser.id);
  active.forEach(l => {
    const book = library.books.find(b => b.id === l.bookId);
    if (!book) return;
    const li = document.createElement("li");
    li.dataset.bookId = book.id;
    li.textContent = book.title + " — взята " + l.takenAt;
    my.appendChild(li);
  });
}

function refresh() {
  const list = library.find(state);
  renderCatalog(list);
  renderMyBooks();
}

function take(bookId) {
  try {
    library.takeBook(bookId);
    alert("Книга выдана");
  } catch (e) {
    alert(e.message);
  }
  refresh();
}

const searchForm = document.getElementById("search-form");
if (searchForm) {
  const qInput = searchForm.querySelector('[name="q"]');
  const genreSelect = searchForm.querySelector('[name="genre"]');

  qInput.addEventListener("input", () => {
    state.query = qInput.value;
    refresh();
  });

  genreSelect.addEventListener("change", () => {
    state.genre = genreSelect.value;
    refresh();
  });

  searchForm.addEventListener("submit", e => {
    e.preventDefault();
    refresh();
  });
}

document.querySelectorAll("th[data-sort]").forEach(th => {
  th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (state.sortKey === key) {
      state.sortDir = -state.sortDir;
    } else {
      state.sortKey = key;
      state.sortDir = 1;
    }
    refresh();
  });
});

refresh();