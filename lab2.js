// 2.1
document.querySelector("h1").textContent = "Библиотека колледжа";

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

const auth = document.getElementById("auth");
auth.textContent = "Здравствуйте, Анна!";
auth.insertAdjacentHTML("beforeend", ' <a href="#">Выйти</a>');

// Вариант 1: textContent — тег <b> показан буквально
auth.textContent = "Здравствуйте, <b>Анна</b>!";
// Вариант 2: innerHTML — тег <b> разобран, Анна жирная
auth.innerHTML = "Здравствуйте, <b>Анна</b>!";


// 2.2
const sortHeaders = [...document.querySelectorAll("th[data-sort]")];
sortHeaders.forEach(th => console.log(th.dataset.sort));

document.querySelectorAll("button.take").forEach(btn => {
  btn.title = btn.disabled ? "Книга выдана" : "Взять книгу";
});

const row6 = document.querySelector('#books tbody tr.book[data-id="6"]');
if (row6) {
  row6.dataset.available = "true";
  const btn6 = row6.querySelector("button.take");
  btn6.disabled = false;
  btn6.textContent = "Взять";
  row6.classList.remove("unavailable");
}

// 2.2 B
function datasetToObject(tr) {
  return { ...tr.dataset };
}

function normalizeDataset(obj) {
  const out = {};
  for (const key in obj) {
    const v = obj[key];
    if (v === "true") out[key] = true;
    else if (v === "false") out[key] = false;
    else if (v !== "" && !isNaN(Number(v))) out[key] = Number(v);
    else out[key] = v;
  }
  return out;
}

const allRows = [...document.querySelectorAll("#books tbody tr.book")];
console.log(allRows.map(tr => normalizeDataset(datasetToObject(tr))));


// 2.3
document.querySelectorAll("#books tbody tr.book").forEach(tr => {
  const rating = parseFloat(tr.querySelector(".rating").textContent);
  if (rating >= 4.5) tr.classList.add("highlight");
});

const loginSection = document.getElementById("login");
loginSection.classList.remove("hidden");
loginSection.classList.add("hidden");

const firstRow = document.querySelector("#books tbody tr.book");
console.log("highlight:", firstRow.classList.contains("highlight"));
console.log("className:", firstRow.className);

document.querySelectorAll('#books tbody tr.book[data-available="false"]').forEach(tr => {
  tr.style.opacity = "0.5";
});
document.querySelectorAll("#books tbody tr.book").forEach(tr => {
  tr.style.removeProperty("opacity");
});

// 2.3 B
const oddRows = [...document.querySelectorAll("#books tbody tr.book")]
  .filter((_, i) => i % 2 === 0);
oddRows.forEach(tr => tr.classList.add("odd"));

const style = document.createElement("style");
style.textContent = ".odd { background: #f4f4f4; }";
document.head.appendChild(style);


// 2.4
const myList = document.getElementById("my-list");

const liEnd = document.createElement("li");
liEnd.textContent = "Гиперион";
myList.append(liEnd);

const liStart = document.createElement("li");
liStart.textContent = "Война и мир";
myList.prepend(liStart);

const liAfter = document.createElement("li");
liAfter.textContent = "Собачье сердце";
myList.firstElementChild.after(liAfter);

if (myList.lastElementChild) myList.lastElementChild.remove();

const second = myList.children[1];
if (second) {
  const liRepl = document.createElement("li");
  liRepl.textContent = "Солярис";
  second.replaceWith(liRepl);
}

const tbody = document.querySelector("#books tbody");
const firstBookRow = tbody.querySelector("tr.book");
if (firstBookRow) {
  const clone = firstBookRow.cloneNode(true);
  clone.dataset.id = "7";
  clone.querySelector(".title").textContent = "Копия";
  tbody.append(clone);
}

// 2.4 B
myList.insertAdjacentHTML("beforebegin", "<p>beforebegin</p>");
myList.insertAdjacentHTML("afterbegin", "<li>afterbegin</li>");
myList.insertAdjacentHTML("beforeend", "<li>beforeend</li>");
myList.insertAdjacentHTML("afterend", "<p>afterend</p>");


// 2.5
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
  const stars = "★".repeat(full) + "☆".repeat(5 - full);
  ratingCell.textContent = stars + " " + Number(book.rating).toFixed(1);

  return tr;
}

function renderCatalog(list) {
  const body = document.querySelector("#books tbody");
  body.replaceChildren();
  list.forEach(b => body.append(createRow(b)));
}

renderCatalog(books);
renderCatalog(books.filter(b => b.available));
renderCatalog(books.filter(b => b.genre === "Роман"));
renderCatalog([...books].sort((a, b) => b.year - a.year));
renderCatalog([]);
renderCatalog([
  { id: 999, title: "<i>Тест</i>", author: "Тест", year: 2026, genre: "Роман", available: true, rating: 4.0 }
]);


// 2.6
function renderMyBooks(userId) {
  const my = document.getElementById("my-list");
  if (!my) return;
  my.replaceChildren();

  const activeLoans = loans.filter(l => l.userId === userId && !l.returnedAt);
  activeLoans.forEach(l => {
    const book = books.find(b => b.id === l.bookId);
    if (!book) return;
    const li = document.createElement("li");
    li.dataset.bookId = book.id;
    li.textContent = book.title + " — взята " + l.takenAt;
    my.appendChild(li);
  });
}

renderMyBooks(1);
renderMyBooks(2);
renderMyBooks(99);

// 2.6 B
function renderHistory(userId) {
  const my = document.getElementById("my-list");
  if (!my) return;

  const oldTitle = document.getElementById("history-title");
  const oldList = document.getElementById("history");
  if (oldTitle) oldTitle.remove();
  if (oldList) oldList.remove();

  const returnedLoans = loans.filter(l => l.userId === userId && l.returnedAt);
  if (returnedLoans.length === 0) return;

  const h3 = document.createElement("h3");
  h3.id = "history-title";
  h3.textContent = "История";

  const ul = document.createElement("ul");
  ul.id = "history";

  returnedLoans.forEach(l => {
    const book = books.find(b => b.id === l.bookId);
    if (!book) return;
    const li = document.createElement("li");
    const n = l.rating || 0;
    li.textContent = book.title + " — " + "★".repeat(n) + "☆".repeat(5 - n);
    ul.appendChild(li);
  });

  my.after(h3);
  h3.after(ul);
}

renderHistory(1);