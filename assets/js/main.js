const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".primary-nav");
if (menuButton && nav) {
  menuButton.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
  }));
}
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

// Automatic sync: publications from HAL, repositories from GitHub.
const HAL_ID = "julien-yise-peniel-adounkpe";
const GITHUB_USER = "pyaj0";

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function link(text, url) {
  const a = el("a", text);
  if (/^https:\/\//.test(url)) { a.href = url; a.target = "_blank"; a.rel = "noreferrer"; }
  return a;
}
const key = title => title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// Adds any HAL record that is not already on the page; the hand-written list stays.
async function syncPublications() {
  const list = document.getElementById("pub-list");
  if (!list) return;
  const params = new URLSearchParams({
    q: "authIdHal_s:" + HAL_ID, wt: "json", rows: "100", sort: "producedDate_tdate desc",
    fl: "title_s,producedDateY_i,uri_s,authFullName_s,journalTitle_s,conferenceTitle_s"
  });
  const res = await fetch("https://api.archives-ouvertes.fr/search/?" + params);
  if (!res.ok) throw new Error(res.status);
  const docs = (await res.json()).response.docs;
  const seen = new Set([...document.querySelectorAll("#pub-list h3, .talks-block h3")].map(h => key(h.textContent)));
  for (const d of docs) {
    const title = [].concat(d.title_s || [])[0];
    if (!title || seen.has(key(title))) continue;
    seen.add(key(title));
    const item = el("article", "", "publication");
    const body = el("div");
    const heading = el("h3");
    heading.append(link(title, d.uri_s || ""));
    body.append(heading, el("p", (d.authFullName_s || []).join(", ")),
      el("span", d.journalTitle_s || d.conferenceTitle_s || "HAL", "pub-venue"));
    item.append(el("span", String(d.producedDateY_i || ""), "pub-year"), body);
    list.append(item);
  }
  [...list.children]
    .sort((a, b) => b.querySelector(".pub-year").textContent - a.querySelector(".pub-year").textContent)
    .forEach(node => list.append(node));
  document.getElementById("pub-status").textContent = "Updated automatically from HAL.";
}

async function syncRepos() {
  const box = document.getElementById("repo-list");
  if (!box) return;
  const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=30`);
  if (!res.ok) throw new Error(res.status);
  const repos = (await res.json()).filter(r => !r.fork && r.name !== "website").slice(0, 6);
  for (const r of repos) {
    const card = el("div", "", "skill-group");
    const heading = el("h3");
    heading.append(link(r.name, r.html_url));
    card.append(heading, el("p", r.description || r.language || ""));
    box.append(card);
  }
  if (repos.length) document.getElementById("code").hidden = false;
}

syncPublications().catch(console.error);
syncRepos().catch(console.error);
