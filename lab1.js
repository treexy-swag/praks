// 1.1
console.log(location.href);
console.log(location.pathname.split("/").pop());
console.log(navigator.language);
console.log(window.innerWidth, window.innerHeight);
console.log(navigator.onLine);

const userName = prompt("Имя:");
console.log(userName === null ? "Аноним" : userName);

setTimeout(() => { location.hash = "#my"; }, 3000);
setTimeout(() => { location.hash = "#catalog"; }, 6000);

let sec = 0;
const timer = setInterval(() => {
  sec++;
  console.log("Вы на странице " + sec + " с");
  if (sec === 10) clearInterval(timer);
}, 1000);

// 1.2
const nav = document.querySelector("nav");
console.log(nav.childNodes.length, nav.children.length);

const myList = document.getElementById("my-list");
const my = document.getElementById("my");
const main = document.querySelector("main");

console.log(myList.childNodes.length, myList.children.length);
console.log(my.childNodes.length, my.children.length);
console.log(main.childNodes.length, main.children.length);

console.log(myList.firstChild.nodeType);
console.log(myList.lastChild.nodeType);

function countNodes(node) {
  const res = { 1: 0, 3: 0 };
  if (node.nodeType === 1 || node.nodeType === 3) res[node.nodeType]++;
  node.childNodes.forEach(c => {
    const sub = countNodes(c);
    res[1] += sub[1];
    res[3] += sub[3];
  });
  return res;
}
console.log(countNodes(myList));

// 1.3
const table = document.getElementById("books");

const headers = Array.from(table.tHead.rows[0].cells).map(c => c.textContent.trim());
console.log(headers);

const tbody = table.tBodies[0];
console.log(tbody.rows[2].cells[1].textContent.trim());

for (let i = 0; i < tbody.rows.length; i++) {
  const r = tbody.rows[i];
  console.log(r.cells[0].textContent.trim() + " — " + r.cells[2].textContent.trim());
}

console.log(tbody.lastElementChild.cells[0].textContent.trim());

let cur = tbody.firstElementChild;
while (cur) {
  console.log(cur.dataset.id);
  cur = cur.nextElementSibling;
}

let minRow = tbody.rows[0];
let minYear = parseInt(minRow.cells[2].textContent.trim(), 10);
for (let i = 1; i < tbody.rows.length; i++) {
  const y = parseInt(tbody.rows[i].cells[2].textContent.trim(), 10);
  if (y < minYear) {
    minYear = y;
    minRow = tbody.rows[i];
  }
}
console.log(minRow.cells[0].textContent.trim() + " (" + minYear + ")");

// 1.4
console.log([...document.querySelectorAll("#books tbody tr.book")].map(tr => tr.cells[0].textContent.trim()));
console.log(document.querySelectorAll("#books tbody tr.book[data-available='true']").length);
console.log([...document.querySelectorAll("#books tbody tr.book[data-available='false']")].map(tr => tr.cells[0].textContent.trim()));
console.log([...document.querySelectorAll("#books tbody tr.book[data-genre='Фантастика']")].map(tr => tr.cells[0].textContent.trim()));
console.log([...document.querySelectorAll("#books tbody tr.book")].filter(tr => tr.cells[1].textContent.toLowerCase().includes("булгаков")).map(tr => tr.cells[0].textContent.trim()));
console.log(document.querySelector("#books tbody tr.book:last-child").cells[0].textContent.trim());
console.log([...document.querySelectorAll("#books tbody tr.book:nth-child(even)")].map(tr => tr.cells[0].textContent.trim()));
console.log([...document.querySelectorAll("th[data-sort]")].map(th => th.textContent.trim()));
console.log([...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute("href")));
console.log([...document.querySelectorAll("#add-form [required]")].map(el => el.name || el.id));

function titlesByGenre(genre) {
  return [...document.querySelectorAll("#books tbody tr.book[data-genre='" + genre + "']")]
    .map(tr => tr.cells[0].textContent.trim());
}
console.log(titlesByGenre("Роман"));
console.log(titlesByGenre("Фантастика"));
console.log(titlesByGenre("Повесть"));

// 1.5
// [...document.querySelectorAll("#books tbody tr.book")].forEach(tr => tr.remove());
// document.querySelector("#books tbody").innerHTML = "";
// console.log(document.getElementsByClassName("book").length);