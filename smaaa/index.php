<?php
// Smart Schedule — mobile first + OpenRouter
?>
<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Умное расписание</title>
  <link rel="stylesheet" href="assets/style.css?v=2200" />
</head>
<body>
  <div class="app-shell">
    <main class="phone-frame" id="phoneFrame">
      <header class="topbar">
        <h1 id="pageTitle">Ежедневные</h1>
        <button class="menu-btn" aria-label="Меню" type="button">
          <span></span><span></span><span></span>
        </button>
      </header>

      <section class="schedule-view" id="scheduleView" aria-hidden="true">
        <div class="schedule-month" id="scheduleMonth">Май 2026</div>

        <div class="week-calendar" id="weekCalendar"></div>
        <div class="week-indicator" id="weekIndicator"></div>

        <div class="schedule-divider"></div>

        <div class="ai-actions">
          <div class="ai-status" id="aiStatus"></div>
        </div>

        <div class="schedule-list" id="scheduleList"></div>

        <div class="ai-recommendation-card">
          <div class="ai-recommendation-title">Рекомендация от ИИ</div>
          <div class="ai-recommendation-text" id="aiRecommendation">
            Название задачи
          </div>

          <div class="ai-chat" id="aiChat">
            <textarea id="aiUserMessage" placeholder="Спроси ИИ: как лучше выполнить день, что перенести, как поменять расписание..."></textarea>
            <button id="aiAskBtn" type="button">Спросить</button>
          </div>
        </div>
      </section>

      <section class="task-list" id="taskList"></section>

      <button class="fab" id="openComposer" aria-label="Добавить задачу" type="button">+</button>

      <nav class="bottom-nav">
        <button class="tab active" data-page="daily" type="button">
          <img class="tab-svg" src="assets/icons/11.svg" alt="" />
          <span class="tab-label">Ежедневные</span>
        </button>
        <button class="tab" data-page="today" type="button">
          <img class="tab-svg" src="assets/icons/12.svg" alt="" />
          <span class="tab-label">Сегодня</span>
        </button>
        <button class="tab" data-page="habits" type="button">
          <img class="tab-svg" src="assets/icons/13.svg" alt="" />
          <span class="tab-label">Привычки</span>
        </button>
        <button class="tab" data-page="schedule" type="button">
          <img class="tab-svg" src="assets/icons/14.svg" alt="" />
          <span class="tab-label">Расписание</span>
        </button>
      </nav>

      <div class="sheet" id="composer" aria-hidden="true">
        <div class="sheet-card">
          <input id="taskTitle" placeholder="Название задачи" maxlength="80" autocomplete="off" />
          <textarea id="taskDescription" class="hidden-description" maxlength="300"></textarea>

          <div class="chips">
            <button class="chip" id="timeChip" type="button">Время</button>
            <button class="chip" id="dateChip" type="button">Дата</button>
            <button class="chip" id="attachmentChip" type="button">Вложение</button>
            <button class="chip" id="priorityChip" type="button">Приоритет</button>
          </div>

          <div class="extra-fields">
            <input id="taskTime" class="chip-panel" type="time" />
            <input id="taskDate" class="chip-panel" type="date" />
            <textarea id="taskAttachment" class="chip-panel" placeholder="Вложение текстом: детали, список, пояснения"></textarea>

            <div class="priority-row chip-panel">
              <button class="priority-btn active" data-priority="high" type="button">Высокая</button>
              <button class="priority-btn" data-priority="low" type="button">Низкая</button>
            </div>
          </div>

          <button class="mic" id="voiceBtn" aria-label="Голосовой ввод" type="button">
            <span class="mic-icon"></span>
          </button>
          <button class="send" id="saveTask" aria-label="Сохранить" type="button">
            <span class="send-icon">➤</span>
          </button>
          <button class="close-sheet" id="closeComposer" aria-label="Закрыть" type="button">×</button>
        </div>
      </div>
    </main>
  </div>

  <script src="assets/app.js?v=2200"></script>
</body>
</html>
