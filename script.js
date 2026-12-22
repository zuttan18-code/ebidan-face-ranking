const STORAGE_KEY = "myFavoriteFace9";

let members = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let currentPair = [];
let matchCount = 0;
let matchLimit = 100;
let selectedPhoto = null;
let showAllRanking = false;

const $ = (id) => document.getElementById(id);

// メンバー保存
function saveMembers() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(members));
  updateCount();
}

function updateCount() {
  $("member-count").textContent = `登録メンバー：${members.length}人`;
}

// HTMLエスケープ
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// 画面切り替え
function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  $(pageId).classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === pageId);
  });

  if (pageId === "register") renderMembers();
  if (pageId === "ranking") renderRanking();
}

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => showPage(btn.dataset.page));
});

// 写真の位置・拡大率をプレビュー
function updatePhotoPreview() {
  const zoom = Number($("photo-zoom").value);
  const x = Number($("photo-x").value);
  const y = Number($("photo-y").value);

  const preview = $("photo-preview");

  preview.style.objectPosition = `${x}% ${y}%`;
  preview.style.transform = `scale(${zoom})`;
}

["photo-zoom", "photo-x", "photo-y"].forEach(id => {
  $(id).addEventListener("input", updatePhotoPreview);
});

// 写真を選んだとき
$("member-photo").addEventListener("change", event => {
  const file = event.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("画像ファイルを選んでね！");
    event.target.value = "";
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    alert("10MB以下の写真を選んでね！");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    selectedPhoto = new Image();

    selectedPhoto.onload = () => {
      $("photo-preview").src = reader.result;
      $("crop-area").hidden = false;

      $("photo-zoom").value = 1;
      $("photo-x").value = 50;
      $("photo-y").value = 50;

      updatePhotoPreview();
    };

    selectedPhoto.src = reader.result;
  };

  reader.readAsDataURL(file);
});

// 正方形に切り取って写真を保存
function resizePhoto() {
  return new Promise((resolve, reject) => {
    if (!selectedPhoto) {
      reject(new Error("写真がありません"));
      return;
    }

    const size = 400;
    const canvas = document.createElement("canvas");

    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext("2d");

    const zoom = Number($("photo-zoom").value);
    const x = Number($("photo-x").value) / 100;
    const y = Number($("photo-y").value) / 100;

    const scale = Math.max(
      size / selectedPhoto.width,
      size / selectedPhoto.height
    ) * zoom;

    const width = selectedPhoto.width * scale;
    const height = selectedPhoto.height * scale;

    const offsetX = -(width - size) * x;
    const offsetY = -(height - size) * y;

    ctx.drawImage(selectedPhoto, offsetX, offsetY, width, height);

    resolve(canvas.toDataURL("image/jpeg", 0.65));
    });
}

 // 保存済み写真を圧縮
async function compressSavedPhotos() {
  try {
    const compressedMembers = await Promise.all(
      members.map(member => {
        return new Promise((resolve, reject) => {
          const img = new Image();

          img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = 400;
            canvas.height = 400;

            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, 400, 400);

            const compressed = canvas.toDataURL("image/jpeg", 0.65);

            resolve({
              ...member,
              photo: compressed.length < member.photo.length
                ? compressed
                : member.photo
            });
          };

          img.onerror = reject;
          img.src = member.photo;
        });
      })
    );

    const oldMembers = members;
    members = compressedMembers;

    try {
      saveMembers();
    } catch (error) {
      members = oldMembers;
      throw error;
    }

    console.log("保存済み写真の圧縮が完了したよ！");
  } catch (error) {
    console.error("写真圧縮エラー:", error);
    alert("写真の圧縮がうまくいかなかったよ。今までのデータはそのままだよ！");
  }
}

 // メンバー登録
$("member-form").addEventListener("submit", async event => {
  event.preventDefault();

  const name = $("member-name").value.trim();
  const group = $("member-group").value.trim();

  if (!selectedPhoto) {
    alert("写真を選んでね！");
    return;
  }

  let photo;

  // 写真の加工
  try {
    photo = await resizePhoto();
  } catch (error) {
    console.error("写真加工エラー:", error);
    alert("写真の加工に失敗したよ。別の写真形式も試してみてね！");
    return;
  }

  // メンバーの保存
  const newMember = {
    id: crypto.randomUUID(),
    name,
    group,
    photo,
    rating: 1000
  };

  members.push(newMember);

  try {
    saveMembers();
  } catch (error) {
    members.pop();
    console.error("保存エラー:", error);

    alert("保存できなかったよ。Safariの保存容量がいっぱいの可能性があるよ！");
    return;
  }

  $("member-form").reset();
  $("crop-area").hidden = true;
  $("photo-preview").src = "";
  selectedPhoto = null;

  renderMembers();
  alert("メンバーを登録したよ！");
});

// 登録メンバー一覧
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
      if (!confirm(`${member.name}を削除する？`)) return;

      members = members.filter(m => m.id !== member.id);
      saveMembers();
      renderMembers();
    });

    card.append(img, name, group, del);
    list.appendChild(card);
  });
}

// Elo計算
function expectedScore(ratingA, ratingB) {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

function updateElo(winner, loser) {
  const scoreA = expectedScore(winner.rating, loser.rating);
  const scoreB = expectedScore(loser.rating, winner.rating);

  const K = 32;

  winner.rating = Math.round(
    winner.rating + K * (1 - scoreA)
  );

  loser.rating = Math.round(
    loser.rating - K * scoreB
  );

  saveMembers();
}

// 2人とも好き
function updateBothElo() {
  currentPair.forEach(member => {
    member.rating += 8;
  });

  saveMembers();
}

// コース開始
function startCourse(limit) {
  if (members.length < 2) {
    alert("まずは2人以上メンバーを登録してね！");
    showPage("register");
    return;
  }

  matchLimit = limit;
  matchCount = 0;

  startMatch();
}

// 次の対決
function startMatch() {
  if (matchCount >= matchLimit) {
    finishCourse();
    return;
  }

  const shuffled = [...members].sort(() => Math.random() - 0.5);
  currentPair = shuffled.slice(0, 2);

  renderMatch();
  showPage("match");
  updateProgress();
}

// 回数表示
function updateProgress() {
  $("match-progress").textContent =
    `${matchCount} / ${matchLimit} 回`;
}

// 対決画面
function renderMatch() {
  const area = $("match-area");
  area.innerHTML = "";

  currentPair.forEach((member, index) => {
    const card = document.createElement("div");
    card.className = "match-card";

    const img = document.createElement("img");
    img.src = member.photo;
    img.alt = member.name;

    const name = document.createElement("h3");
    name.textContent = member.name;

    const group = document.createElement("p");
    group.textContent = member.group;

    const loveButton = document.createElement("button");
    loveButton.className = "love-btn";
    loveButton.textContent = "めっちゃ好き💗";

    loveButton.addEventListener("click", () => {
      const winner = currentPair[index];
      const loser = currentPair[1 - index];

      updateElo(winner, loser);
      nextRound();
    });

    card.append(img, name, group, loveButton);
    area.appendChild(card);
  });
}

// どっちも好き
$("both-btn").addEventListener("click", () => {
  updateBothElo();
  nextRound();
});

// スキップ
$("skip-btn").addEventListener("click", () => {
  nextRound();
});

// 1回分終了
function nextRound() {
  matchCount++;
  updateProgress();

  if (matchCount >= matchLimit) {
    finishCourse();
  } else {
    startMatch();
  }
}

// コース終了
function finishCourse() {
  alert(`${matchLimit}回の対決が終了したよ！お疲れさま！`);

  showAllRanking = false;
  renderRanking();
  showPage("ranking");
}

// ランキング表示

// ランキング表示
function renderRanking() {
  const list = $("ranking-list");
  list.innerHTML = "";

  // 切り替えボタンを作成
  let toggleButton = $("ranking-toggle");

  if (!toggleButton) {
    toggleButton = document.createElement("button");
    toggleButton.id = "ranking-toggle";
    toggleButton.className = "love-btn";

    list.parentElement.insertBefore(toggleButton, list);

    toggleButton.addEventListener("click", () => {
      showAllRanking = !showAllRanking;
      renderRanking();
    });
  }

  // 9人を超える場合だけボタンを表示
  toggleButton.hidden = members.length <= 9;

  toggleButton.textContent = showAllRanking
    ? "TOP9に戻る"
    : "全員のランキングを見る";

  const sorted = [...members]
    .sort((a, b) => b.rating - a.rating);

  const displayedMembers = showAllRanking
    ? sorted
    : sorted.slice(0, 9);

  displayedMembers.forEach((member, index) => {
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
    list.textContent = "まだメンバーが登録されていないよ！";
  }
}


// コース選択ボタン
$("start-100").addEventListener("click", () => {
  startCourse(100);
});

$("start-150").addEventListener("click", () => {
  startCourse(150);
});

// 初期表示
updateCount();
renderMembers();
// compressSavedPhotos();
