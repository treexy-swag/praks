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