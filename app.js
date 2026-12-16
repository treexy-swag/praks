class Library {
  constructor({ books = [], users = [], loans = [], currentUserId = null } = {}) {
    this.books = books;
    this.users = users;
    this.loans = loans;
    this.currentUser = currentUserId
      ? users.find(u => u.id === currentUserId) || null
      : null;
    this.genres = ["Роман", "Фантастика", "Повесть"];
  }

  async load() {
    const saved = localStorage.getItem("library");
    if (saved) {
      try {
        const data = JSON.parse(saved);
        this.books = data.books || [];
        this.users = data.users || [];
        this.loans = data.loans || [];
        this.currentUser = data.currentUserId
          ? this.users.find(u => u.id === data.currentUserId) || null
          : null;
        return;
      } catch (e) {
        localStorage.removeItem("library");
      }
    }

    const res = await fetch("seed.json");
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();

    this.books = data.books || [];
    this.users = data.users || [];
    this.loans = data.loans || [];
    this.currentUser = null;
  }

  save() {
    const data = {
      books: this.books,
      users: this.users,
      loans: this.loans,
      currentUserId: this.currentUser ? this.currentUser.id : null
    };
    localStorage.setItem("library", JSON.stringify(data));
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

  login(login, password) {
    const user = this.users.find(u => u.login === login && u.password === password);
    if (!user) throw new Error("Неверный логин или пароль");
    this.currentUser = user;
    this.save();
    return user;
  }

  logout() {
    this.currentUser = null;
    this.save();
  }

  takeBook(bookId) {
    if (!this.currentUser) throw new Error("Войдите, чтобы взять книгу");
    const book = this.books.find(b => b.id === bookId);
    if (!book) throw new Error("Книга не найдена");
    if (!book.available) throw new Error("Книга уже выдана");

    const maxId = this.loans.length ? Math.max(...this.loans.map(l => l.id)) : 0;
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
    this.save();
    return book;
  }

  getActiveLoans(userId) {
    return this.loans.filter(l => l.userId === userId && !l.returnedAt);
  }

  getHistory(userId) {
    return this.loans.filter(l => l.userId === userId && l.returnedAt);
  }

  returnBook(loanId) {
    const loan = this.loans.find(l => l.id === loanId);
    if (!loan) throw new Error("Выдача не найдена");
    if (loan.returnedAt) throw new Error("Книга уже возвращена");

    loan.returnedAt = new Date().toISOString().slice(0, 10);
    const book = this.books.find(b => b.id === loan.bookId);
    if (book) book.available = true;
    this.save();
    return loan;
  }

  rateLoan(loanId, rating) {
    const loan = this.loans.find(l => l.id === loanId);
    if (!loan) throw new Error("Выдача не найдена");
    if (!loan.returnedAt) throw new Error("Сначала верните книгу");

    const n = Number(rating);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      throw new Error("Оценка должна быть целым числом от 1 до 5");
    }
    loan.rating = n;
    this.save();
    return loan;
  }

  addBook(data) {
    const title = String(data.title || "").trim();
    const author = String(data.author || "").trim();
    const year = Number(data.year);
    const genre = String(data.genre || "").trim();

    if (title.length < 2) throw new Error("Название должно быть не короче 2 символов");
    if (!author) throw new Error("Автор не может быть пустым");
    if (!Number.isInteger(year) || year < 1450 || year > 2026) {
      throw new Error("Год должен быть целым числом от 1450 до 2026");
    }
    if (!this.genres.includes(genre)) throw new Error("Недопустимый жанр");

    const newId = this.books.length ? Math.max(...this.books.map(b => b.id)) + 1 : 1;
    const book = {
      id: newId,
      title,
      author,
      year,
      genre,
      available: data.available === "on" || data.available === true,
      rating: 0
    };
    this.books.push(book);
    this.save();
    return book;
  }
}

const library = new Library();

const state = {
  query: "",
  genre: "",
  sortKey: "",
  sortDir: 1
};

function showMessage(text) {
  const box = document.getElementById("auth");
  if (!box) return;
  const old = box.querySelector(".auth-msg");
  if (old) old.remove();

  const span = document.createElement("span");
  span.className = "auth-msg";
  span.textContent = " " + text;
  box.appendChild(span);
}

function act(fn) {
  return function (e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    try {
      fn(e);
    } catch (err) {
      showMessage(err.message);
    }
  };
}

function renderAuth() {
  const el = document.getElementById("auth");
  if (!el) return;
  el.replaceChildren();

  if (library.currentUser) {
    el.append("Здравствуйте, " + library.currentUser.name + "! ");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Выйти";
    btn.addEventListener("click", act(() => {
      library.logout();
      renderAuth();
      refresh();
    }));
    el.appendChild(btn);
  } else {
    el.append("Гость. ");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Войти";
    btn.addEventListener("click", () => {
      const section = document.getElementById("login");
      if (section) section.classList.remove("hidden");
    });
    el.appendChild(btn);
  }
}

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

  return tr;
}

function renderCatalog(list) {
  const body = document.querySelector("#books tbody");
  if (!body) return;
  body.replaceChildren();
  list.forEach(b => body.append(createRow(b)));
}

function renderMyBooks() {
  const my = document.getElementById("my-list");
  if (!my) return;
  my.replaceChildren();
  if (!library.currentUser) return;

  library.getActiveLoans(library.currentUser.id).forEach(l => {
    const book = library.books.find(b => b.id === l.bookId);
    if (!book) return;

    const li = document.createElement("li");
    li.dataset.bookId = book.id;
    li.dataset.loanId = l.id;
    li.textContent = book.title + " — взята " + l.takenAt + " ";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "return-btn";
    btn.dataset.loanId = l.id;
    btn.textContent = "Вернуть";
    li.appendChild(btn);

    my.appendChild(li);
  });
}

function renderHistory() {
  const list = document.getElementById("history");
  if (!list) return;
  list.replaceChildren();
  if (!library.currentUser) return;

  library.getHistory(library.currentUser.id).forEach(l => {
    const book = library.books.find(b => b.id === l.bookId);
    if (!book) return;

    const li = document.createElement("li");
    li.dataset.loanId = l.id;
    const stars = l.rating ? "★".repeat(l.rating) + "☆".repeat(5 - l.rating) : "—";
    li.textContent = book.title + " — " + stars + " ";

    if (!l.rating) {
      const select = document.createElement("select");
      select.className = "rate-select";
      select.dataset.loanId = l.id;
      select.innerHTML =
        '<option value="">Оценка</option>' +
        '<option value="1">1</option>' +
        '<option value="2">2</option>' +
        '<option value="3">3</option>' +
        '<option value="4">4</option>' +
        '<option value="5">5</option>';
      li.appendChild(select);
    }

    list.appendChild(li);
  });
}

function refresh() {
  const list = library.find(state);
  renderCatalog(list);
  renderMyBooks();
  renderHistory();
}

function take(bookId) {
  try {
    library.takeBook(bookId);
    showMessage("Книга выдана");
  } catch (e) {
    showMessage(e.message);
  }
  refresh();
}

function ensureHistory() {
  const myList = document.getElementById("my-list");
  if (!myList || document.getElementById("history")) return;
  const h3 = document.createElement("h3");
  h3.textContent = "История";
  const ul = document.createElement("ul");
  ul.id = "history";
  myList.after(h3);
  h3.after(ul);
}

function bindEvents() {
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

  const thead = document.querySelector("#books thead");
  if (thead) {
    thead.addEventListener("click", e => {
      const th = e.target.closest("th[data-sort]");
      if (!th) return;
      const key = th.dataset.sort;
      if (state.sortKey === key) {
        state.sortDir = -state.sortDir;
      } else {
        state.sortKey = key;
        state.sortDir = 1;
      }
      refresh();
    });
  }

  const tbody = document.querySelector("#books tbody");
  if (tbody) {
    tbody.addEventListener("click", e => {
      const btn = e.target.closest("button.take");
      if (!btn || btn.disabled) return;
      const tr = btn.closest("tr.book");
      if (!tr) return;
      take(Number(tr.dataset.id));
    });
  }

  const myList = document.getElementById("my-list");
  if (myList) {
    myList.addEventListener("click", e => {
      const btn = e.target.closest("button.return-btn");
      if (!btn) return;
      try {
        library.returnBook(Number(btn.dataset.loanId));
        showMessage("Книга возвращена");
      } catch (err) {
        showMessage(err.message);
      }
      refresh();
    });
  }

  const historyList = document.getElementById("history");
  if (historyList) {
    historyList.addEventListener("change", e => {
      const sel = e.target.closest("select.rate-select");
      if (!sel || !sel.value) return;
      try {
        library.rateLoan(Number(sel.dataset.loanId), Number(sel.value));
        showMessage("Оценка сохранена");
      } catch (err) {
        showMessage(err.message);
      }
      refresh();
    });
  }

  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", e => {
      e.preventDefault();
      const login = loginForm.querySelector('[name="login"]').value.trim();
      const password = loginForm.querySelector('[name="password"]').value;
      const err = document.getElementById("login-error");
      try {
        library.login(login, password);
        if (err) err.textContent = "";
        const section = document.getElementById("login");
        if (section) section.classList.add("hidden");
        renderAuth();
        refresh();
      } catch (ex) {
        if (err) err.textContent = ex.message;
      }
    });
  }

  const addForm = document.getElementById("add-form");
  if (addForm) {
    addForm.addEventListener("submit", e => {
      e.preventDefault();
      const err = document.getElementById("add-error");
      try {
        const data = Object.fromEntries(new FormData(addForm));
        const available = addForm.querySelector('[name="available"]');
        if (available) data.available = available.checked;
        library.addBook(data);
        if (err) err.textContent = "";
        addForm.reset();
        refresh();
      } catch (ex) {
        if (err) err.textContent = ex.message;
      }
    });
  }

  window.addEventListener("resize", () => {
    console.log("Ширина окна:", window.innerWidth);
  });

  const originalTitle = document.title;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      document.title = "Вернись";
    } else {
      document.title = originalTitle;
    }
  });
}

async function init() {
  ensureHistory();
  try {
    await library.load();
    renderAuth();
    bindEvents();
    refresh();
  } catch (e) {
    showMessage("Не удалось загрузить данные: " + e.message);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}