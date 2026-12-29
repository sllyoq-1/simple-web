const TASKS = [
  { category: "整理", text: "把桌面上最碍眼的一小块收拾干净。" },
  { category: "整理", text: "删掉手机里 5 张不需要的截图。" },
  { category: "整理", text: "把一个小抽屉里的东西归回原位。" },
  { category: "放松", text: "离开屏幕，慢慢喝一杯水。" },
  { category: "放松", text: "到窗边站一会儿，看看远处。" },
  { category: "放松", text: "听一首喜欢的歌，不同时做别的事。" },
  { category: "学习", text: "读一页书，记下一个有意思的句子。" },
  { category: "学习", text: "花五分钟复习一个小知识点。" },
  { category: "学习", text: "把一个没弄懂的问题写下来。" },
  { category: "创作", text: "随手写下三个今天想到的词。" },
  { category: "创作", text: "画一个很简单的小图，不用追求好看。" },
  { category: "创作", text: "给一个新点子起个名字。" }
];

const STORAGE = {
  checkins: "shiguang-checkins-v1",
  moods: "shiguang-moods-v1",
  savedTasks: "shiguang-saved-tasks-v1"
};

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");

  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2400);
}

// 首页日期
const todayDate = document.querySelector("#todayDate");
todayDate.textContent = new Intl.DateTimeFormat("zh-CN", {
  month: "long",
  day: "numeric",
  weekday: "long"
}).format(new Date());

// 搜索入口卡片
const siteSearch = document.querySelector("#siteSearch");
const toolCards = [...document.querySelectorAll(".tool-card")];
const searchHint = document.querySelector("#searchHint");
const emptySearch = document.querySelector("#emptySearch");
const toolCount = document.querySelector("#toolCount");

siteSearch.addEventListener("input", () => {
  const keyword = siteSearch.value.trim().toLocaleLowerCase("zh-CN");
  let visibleCount = 0;

  toolCards.forEach((card) => {
    const content = `${card.textContent} ${card.dataset.search || ""}`.toLocaleLowerCase("zh-CN");
    const matches = content.includes(keyword);
    card.hidden = !matches;
    if (matches) visibleCount += 1;
  });

  emptySearch.hidden = visibleCount !== 0;
  toolCount.textContent = keyword ? `找到 ${visibleCount} 个入口` : `${toolCards.length} 个小工具`;
  searchHint.textContent = keyword
    ? (visibleCount ? `找到 ${visibleCount} 个相关入口，点卡片可以跳过去。` : "暂时没有匹配项，换个词试试。")
    : "输入关键词，快速找到一个入口。";
});

// 随机任务
let selectedTaskCategory = "all";
let currentTask = null;
let lastTaskText = "";

const taskCategory = document.querySelector("#taskCategory");
const taskText = document.querySelector("#taskText");
const drawTaskButton = document.querySelector("#drawTaskButton");
const saveTaskButton = document.querySelector("#saveTaskButton");
const savedArea = document.querySelector("#savedArea");
const savedTaskList = document.querySelector("#savedTaskList");
const savedCount = document.querySelector("#savedCount");

document.querySelectorAll("[data-task-category]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-task-category]").forEach((chip) => {
      chip.classList.toggle("is-selected", chip === button);
    });
    selectedTaskCategory = button.dataset.taskCategory;
  });
});

drawTaskButton.addEventListener("click", () => {
  let availableTasks = selectedTaskCategory === "all"
    ? TASKS
    : TASKS.filter((task) => task.category === selectedTaskCategory);

  if (availableTasks.length > 1) {
    availableTasks = availableTasks.filter((task) => task.text !== lastTaskText);
  }

  const nextTask = availableTasks[Math.floor(Math.random() * availableTasks.length)];
  currentTask = nextTask;
  lastTaskText = nextTask.text;
  taskCategory.textContent = nextTask.category;
  taskText.textContent = nextTask.text;
  saveTaskButton.disabled = false;
  saveTaskButton.textContent = readArray(STORAGE.savedTasks).includes(nextTask.text) ? "✓ 已收藏" : "♡ 收藏";
});

function renderSavedTasks() {
  const tasks = readArray(STORAGE.savedTasks);
  savedCount.textContent = String(tasks.length);
  savedArea.hidden = tasks.length === 0;
  savedTaskList.replaceChildren();

  tasks.forEach((task, index) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    const removeButton = document.createElement("button");

    label.textContent = task;
    removeButton.type = "button";
    removeButton.textContent = "移除";
    removeButton.setAttribute("aria-label", `移除任务：${task}`);
    removeButton.addEventListener("click", () => {
      const updatedTasks = readArray(STORAGE.savedTasks).filter((_, taskIndex) => taskIndex !== index);
      localStorage.setItem(STORAGE.savedTasks, JSON.stringify(updatedTasks));
      renderSavedTasks();
      if (currentTask && !updatedTasks.includes(currentTask.text)) {
        saveTaskButton.textContent = "♡ 收藏";
      }
      showToast("已从清单移除");
    });

    item.append(label, removeButton);
    savedTaskList.append(item);
  });
}

saveTaskButton.addEventListener("click", () => {
  if (!currentTask) return;

  const saved = readArray(STORAGE.savedTasks);
  if (saved.includes(currentTask.text)) {
    showToast("这件事已经在你的清单里了");
    return;
  }

  saved.push(currentTask.text);
  localStorage.setItem(STORAGE.savedTasks, JSON.stringify(saved));
  renderSavedTasks();
  saveTaskButton.textContent = "✓ 已收藏";
  showToast("已加入我的任务清单");
});

renderSavedTasks();

// 每日签到和本周记录
const streakNumber = document.querySelector("#streakNumber");
const weekStrip = document.querySelector("#weekStrip");
const checkinButton = document.querySelector("#checkinButton");
const checkinStatus = document.querySelector("#checkinStatus");

function calculateStreak(checkins) {
  const checkedDays = new Set(checkins);
  const cursor = new Date();
  const today = localDateKey(cursor);

  if (!checkedDays.has(today)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (checkedDays.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function renderWeek(checkins) {
  const checkedDays = new Set(checkins);
  const todayKey = localDateKey();
  const today = new Date();
  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayOffset);
  weekStrip.replaceChildren();

  const weekdayNames = ["一", "二", "三", "四", "五", "六", "日"];
  weekdayNames.forEach((weekdayName, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const key = localDateKey(date);
    const day = document.createElement("div");
    const weekday = document.createElement("span");
    const dateNumber = document.createElement("strong");

    day.className = "week-day";
    if (checkedDays.has(key)) day.classList.add("is-checked");
    if (key === todayKey) day.classList.add("is-today");
    weekday.textContent = weekdayName;
    dateNumber.textContent = String(date.getDate());
    day.append(weekday, dateNumber);
    weekStrip.append(day);
  });
}

function renderCheckin() {
  const checkins = readArray(STORAGE.checkins);
  const checkedToday = checkins.includes(localDateKey());
  const streak = calculateStreak(checkins);

  streakNumber.textContent = String(streak);
  checkinButton.disabled = checkedToday;
  checkinButton.innerHTML = checkedToday
    ? "今天已签到 <span aria-hidden=\"true\">✓</span>"
    : "签到 +1 <span aria-hidden=\"true\">✦</span>";
  checkinStatus.textContent = checkedToday
    ? `今天已经记录好了，当前连续 ${streak} 天。`
    : (streak > 0 ? `你已经连续记录 ${streak} 天，今天继续吗？` : "今天也可以从一个小小的签到开始。");
  renderWeek(checkins);
}

checkinButton.addEventListener("click", () => {
  const checkins = readArray(STORAGE.checkins);
  const today = localDateKey();
  if (checkins.includes(today)) return;

  checkins.push(today);
  localStorage.setItem(STORAGE.checkins, JSON.stringify(checkins.slice(-365)));
  renderCheckin();
  showToast("今天的签到记下了 ✦");
});

renderCheckin();

// 今日心情
const moodStatus = document.querySelector("#moodStatus");
const moodButtons = [...document.querySelectorAll("[data-mood]")];

function renderMood() {
  const moods = readArray(STORAGE.moods);
  const todayMood = moods.find((entry) => entry.date === localDateKey());

  moodButtons.forEach((button) => {
    button.classList.toggle("is-selected", Boolean(todayMood && todayMood.mood === button.dataset.mood));
  });

  moodStatus.textContent = todayMood
    ? `今天记下的是「${todayMood.mood}」。谢谢你停下来感受一下。`
    : "今天的感受只记录在这台设备上。";
}

moodButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const moods = readArray(STORAGE.moods).filter((entry) => entry.date !== localDateKey());
    moods.push({ date: localDateKey(), mood: button.dataset.mood });
    localStorage.setItem(STORAGE.moods, JSON.stringify(moods.slice(-90)));
    renderMood();
    showToast(`今天的心情记成「${button.dataset.mood}」`);
  });
});

renderMood();

// 五分钟专注计时器
const FOCUS_SECONDS = 5 * 60;
let secondsRemaining = FOCUS_SECONDS;
let timerInterval = null;

const timerFace = document.querySelector("#timerFace");
const timerProgress = document.querySelector("#timerProgress");
const timerStartButton = document.querySelector("#timerStartButton");
const timerResetButton = document.querySelector("#timerResetButton");
const timerStatus = document.querySelector("#timerStatus");

function renderTimer() {
  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  timerFace.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  const elapsedPercent = ((FOCUS_SECONDS - secondsRemaining) / FOCUS_SECONDS) * 100;
  timerProgress.style.width = `${elapsedPercent}%`;
  timerStartButton.textContent = timerInterval ? "暂停" : (secondsRemaining === FOCUS_SECONDS ? "开始专注" : "继续");
}

timerStartButton.addEventListener("click", () => {
  if (timerInterval) {
    window.clearInterval(timerInterval);
    timerInterval = null;
    timerStatus.textContent = "计时暂停了，准备好后可以继续。";
    renderTimer();
    return;
  }

  if (secondsRemaining <= 0) secondsRemaining = FOCUS_SECONDS;
  timerStatus.textContent = "这五分钟，只做你刚才选的那件事。";
  timerInterval = window.setInterval(() => {
    secondsRemaining -= 1;
    if (secondsRemaining <= 0) {
      secondsRemaining = 0;
      window.clearInterval(timerInterval);
      timerInterval = null;
      timerStatus.textContent = "完成了。伸个懒腰，给自己一点掌声。";
      showToast("五分钟专注完成！");
    }
    renderTimer();
  }, 1000);
  renderTimer();
});

timerResetButton.addEventListener("click", () => {
  window.clearInterval(timerInterval);
  timerInterval = null;
  secondsRemaining = FOCUS_SECONDS;
  timerStatus.textContent = "准备好后，按下开始。";
  renderTimer();
});

renderTimer();
