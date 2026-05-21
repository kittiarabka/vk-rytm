const composer = document.getElementById("composer");
const openComposer = document.getElementById("openComposer");
const closeComposer = document.getElementById("closeComposer");
const saveTask = document.getElementById("saveTask");
const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskTime = document.getElementById("taskTime");
const taskDate = document.getElementById("taskDate");
const taskAttachment = document.getElementById("taskAttachment");
const taskList = document.getElementById("taskList");
const voiceBtn = document.getElementById("voiceBtn");
const pageTitle = document.getElementById("pageTitle");
const phoneFrame = document.getElementById("phoneFrame");
const scheduleView = document.getElementById("scheduleView");
const tabs = document.querySelectorAll(".tab");
const priorityButtons = document.querySelectorAll(".priority-btn");
const aiStatus = document.getElementById("aiStatus");
const scheduleList = document.getElementById("scheduleList");
const calendarScroll = document.getElementById("calendarScroll");
const weekCalendar = document.getElementById("weekCalendar");
const weekIndicator = document.getElementById("weekIndicator");
const scheduleMonthEl = document.getElementById("scheduleMonth");
const aiRecommendation = document.getElementById("aiRecommendation");
const aiUserMessage = document.getElementById("aiUserMessage");
const aiAskBtn = document.getElementById("aiAskBtn");

const pageNames = {
  daily: "Ежедневные",
  today: "Сегодня",
  habits: "Привычки",
  schedule: "Расписание",
};

const monthNames = [
  "Январь","Февраль","Март","Апрель","Май","Июнь",
  "Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"
];

const monthShort = [
  "янв","фев","мар","апр","май","июн",
  "июл","авг","сен","окт","ноя","дек"
];

let page = localStorage.getItem("smartSchedulePage") || "daily";
let selectedDate = localStorage.getItem("smartScheduleSelectedDate") || toDateKey(new Date());
let visibleMonthDate = new Date(`${selectedDate}T12:00:00`);
let tasks = JSON.parse(localStorage.getItem("smartScheduleTasks") || "[]");
let plannedSchedule = JSON.parse(localStorage.getItem("smartSchedulePlanByDate") || "{}");
let aiRecommendations = JSON.parse(localStorage.getItem("smartScheduleRecommendations") || "{}");
let editIndex = null;
let selectedPriority = "high";
let activeExtraField = null;
let aiTimer = null;
let aiInProgress = false;

const chipButtons = {
  time: document.getElementById("timeChip"),
  date: document.getElementById("dateChip"),
  attachment: document.getElementById("attachmentChip"),
  priority: document.getElementById("priorityChip"),
};

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateRu(dateKey) {
  const date = new Date(`${dateKey}T12:00:00`);
  return `${date.getDate()} ${monthShort[date.getMonth()]} ${date.getFullYear()}`;
}

function escapeHtml(text) {
  return String(text || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getPlanForDate(dateKey = selectedDate) {
  return Array.isArray(plannedSchedule[dateKey]) ? plannedSchedule[dateKey] : [];
}

function setPlanForDate(items, dateKey = selectedDate) {
  plannedSchedule[dateKey] = items;
  localStorage.setItem("smartSchedulePlanByDate", JSON.stringify(plannedSchedule));
}

function setRecommendation(text, dateKey = selectedDate) {
  aiRecommendations[dateKey] = text || "Добавь задачи — ИИ подскажет, как лучше построить день.";
  localStorage.setItem("smartScheduleRecommendations", JSON.stringify(aiRecommendations));
}

function renderRecommendation() {
  if (!aiRecommendation) return;
  aiRecommendation.textContent = aiRecommendations[selectedDate] || "Название задачи";
}

function taskBelongsToDate(task, dateKey = selectedDate) {
  if (task.page === "daily" || task.page === "habits") return true;
  if (!task.date) return dateKey === toDateKey(new Date());
  return task.date === dateKey;
}

function tasksForPage(currentPage = page) {
  return tasks
    .map((task, index) => ({ ...task, index }))
    .filter((task) => task.page === currentPage)
    .filter((task) => currentPage === "today" ? taskBelongsToDate(task) : true);
}

function scheduleSourceTasks(dateKey = selectedDate) {
  return tasks.filter((task) => ["daily", "today", "habits"].includes(task.page))
    .filter((task) => taskBelongsToDate(task, dateKey));
}

function saveTasks(options = { autoPlan: true }) {
  localStorage.setItem("smartScheduleTasks", JSON.stringify(tasks));
  renderTasks();
  renderCalendar();

  if (options.autoPlan) {
    scheduleAiRebuild();
  }
}

function sortByTime(items) {
  return [...items].sort((a, b) => {
    const at = a.time || "99:99";
    const bt = b.time || "99:99";
    return at.localeCompare(bt);
  });
}

function renderCalendar() {
  if (!weekCalendar) return;

  const weekdays = ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
  const selected = new Date(`${selectedDate}T12:00:00`);
  const selectedWeekday = (selected.getDay() + 6) % 7;
  const weekStart = new Date(selected);
  weekStart.setDate(selected.getDate() - selectedWeekday);

  if (scheduleMonthEl) {
    scheduleMonthEl.textContent = `${monthNames[selected.getMonth()]} ${selected.getFullYear()}`;
  }

  weekCalendar.innerHTML = "";

  weekdays.forEach((day) => {
    const el = document.createElement("div");
    el.className = "week-day-name";
    el.textContent = day;
    weekCalendar.appendChild(el);
  });

  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const key = toDateKey(d);
    const hasItems = tasks.some((task) => taskBelongsToDate(task, key));

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `week-day-number ${key === selectedDate ? "active" : ""} ${hasItems ? "has-items" : ""}`;
    btn.textContent = d.getDate();
    btn.dataset.date = key;

    btn.addEventListener("click", () => {
      selectedDate = key;
      localStorage.setItem("smartScheduleSelectedDate", selectedDate);
      renderCalendar();
      renderTasks();
      renderSchedule();
      scheduleAiRebuild();
    });

    weekCalendar.appendChild(btn);
  }

  if (weekIndicator) {
    const left = `calc((100% / 7) * ${selectedWeekday} + (100% / 14) - 35px)`;
    weekIndicator.style.marginLeft = left;
  }
}

function setPage(nextPage) {
  page = nextPage || "daily";
  localStorage.setItem("smartSchedulePage", page);

  pageTitle.textContent = pageNames[page] || "Ежедневные";

  tabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.page === page);
  });

  const isSchedule = page === "schedule";

  phoneFrame.classList.remove(
    "daily-page",
    "today-page",
    "habits-page",
    "schedule-page"
  );

  phoneFrame.classList.add(`${page}-page`);

  phoneFrame.classList.toggle("schedule-page", isSchedule);
  scheduleView.setAttribute("aria-hidden", String(!isSchedule));

  renderCalendar();
  renderTasks();
  setRecommendation("Лучше начать с задач с высоким приоритетом и оставить между делами небольшой перерыв.");
  renderSchedule();
}

function showExtraField(field) {
  activeExtraField = activeExtraField === field ? null : field;

  taskTime.classList.toggle("active", activeExtraField === "time");
  taskDate.classList.toggle("active", activeExtraField === "date");
  taskAttachment.classList.toggle("active", activeExtraField === "attachment");

  const priorityRow = document.querySelector(".priority-row");
  priorityRow.classList.toggle("active", activeExtraField === "priority");

  Object.entries(chipButtons).forEach(([name, button]) => {
    button.classList.toggle("active", activeExtraField === name);
  });
}

function resetExtraField() {
  activeExtraField = null;
  taskTime.classList.remove("active");
  taskDate.classList.remove("active");
  taskAttachment.classList.remove("active");
  document.querySelector(".priority-row").classList.remove("active");
  Object.values(chipButtons).forEach((button) => button.classList.remove("active"));
}

function setPriority(priority) {
  selectedPriority = priority;
  priorityButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.priority === priority);
  });
}

function openSheet(index = null) {
  editIndex = index;

  if (index !== null) {
    const task = tasks[index];
    taskTitle.value = task.title || "";
    taskDescription.value = "";
    taskTime.value = task.time || "";
    taskDate.value = task.date || selectedDate;
    taskAttachment.value = task.attachment || "";
    setPriority(task.priority || "high");
  } else {
    taskTitle.value = "";
    taskDescription.value = "";
    taskTime.value = "";
    taskDate.value = selectedDate;
    taskAttachment.value = "";
    setPriority("high");
  }

  resetExtraField();
  composer.classList.add("active");
  composer.setAttribute("aria-hidden", "false");
  setTimeout(() => taskTitle.focus(), 60);
}

function closeSheet() {
  composer.classList.remove("active");
  composer.setAttribute("aria-hidden", "true");
  taskTitle.value = "";
  taskDescription.value = "";
  taskTime.value = "";
  taskDate.value = "";
  taskAttachment.value = "";
  editIndex = null;
  setPriority("high");
  resetExtraField();
}

function renderTasks() {
  const visibleTasks = tasksForPage();
  taskList.innerHTML = "";

  if (!visibleTasks.length) {
    taskList.innerHTML = "";
    return;
  }

  visibleTasks.forEach((task) => {
    const item = document.createElement("div");
    item.className = `task-item ${task.done ? "done" : ""}`;

    const meta = [
      task.date && task.page === "today" ? formatDateRu(task.date) : "",
      task.time ? task.time : "",
      task.priority === "high" ? "Высокая" : "Низкая",
      task.attachment ? "вложение" : ""
    ].filter(Boolean).join(" · ");

    item.innerHTML = `
      <button class="check" type="button"></button>
      <div class="task-main">
        <div class="task-title">${escapeHtml(task.title)}</div>
        ${meta ? `<div class="task-meta">${escapeHtml(meta)}</div>` : ""}
        ${task.attachment ? `<div class="task-attachment">${escapeHtml(task.attachment)}</div>` : ""}
        <div class="task-line"></div>
      </div>
      <div class="task-actions">
        ${task.attachment ? `<button class="task-extra-toggle" type="button" aria-label="Показать вложение">⌄</button>` : ""}
        <button class="edit-btn" type="button" aria-label="Редактировать">✎</button>
        <button class="delete-btn" type="button" aria-label="Удалить">×</button>
      </div>
    `;

    const toggle = item.querySelector(".task-extra-toggle");
    if (toggle) {
      toggle.addEventListener("click", () => {
        item.classList.toggle("expanded");
        toggle.textContent = item.classList.contains("expanded") ? "⌃" : "⌄";
      });
    }

    item.querySelector(".edit-btn").addEventListener("click", () => {
      openSheet(task.index);
    });

    item.querySelector(".delete-btn").addEventListener("click", () => {
      tasks.splice(task.index, 1);
      saveTasks();
    });

    item.querySelector(".check").addEventListener("click", () => {
      tasks[task.index].done = !tasks[task.index].done;
      saveTasks();
    });

    taskList.appendChild(item);
  });
}

function renderSchedule() {
  scheduleList.innerHTML = "";
  const plan = getPlanForDate();

  if (!plan.length) {
    scheduleList.innerHTML = `<div class="ai-status">Добавь дела на ${formatDateRu(selectedDate)} — расписание соберётся автоматически.</div>`;
    return;
  }

  const sorted = sortByTime(plan);

  sorted.forEach((item) => {
    const originalIndex = plan.findIndex((scheduleItem) =>
      scheduleItem.id === item.id ||
      (scheduleItem.sourceId && scheduleItem.sourceId === item.sourceId) ||
      (!scheduleItem.sourceId && scheduleItem.title === item.title && scheduleItem.time === item.time)
    );

    const row = document.createElement("div");
    row.className = `schedule-item ${item.done ? "done" : ""} ${item.type === "free" ? "free-time" : ""} category-${item.category || "today"}`;

    const priorityClass = item.priority === "high" ? "priority-high" : "priority-low";

    row.innerHTML = `
      <button class="schedule-check" type="button" aria-label="Отметить выполненным"></button>
      <div class="schedule-time">${escapeHtml(item.time || "—")}</div>
      <div>
        <div class="schedule-title ${priorityClass}">${escapeHtml(item.title || "Без названия")}</div>
        ${item.details ? `<div class="schedule-details">${escapeHtml(item.details)}</div>` : ""}
      </div>
    `;

    row.querySelector(".schedule-check").addEventListener("click", () => {
      if (originalIndex !== -1 && plan[originalIndex].type !== "free") {
        plan[originalIndex].done = !plan[originalIndex].done;
        setPlanForDate(plan);
        renderSchedule();
      }
    });

    scheduleList.appendChild(row);
  });
}

function scheduleAiRebuild() {
  clearTimeout(aiTimer);

  if (!scheduleSourceTasks().length) {
    setPlanForDate([]);
    renderSchedule();
    aiStatus.textContent = "";
    setRecommendation("Добавь задачи — ИИ подскажет, как лучше построить день.");
    renderRecommendation();
    return;
  }

  aiStatus.textContent = "Расписание обновляется...";
  aiTimer = setTimeout(buildAiSchedule, 700);
}

function fallbackSchedule() {
  const source = scheduleSourceTasks().map((task) => ({
    id: crypto.randomUUID(),
    sourceId: task.id,
    time: task.time || "",
    title: task.title,
    category: task.page || "today",
    details: [task.description, task.attachment].filter(Boolean).join("\n"),
    priority: task.priority || "low",
    type: "task",
    done: Boolean(task.done)
  }));

  setPlanForDate(sortByTime(source));
  renderSchedule();
}

async function buildAiSchedule() {
  if (aiInProgress) return;

  const todayTasks = tasks
    .filter((task) => task.page === "today" && taskBelongsToDate(task))
    .map((task) => ({ ...task, category: "today" }));

  const dailyTasks = tasks
    .filter((task) => task.page === "daily")
    .map((task) => ({ ...task, category: "daily" }));

  const normalizedHabits = tasks
    .filter((task) => task.page === "habits")
    .map((task) => ({ ...task, category: "habits" }));

  const allTasks = [...todayTasks, ...dailyTasks];

  if (!allTasks.length && !normalizedHabits.length) {
    setPlanForDate([]);
    renderSchedule();
    aiStatus.textContent = "";
    return;
  }

  aiInProgress = true;
  aiStatus.textContent = "ИИ составляет расписание...";

  try {
    const response = await fetch("api.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        mode: "plan",
        day: selectedDate,
        tasks: allTasks,
        habits: normalizedHabits,
        schedule: getPlanForDate()
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Ошибка OpenRouter");
    }

    const newPlan = Array.isArray(data.schedule) ? data.schedule.map((item) => ({
      id: crypto.randomUUID(),
      time: item.time || "",
      title: item.title || "",
      details: item.details || "",
      priority: item.priority === "high" ? "high" : "low",
      type: item.type === "free" ? "free" : "task",
      category: item.category || "today",
      done: false
    })) : [];

    setPlanForDate(sortByTime(newPlan));
    aiStatus.textContent = data.summary || "Расписание обновлено.";
    setRecommendation(data.recommendation || data.summary || "Начни с самого важного, а свободные окна оставь для отдыха.");
    renderSchedule();
  } catch (error) {
    aiStatus.textContent = "ИИ недоступен, показан локальный порядок.";
    fallbackSchedule();
  } finally {
    aiInProgress = false;
  }
}

function cleanVoiceText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/\b(короче|в общем|ну|типа|как бы|блин|вот|значит|это|то есть|ээ|эм)\b/gi, " ")
    .replace(/\b(ебейший|ахуенный|охуенный|пиздец|блять|блядь|нахуй|сука|херовый|мега|ультра)\b/gi, " ")
    .replace(/\b(очень сильно|капец как|прям очень)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function fallbackParseVoice(text) {
  const timeMatch = text.match(/([01]?\d|2[0-3])[:. ]([0-5]\d)/);
  const time = timeMatch ? `${timeMatch[1].padStart(2, "0")}:${timeMatch[2]}` : "";

  const cleaned = cleanVoiceText(text)
    .replace(/сегодня|мне|надо|нужно|будет|в\s+([01]?\d|2[0-3])[:. ]([0-5]\d)/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const beforeReason = cleaned.split(/потому что|чтобы|так как/i)[0].trim();

  let title = beforeReason
    .replace(/я хочу|хочу|мне нужно|надо|нужно|сегодня|завтра/gi, " ")
    .replace(/потому что.*/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (/хлеб|продукт|магазин/i.test(cleaned)) {
    title = "Сходить в магазин";
  }

  if (!title) title = beforeReason || cleaned || text;

  title = title
    .split(" ")
    .slice(0, 4)
    .join(" ");

  let attachment = cleaned
    .replace(/я хочу|хочу|мне нужно|надо|нужно|сегодня|завтра/gi, " ")
    .replace(/потому что.*/gi, " ")
    .replace(/я голодная|я голоден|голодная|голоден|хочу кушать|хочу есть/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (/бел(ый|ого|ым)?\s+хлеб/i.test(cleaned)) {
    attachment = "Купить белый хлеб";
  } else if (/хлеб/i.test(cleaned)) {
    attachment = "Купить хлеб";
  }

  return {
    title,
    description: "",
    time,
    priority: /важно|срочно|приоритет|обязательно/i.test(text) ? "high" : "low",
    attachment: attachment || beforeReason
  };
}

async function parseVoiceWithAi(text) {
  try {
    const response = await fetch("api.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        mode: "parse_voice",
        text
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Ошибка разбора голоса");
    }

    return {
      title: data.title || "",
      description: "",
      time: data.time || "",
      priority: data.priority === "high" ? "high" : "low",
      attachment: data.attachment || data.description || ""
    };
  } catch (error) {
    return fallbackParseVoice(text);
  }
}

async function applyVoiceText(text) {
  const parsed = await parseVoiceWithAi(text);

  if (parsed.title) taskTitle.value = parsed.title;
  taskDescription.value = "";
  const attachmentText = parsed.attachment || "";
  if (parsed.time) taskTime.value = parsed.time;
  if (attachmentText) taskAttachment.value = attachmentText;
  setPriority(parsed.priority || "low");

  if (parsed.time) {
    showExtraField("time");
  } else if (parsed.attachment) {
    showExtraField("attachment");
  }
}


async function askAiAssistant() {
  const message = aiUserMessage ? aiUserMessage.value.trim() : "";

  if (!message) return;

  if (aiAskBtn) aiAskBtn.disabled = true;
  if (aiRecommendation) aiRecommendation.textContent = "ИИ думает...";

  try {
    const response = await fetch("api.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        mode: "chat",
        day: selectedDate,
        message,
        tasks: scheduleSourceTasks(),
        schedule: getPlanForDate()
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Ошибка ИИ");
    }

    const answer = data.answer || "Готово.";
    setRecommendation(answer);
    renderRecommendation();

    if (Array.isArray(data.updated_schedule)) {
      const updated = data.updated_schedule.map((item) => ({
        id: crypto.randomUUID(),
        time: item.time || "",
        title: item.title || "",
        details: item.details || "",
        priority: item.priority === "high" ? "high" : "low",
        type: item.type === "free" ? "free" : "task",
        category: item.category || "today",
        done: false
      }));

      setPlanForDate(sortByTime(updated));
      renderSchedule();
    }

    if (aiUserMessage) aiUserMessage.value = "";
  } catch (error) {
    setRecommendation("ИИ сейчас недоступен. Попробуй переформулировать вопрос или проверить OpenRouter API.");
    renderRecommendation();
  } finally {
    if (aiAskBtn) aiAskBtn.disabled = false;
  }
}

if (aiAskBtn) {
  aiAskBtn.addEventListener("click", askAiAssistant);
}

if (aiUserMessage) {
  aiUserMessage.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      askAiAssistant();
    }
  });
}


openComposer.addEventListener("click", () => openSheet());
closeComposer.addEventListener("click", closeSheet);

composer.addEventListener("click", (event) => {
  if (event.target === composer) closeSheet();
});

saveTask.addEventListener("click", () => {
  const title = taskTitle.value.trim();
  const description = "";
  const time = taskTime.value;
  const date = taskDate.value || selectedDate;
  const attachment = taskAttachment.value.trim();

  if (!title) return;

  const existingId = editIndex !== null ? tasks[editIndex].id : null;

  const task = {
    id: existingId || crypto.randomUUID(),
    title,
    description,
    time,
    date,
    attachment,
    priority: selectedPriority,
    page,
    category: page,
    done: editIndex !== null ? Boolean(tasks[editIndex].done) : false
  };

  if (editIndex !== null) {
    tasks[editIndex] = { ...tasks[editIndex], ...task, page: tasks[editIndex].page };
  } else {
    tasks.push(task);
  }

  saveTasks();
  closeSheet();
});

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    setPage(tab.dataset.page);
  });
});

chipButtons.time.addEventListener("click", () => showExtraField("time"));
chipButtons.date.addEventListener("click", () => showExtraField("date"));
chipButtons.attachment.addEventListener("click", () => showExtraField("attachment"));
chipButtons.priority.addEventListener("click", () => showExtraField("priority"));

priorityButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setPriority(button.dataset.priority);
  });
});


if (weekCalendar) {
  let touchStartX = 0;

  weekCalendar.addEventListener("touchstart", (event) => {
    touchStartX = event.touches[0].clientX;
  }, { passive: true });

  weekCalendar.addEventListener("touchend", (event) => {
    const diff = event.changedTouches[0].clientX - touchStartX;

    if (Math.abs(diff) > 45) {
      const d = new Date(`${selectedDate}T12:00:00`);
      d.setDate(d.getDate() + (diff < 0 ? 7 : -7));
      selectedDate = toDateKey(d);
      localStorage.setItem("smartScheduleSelectedDate", selectedDate);
      renderCalendar();
      renderTasks();
      renderSchedule();
      scheduleAiRebuild();
    }
  });
}

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = "ru-RU";
  recognition.continuous = false;
  recognition.interimResults = false;

  voiceBtn.addEventListener("click", () => {
    recognition.start();
    voiceBtn.classList.add("recording");
  });

  recognition.addEventListener("result", async (event) => {
    const text = event.results[0][0].transcript.trim();
    await applyVoiceText(text);
  });

  recognition.addEventListener("end", () => {
    voiceBtn.classList.remove("recording");
  });
} else {
  voiceBtn.addEventListener("click", () => {
    alert("Голосовой ввод работает только в Chrome через localhost или HTTPS.");
  });
}

tasks = tasks.map((task) => ({
  id: task.id || crypto.randomUUID(),
  priority: task.priority || "low",
  date: task.date || selectedDate,
  done: Boolean(task.done),
  ...task
}));
localStorage.setItem("smartScheduleTasks", JSON.stringify(tasks));

setPage(page);

if (scheduleSourceTasks().length && !getPlanForDate().length) {
  scheduleAiRebuild();
}
