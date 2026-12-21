
const STORAGE_KEY = "myFavoriteFace9";

let members = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let currentPair = [];

const $ = id => document.getElementById(id);

function saveMembers() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(members));
    updateCount();
    return true;
  } catch (error) {
    alert("保存容量が足りないみたい。写真を小さくしてみてね！");
    return false;
  }
}

function updateCount() {
  $("member-count").textContent = `登録メンバー：${members.length}人`;
}

function showPage(id) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active");
  });
  $(id).classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === id);
  });

  if (id === "register") renderMembers();
  if (id === "ranking") renderRanking();
}

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => showPage(btn.dataset.page));
});

// 写真を縮小
function resizePhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 600 / Math.max(img.width, img.height));

        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        canvas.getContext("2d").drawImage(
          img, 0, 0, canvas.width, canvas.height
        );

        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };

      img.onerror = reject;
      img.src = reader.result;
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// メンバー登録
$("member-form").addEventListener("submit", async event => {
  event.preventDefault();

  const name = $("member-name").value.trim();
  const group = $("member-group").value.trim();
  const file = $("member-photo").files[0];

  if (!name || !group || !file) return;

  if (!file.type.startsWith("image/")) {
    alert("画像を選んでね！");
    return;
  }

  try {
    const photo = await resizePhoto(file);

    const member = {
      id: Date.now().toString() + Math.random(),
      name,
      group,
      photo,
      rating: 1000
    };

    members.push(member);

    if (!saveMembers()) {
      members.pop();
      return;
    }

    $("member-form").reset();
    renderMembers();
    alert("メンバーを登録したよ！");
  } catch {
    alert("写真を読み込めなかったよ！");
  }
});

// メンバー一覧
function renderMembers() {
  const list = $("member-list");
  list.innerHTML = "";

  members.forEach(member => {
    const card = document.createElement("div");
    card.className = "member-card";

    const img = document.createElement("img");
    img.src = member.photo;
    img.alt = member.name;

    const name = document.createElement("p");
    name.textContent = member.name;

    const group = document.createElement("p");
    group.textContent = member.group;

    const del = document.createElement("button");
    del.className = "delete-btn";
    del.textContent = "削除";

    del.addEventListener("click", () => {
      if (!confirm(member.name + "を削除する？")) return;

      members = members.filter(m => m.id !== member.id);
      saveMembers();
      renderMembers();
    });

    card.append(img, name, group, del);
    list.appendChild(card);
  });
}

// Elo計算
function expectedScore(a, b) {
  return 1 / (1 + Math.pow(10, (b - a) / 400));
}

function updateElo(winner, loser) {
  const a = expectedScore(winner.rating, loser.rating);
  const b = expectedScore(loser.rating, winner.rating);

  const K = 32;

  const newWinner = Math.round(winner.rating + K * (1 - a));
  const newLoser = Math.round(loser.rating - K * b);

  const oldWinner = winner.rating;
  const oldLoser = loser.rating;

  winner.rating = newWinner;
  loser.rating = newLoser;

  if (!saveMembers()) {
    winner.rating = oldWinner;
    loser.rating = oldLoser;
  }
}

// 対決開始
function startMatch() {
  if (members.length < 2) {
    alert("まず2人以上登録してね！");
    showPage("register");
    return;
  }

  const shuffled = [...members].sort(() => Math.random() - 0.5);
  currentPair = shuffled.slice(0, 2);

  renderMatch();
  showPage("match");
}

// 対決画面
function renderMatch() {
  const area = $("match-area");
  area.innerHTML = "";

  currentPair.forEach((member, index) => {
    const button = document.createElement("button");
    button.className = "match-card";

    const img = document.createElement("img");
    img.src = member.photo;
    img.alt = member.name;

    const name = document.createElement("h3");
    name.textContent = member.name;

    const group = document.createElement("p");
    group.textContent = member.group;

    button.append(img, name, group);

    button.addEventListener("click", () => {
      updateElo(currentPair[index], currentPair[1 - index]);
      startMatch();
    });

    area.appendChild(button);
  });
}

$("skip-btn").addEventListener("click", startMatch);
$("start-btn").addEventListener("click", startMatch);

// ランキング
function renderRanking() {
  const list = $("ranking-list");
  list.innerHTML = "";

  const sorted = [...members]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 9);

  sorted.forEach((member, index) => {
    const card = document.createElement("div");
    card.className = "rank-card";

    const number = document.createElement("div");
    number.className = "rank-number";
    number.textContent = `NO.${index + 1}`;

    const img = document.createElement("img");
    img.src = member.photo;
    img.alt = member.name;

    const name = document.createElement("p");
    name.textContent = member.name;

    const group = document.createElement("p");
    group.textContent = member.group;

    card.append(number, img, name, group);
    list.appendChild(card);
  });

  if (members.length === 0) {
    list.textContent = "まだメンバーがいないよ！";
  }
}

updateCount();
renderMembers();
