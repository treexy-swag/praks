(function () {
  console.log("APP OK");

  const users = [
    { id: 1, login: "anna", name: "Анна", password: "1234" },
    { id: 2, login: "boris", name: "Борис", password: "qwerty" }
  ];
  let currentUser = null;

  function rows() {
    return Array.from(document.querySelectorAll("#books tbody tr.book"));
  }

  function applyFilter() {
    const form = document.getElementById("search-form");
    if (!form) return;
    const q = (form.querySelector('[name="q"]').value || "").toLowerCase().trim();
    const genre = form.querySelector('[name="genre"]').value || "";

    rows().forEach(tr => {
      const title = tr.querySelector(".title").textContent.toLowerCase();
      const author = tr.querySelector(".author").textContent.toLowerCase();
      const g = tr.getAttribute("data-genre") || "";
      const matchQ = !q || title.includes(q) || author.includes(q);
      const matchGenre = !genre || g === genre;
      tr.style.display = matchQ && matchGenre ? "" : "none";
    });
  }

  function renderAuth() {
    const el = document.getElementById("auth");
    if (!el) return;
    if (currentUser) {
      el.innerHTML = currentUser.name + '. <button id="logout-btn" type="button">Выйти</button>';
      el.querySelector("#logout-btn").addEventListener("click", () => {
        currentUser = null;
        renderAuth();
      });
    } else {
      el.innerHTML = 'Гость. <button id="login-btn" type="button">Войти</button>';
      el.querySelector("#login-btn").addEventListener("click", () => {
        const login = document.getElementById("login");
        if (login) login.classList.remove("hidden");
      });
    }
  }

  function init() {
    renderAuth();

    const searchForm = document.getElementById("search-form");
    if (searchForm) {
      searchForm.addEventListener("submit", e => {
        e.preventDefault();
        applyFilter();
      });
      const q = searchForm.querySelector('[name="q"]');
      const genre = searchForm.querySelector('[name="genre"]');
      if (q) q.addEventListener("input", applyFilter);
      if (genre) genre.addEventListener("change", applyFilter);
    }

    const loginForm = document.getElementById("login-form");
    if (loginForm) {
      loginForm.addEventListener("submit", e => {
        e.preventDefault();
        const login = loginForm.querySelector('[name="login"]').value.trim();
        const password = loginForm.querySelector('[name="password"]').value;
        const err = document.getElementById("login-error");
        const user = users.find(u => u.login === login && u.password === password);
        if (!user) {
          if (err) err.textContent = "Неверный логин или пароль";
          return;
        }
        if (err) err.textContent = "";
        currentUser = user;
        const loginSection = document.getElementById("login");
        if (loginSection) loginSection.classList.add("hidden");
        renderAuth();
      });
    }

    const tbody = document.querySelector("#books tbody");
    if (tbody) {
      tbody.addEventListener("click", e => {
        const btn = e.target.closest("button.take");
        if (!btn || btn.disabled) return;
        const tr = btn.closest("tr.book");
        if (!tr) return;
        tr.setAttribute("data-available", "false");
        tr.classList.add("unavailable");
        btn.disabled = true;
        btn.textContent = "Выдана";
      });
    }

    // === Добавление книги ===
    const addForm = document.getElementById("add-form");
    if (addForm) {
      addForm.addEventListener("submit", e => {
        e.preventDefault();
        const title = addForm.querySelector('[name="title"]').value.trim();
        const author = addForm.querySelector('[name="author"]').value.trim();
        const yearRaw = addForm.querySelector('[name="year"]').value;
        const genre = addForm.querySelector('[name="genre"]').value;
        const availableEl = addForm.querySelector('[name="available"]');
        const available = availableEl ? availableEl.checked : true;
        const err = document.getElementById("add-error");

        if (!title || !author || !genre) {
          if (err) err.textContent = "Заполните название, автора и жанр";
          return;
        }
        if (err) err.textContent = "";

        const year = yearRaw ? Number(yearRaw) : new Date().getFullYear();
        const newId = rows().reduce((m, tr) => Math.max(m, Number(tr.dataset.id) || 0), 0) + 1;

        const tr = document.createElement("tr");
        tr.className = "book";
        tr.dataset.id = newId;
        tr.dataset.genre = genre;
        tr.dataset.available = String(available);

        const rating = (4.0).toFixed(1);

        tr.innerHTML =
          '<td class="title"></td>' +
          '<td class="author"></td>' +
          '<td class="year"></td>' +
          '<td class="genre"></td>' +
          '<td class="rating">' + rating + '</td>' +
          '<td><button class="take" type="button" ' + (available ? "" : "disabled") + '>' +
          (available ? "Взять" : "Выдана") + '</button></td>';

        tr.querySelector(".title").textContent = title;
        tr.querySelector(".author").textContent = author;
        tr.querySelector(".year").textContent = year;
        tr.querySelector(".genre").textContent = genre;

        document.querySelector("#books tbody").appendChild(tr);

        addForm.reset();
        if (availableEl) availableEl.checked = true;
        applyFilter();
      });
    }

    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();