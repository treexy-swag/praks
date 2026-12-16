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

    const data = await new Promise((resolve, reject) => {
      $.getJSON("seed.json")
        .done(resolve)
        .fail(xhr => reject(new Error("HTTP " + xhr.status)));
    });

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
  const $box = $("#auth");
  if (!$box.length) return;
  $box.find(".auth-msg").remove();
  $("<span>", { class: "auth-msg", text: " " + text }).appendTo($box);
}

function renderAuth() {
  const $el = $("#auth");
  if (!$el.length) return;
  $el.empty();

  if (library.currentUser) {
    $el.append("Здравствуйте, " + library.currentUser.name + "! ");
    $("<button>", { type: "button", text: "Выйти" })
      .on("click", () => {
        try {
          library.logout();
          renderAuth();
          refresh();
        } catch (e) {
          showMessage(e.message);
        }
      })
      .appendTo($el);
  } else {
    $el.append("Гость. ");
    $("<button>", { type: "button", text: "Войти" })
      .on("click", () => $("#login").removeClass("hidden"))
      .appendTo($el);
  }
}

function createRow(book) {
  const $tr = $("<tr>", {
    class: "book" + (book.available ? "" : " unavailable")
  })
    .attr("data-id", book.id)
    .attr("data-genre", book.genre)
    .attr("data-available", String(book.available));

  $tr.append($("<td>", { class: "title", text: book.title }));
  $tr.append($("<td>", { class: "author", text: book.author }));
  $tr.append($("<td>", { class: "year", text: book.year }));
  $tr.append($("<td>", { class: "genre", text: book.genre }));

  const $rating = $("<td>", { class: "rating" }).attr("data-value", book.rating);
  if (book.rating >= 4.7) $rating.addClass("top");
  const full = Math.round(book.rating);
  $rating.text("★".repeat(full) + "☆".repeat(5 - full) + " " + Number(book.rating).toFixed(1));
  $tr.append($rating);

  const $btn = $("<button>", {
    class: "take",
    type: "button",
    text: book.available ? "Взять" : "Выдана"
  }).prop("disabled", !book.available);
  $tr.append($("<td>").append($btn));

  return $tr;
}

function renderCatalog(list) {
  const $body = $("#books tbody");
  if (!$body.length) return;
  $body.empty();
  list.forEach(b => $body.append(createRow(b)));
}

function renderMyBooks() {
  const $my = $("#my-list");
  if (!$my.length) return;
  $my.empty();
  if (!library.currentUser) return;

  library.getActiveLoans(library.currentUser.id).forEach(l => {
    const book = library.books.find(b => b.id === l.bookId);
    if (!book) return;

    const $li = $("<li>", { text: book.title + " — взята " + l.takenAt + " " })
      .attr("data-book-id", book.id)
      .attr("data-loan-id", l.id);

    $("<button>", {
      class: "return-btn",
      type: "button",
      text: "Вернуть"
    })
      .attr("data-loan-id", l.id)
      .appendTo($li);

    $my.append($li);
  });
}

function renderHistory() {
  const $list = $("#history");
  if (!$list.length) return;
  $list.empty();
  if (!library.currentUser) return;

  library.getHistory(library.currentUser.id).forEach(l => {
    const book = library.books.find(b => b.id === l.bookId);
    if (!book) return;

    const stars = l.rating ? "★".repeat(l.rating) + "☆".repeat(5 - l.rating) : "—";
    const $li = $("<li>", { text: book.title + " — " + stars + " " })
      .attr("data-loan-id", l.id);

    if (!l.rating) {
      const $select = $("<select>", { class: "rate-select" })
        .attr("data-loan-id", l.id);
      $select.append($("<option>", { value: "", text: "Оценка" }));
      [1, 2, 3, 4, 5].forEach(n => {
        $select.append($("<option>", { value: n, text: String(n) }));
      });
      $li.append($select);
    }

    $list.append($li);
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
  const $myList = $("#my-list");
  if (!$myList.length || $("#history").length) return;
  const $h3 = $("<h3>", { text: "История" });
  const $ul = $("<ul>", { id: "history" });
  $myList.after($h3);
  $h3.after($ul);
}

function bindEvents() {
  const $searchForm = $("#search-form");
  if ($searchForm.length) {
    $searchForm.find('[name="q"]').on("input", function () {
      state.query = $(this).val();
      refresh();
    });
    $searchForm.find('[name="genre"]').on("change", function () {
      state.genre = $(this).val();
      refresh();
    });
    $searchForm.on("submit", function (e) {
      e.preventDefault();
      refresh();
    });
  }

  $("#books thead").on("click", "th[data-sort]", function () {
    const key = $(this).data("sort");
    if (state.sortKey === key) {
      state.sortDir = -state.sortDir;
    } else {
      state.sortKey = key;
      state.sortDir = 1;
    }
    refresh();
  });

  $("#books tbody").on("click", "button.take", function () {
    if ($(this).prop("disabled")) return;
    const $tr = $(this).closest("tr.book");
    take(Number($tr.attr("data-id")));
  });

  $("#my-list").on("click", "button.return-btn", function () {
    try {
      library.returnBook(Number($(this).attr("data-loan-id")));
      showMessage("Книга возвращена");
    } catch (err) {
      showMessage(err.message);
    }
    refresh();
  });

  $("#history").on("change", "select.rate-select", function () {
    const val = $(this).val();
    if (!val) return;
    try {
      library.rateLoan(Number($(this).attr("data-loan-id")), Number(val));
      showMessage("Оценка сохранена");
    } catch (err) {
      showMessage(err.message);
    }
    refresh();
  });

  $("#login-form").on("submit", function (e) {
    e.preventDefault();
    const $form = $(this);
    const login = $form.find('[name="login"]').val().trim();
    const password = $form.find('[name="password"]').val();
    const $err = $("#login-error");
    try {
      library.login(login, password);
      $err.text("");
      $("#login").addClass("hidden");
      renderAuth();
      refresh();
    } catch (ex) {
      $err.text(ex.message);
    }
  });

  $("#add-form").on("submit", function (e) {
    e.preventDefault();
    const $form = $(this);
    const $err = $("#add-error");
    try {
      const data = {
        title: $form.find('[name="title"]').val(),
        author: $form.find('[name="author"]').val(),
        year: $form.find('[name="year"]').val(),
        genre: $form.find('[name="genre"]').val(),
        available: $form.find('[name="available"]').prop("checked")
      };
      library.addBook(data);
      $err.text("");
      $form[0].reset();
      refresh();
    } catch (ex) {
      $err.text(ex.message);
    }
  });

  $(window).on("resize", function () {
    console.log("Ширина окна:", window.innerWidth);
  });

  const originalTitle = document.title;
  $(document).on("visibilitychange", function () {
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

$(document).ready(function () {
  init();
});