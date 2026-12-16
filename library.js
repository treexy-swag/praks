class Library {
  constructor({ books, users, loans }) {
    this.books = books;
    this.users = users;
    this.loans = loans;
    this.currentUser = null;
    this.genres = ["Роман", "Фантастика", "Повесть"];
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
    return user;
  }

  logout() {
    this.currentUser = null;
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
    return book;
  }
}