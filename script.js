// ========================================
// MY FAVORITE FACE 9
// ========================================

// 67人の固定メンバーリスト
const groups = [
  ["超特急", ["カイ","リョウガ","タクヤ","ユーキ","タカシ","シューヤ","マサヒロ","アロハ","ハル"]],
  ["M!LK", ["佐野勇斗","塩﨑太智","曽野舜太","山中柔太郎","吉田仁人"]],
  ["Sakurashimeji", ["田中雅功","髙田彪我"]],
  ["SUPER★DRAGON", ["志村玲於","古川毅","ジャン海渡","飯島颯","伊藤壮吾","池田彪馬","田中洸希","松村和哉","柴崎楽"]],
  ["ONE Ｎ’ ONLY", ["HAYATO","REI","EIKU","TETTA","NAOYA"]],
  ["原因は自分にある。", ["大倉空人","武藤潤","吉澤要人","桜木雅哉","杢代和人","小泉光咲","長野凌大"]],
  ["BUDDiiS", ["FUMINORI","KEVIN","MORRIE","SEIYA","SHOW","TAKUYA","FUMIYA","SHOOT"]],
  ["ICEx", ["阿久根温世","志賀李玖","山本龍人","筒井俊旭","中村旺太郎","千田波空斗","竹野世梛","八神遼介"]],
  ["Lienel", ["芳賀柊斗","近藤駿太","高岡ミロ","森田璃空","武田創世","高桑真之"]],
  ["iiONDO", ["三村航輝","畑駿平","守本勝倶","髙橋夢人","大野遥斗","宮本琉成","堀蒼寿","三戸琳仁"]]
];

const STORAGE_KEY = "myFavoriteFace9";
const INITIAL_RATING = 1000;
const K_FACTOR = 32;

let members = [];
let currentPair = [];
let matchCount = 0;
let matchLimit = 100;
let showAllRanking = false;


// ========================================
// メンバー登録・保存
// ========================================

function loadOldRatings() {
  const ratings = {};

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!saved) return ratings;

    let oldMembers = [];

    if (Array.isArray(saved)) {
      oldMembers = saved;
    } else if (Array.isArray(saved.members)) {
      oldMembers = saved.members;
    } else if (Array.isArray(saved.data)) {
      oldMembers = saved.data;
    }

    oldMembers.forEach(member => {
      if (!member || !member.name || !member.group) return;

      ratings[member.group + "-" + member.name] =
        Number(member.rating ?? member.elo ?? INITIAL_RATING);
    });

  } catch (error) {
    console.log("以前のデータを読み込めませんでした。");
  }

  return ratings;
}

function initializeMembers() {
  const oldRatings = loadOldRatings();

  members = [];

  groups.forEach(([groupName, names]) => {
    names.forEach(name => {
      const id = groupName + "-" + name;

      members.push({
        id: id,
        group: groupName,
        name: name,
        rating: oldRatings[id] ?? INITIAL_RATING,
        photo: encodeURIComponent(name + ".jpeg.jpg")
      });
    });
  });

  saveMembers();
  updateCount();
}

function saveMembers() {
  const data = {
    members: members.map(member => ({
      name: member.name,
      group: member.group,
      rating: member.rating
    }))
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function updateCount() {
  document.getElementById("member-count").textContent =
    "登録メンバー：" + members.length + "人";
}


// ========================================
// ページ切り替え
// ========================================

function showPage(pageName) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const target = document.getElementById(pageName + "-page");

  if (target) {
    target.classList.add("active");
  }

  if (pageName === "members") {
    renderMembers();
  }

  if (pageName === "ranking") {
    renderRanking();
  }
}

document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});


// ========================================
// メンバー一覧
// ========================================

function renderMembers() {
  const container = document.getElementById("member-list");
  container.innerHTML = "";

  groups.forEach(([groupName, names]) => {
    const heading = document.createElement("h3");
    heading.textContent = groupName;
    container.appendChild(heading);

    names.forEach(name => {
      const member = members.find(m =>
        m.group === groupName && m.name === name
      );

      if (!member) return;

      const card = document.createElement("div");
      card.className = "member-card";

      const img = document.createElement("img");
      img.src = member.photo;
      img.alt = member.name;
      img.loading = "lazy";

      img.onerror = () => {
        img.style.display = "none";
      };

      const nameText = document.createElement("p");
      nameText.textContent = member.name;

      card.appendChild(img);
      card.appendChild(nameText);
      container.appendChild(card);
    });
  });
}


// ========================================
// コース開始
// ========================================

document.getElementById("course-100").addEventListener("click", () => {
  startCourse(100);
});

document.getElementById("course-150").addEventListener("click", () => {
  startCourse(150);
});

function startCourse(limit) {
  matchLimit = limit;
  matchCount = 0;
  showAllRanking = false;

  document.getElementById("ranking-toggle").hidden = true;
  document.getElementById("ranking-toggle").textContent =
    "全員のランキングを見る";

  showPage("match");
  updateMatchCount();
  nextMatch();
}


// ========================================
// 対戦相手を選ぶ
// ========================================

function nextMatch() {
  if (matchCount >= matchLimit) {
    finishCourse();
    return;
  }

  const shuffled = [...members].sort(() => Math.random() - 0.5);

  currentPair = shuffled.slice(0, 2);

  renderMatchMember(
    document.getElementById("member-left"),
    currentPair[0]
  );

  renderMatchMember(
    document.getElementById("member-right"),
    currentPair[1]
  );
}

function renderMatchMember(container, member) {
  container.innerHTML = "";

  const img = document.createElement("img");
  img.src = member.photo;
  img.alt = member.name;
  img.loading = "eager";

  img.onerror = () => {
    img.style.display = "none";
  };

  const group = document.createElement("p");
  group.textContent = member.group;

  const name = document.createElement("h3");
  name.textContent = member.name;

  const likeButton = document.createElement("button");
  likeButton.textContent = "めっちゃ好き💗";
  likeButton.className = "like-button";

  likeButton.addEventListener("click", () => {
    chooseWinner(member);
  });

  container.appendChild(img);
  container.appendChild(group);
  container.appendChild(name);
  container.appendChild(likeButton);
}


// ========================================
// ELO計算
// ========================================

function expectedScore(ratingA, ratingB) {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

function chooseWinner(winner) {
  const loser = currentPair.find(member => member.id !== winner.id);

  const expectedWinner = expectedScore(
    winner.rating,
    loser.rating
  );

  const expectedLoser = expectedScore(
    loser.rating,
    winner.rating
  );

  winner.rating += K_FACTOR * (1 - expectedWinner);
  loser.rating += K_FACTOR * (0 - expectedLoser);

  saveMembers();
  countMatch();
}

// ========================================
// どっちも好き
// ========================================

document.getElementById("both-button").addEventListener("click", () => {
  currentPair.forEach(member => {
    member.rating += 8;
  });

  saveMembers();
  countMatch();
});


// ========================================
// スキップ
// ========================================

document.getElementById("skip-button").addEventListener("click", () => {
  countMatch();
});


// ========================================
// 回数カウント
// ========================================

function countMatch() {
  matchCount++;
  updateMatchCount();

  if (matchCount >= matchLimit) {
    finishCourse();
  } else {
    nextMatch();
  }
}

function updateMatchCount() {
  document.getElementById("match-count").textContent =
    matchCount + " / " + matchLimit + " 回";
}


// ========================================
// コース終了
// ========================================

function finishCourse() {
  showAllRanking = false;
  showPage("ranking");

  const toggle = document.getElementById("ranking-toggle");
  toggle.hidden = false;
  toggle.textContent = "全員のランキングを見る";

  renderRanking();
}


// ========================================
// ランキング表示
// ========================================

function renderRanking() {
  const container = document.getElementById("ranking-list");
  container.innerHTML = "";

  const sorted = [...members].sort((a, b) => {
    return b.rating - a.rating;
  });

  const displayed = showAllRanking
    ? sorted
    : sorted.slice(0, 9);

  displayed.forEach((member, index) => {
    const card = document.createElement("div");
    card.className = "rank-card";

    const rank = document.createElement("h3");
    rank.textContent = (index + 1) + "位";

    const img = document.createElement("img");
    img.src = member.photo;
    img.alt = member.name;
    img.loading = "lazy";

    img.onerror = () => {
      img.style.display = "none";
    };

    const group = document.createElement("p");
    group.textContent = member.group;

    const name = document.createElement("p");
    name.textContent = member.name;

    card.appendChild(rank);
    card.appendChild(img);
    card.appendChild(group);
    card.appendChild(name);

    container.appendChild(card);
  });

  const toggle = document.getElementById("ranking-toggle");

  if (!toggle.hidden) {
    toggle.textContent = showAllRanking
      ? "TOP9に戻る"
      : "全員のランキングを見る";
  }
}


// ========================================
// TOP9・全員ランキング切り替え
// ========================================

document.getElementById("ranking-toggle").addEventListener("click", () => {
  showAllRanking = !showAllRanking;
  renderRanking();
});


// ========================================
// 起動
// ========================================

initializeMembers();
renderMembers();
