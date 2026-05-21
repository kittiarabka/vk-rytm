<?php
header('Content-Type: application/json; charset=utf-8');

$apiKey = getenv('OPENROUTER_API_KEY');

if (!$apiKey) {
  http_response_code(500);
  echo json_encode([
    'error' => 'OPENROUTER_API_KEY не задан. В MAMP добавьте ключ в переменные окружения или временно пропишите его в api.php.'
  ], JSON_UNESCAPED_UNICODE);
  exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$mode = $input['mode'] ?? 'plan';

if ($mode === 'chat') {
  $message = trim($input['message'] ?? '');
  $tasks = $input['tasks'] ?? [];
  $schedule = $input['schedule'] ?? [];
  $day = trim($input['day'] ?? 'сегодня');

  if ($message === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Пустой вопрос для ИИ'], JSON_UNESCAPED_UNICODE);
    exit;
  }

  $systemPrompt = <<<PROMPT
Ты дружелюбный AI-помощник в приложении умного расписания.
Пользователь может просить:
- дать совет по дню;
- поменять порядок дел;
- предложить, что перенести;
- объяснить, как лучше выполнить задачи;
- разгрузить день;
- добавить больше свободного времени.

Отвечай по-русски, коротко и полезно.

Если пользователь просит именно поменять расписание, верни JSON:
{
  "answer": "короткое объяснение",
  "updated_schedule": [
    {
      "time": "09:00",
      "title": "Название",
      "details": "детали",
      "priority": "high",
      "type": "task",
      "category": "today"
    }
  ]
}

Если пользователь просит просто совет, updated_schedule верни null.

Ответ строго JSON без markdown.
PROMPT;

  $userPayload = [
    'day' => $day,
    'message' => $message,
    'tasks' => $tasks,
    'schedule' => $schedule
  ];

  $payload = [
    'model' => 'openai/gpt-4o-mini',
    'messages' => [
      ['role' => 'system', 'content' => $systemPrompt],
      ['role' => 'user', 'content' => json_encode($userPayload, JSON_UNESCAPED_UNICODE)]
    ],
    'temperature' => 0.35
  ];
} elseif ($mode === 'parse_voice') {
  $text = trim($input['text'] ?? '');

  if ($text === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Пустой текст голосового ввода'], JSON_UNESCAPED_UNICODE);
    exit;
  }

  $systemPrompt = <<<PROMPT
Ты парсер голосового ввода для задач.

Пользователь говорит живой речью на русском. Твоя задача — максимально очистить речь от мусора и оставить только полезный смысл.

Полностью игнорируй:
- слова-паразиты: "короче", "ну", "типа", "в общем", "как бы", "вот", "значит", "то есть";
- мат и эмоциональные усилители;
- эмоции/состояния пользователя, если они не влияют на задачу: "я голодная", "я устала", "мне лень", "я очень хочу";
- лишние объяснения причины.

Оставляй только реально важные уточнения:
- что именно купить/сделать;
- место;
- время;
- конкретные параметры: "белый хлеб", "2 литра молока", "аптека возле дома", "документы";
- дедлайны и обязательность.

Нужно выделить:
- title: короткое главное действие, 2-5 слов. Без деталей. Пример: "Сходить в магазин".
- description: всегда пустая строка.
- time: время в формате HH:MM, если оно есть, иначе пустая строка.
- priority: high, если сказано "срочно", "важно", "обязательно", "дедлайн", иначе low.
- attachment: чистое полезное уточнение. Без мусора, эмоций и причин. Пример: "Купить белый хлеб".

Примеры:

Фраза:
"короче я сегодня в 15:00 хочу сходить в магазин потому что я голодная и купить белый хлеб"
Ответ:
{
  "title": "Сходить в магазин",
  "description": "",
  "time": "15:00",
  "priority": "low",
  "attachment": "Купить белый хлеб"
}

Фраза:
"блин мне срочно надо завтра в 10 30 забрать документы из универа потому что я туплю"
Ответ:
{
  "title": "Забрать документы",
  "description": "",
  "time": "10:30",
  "priority": "high",
  "attachment": "Забрать документы из университета"
}

Верни СТРОГО валидный JSON без markdown.

Пример:
Фраза: "короче я хочу сходить в магазин за хлебом сегодня в 15:00 потому что я очень сильно хочу кушать"
Ответ:
{
  "title": "Сходить в магазин",
  "description": "",
  "time": "15:00",
  "priority": "low",
  "attachment": "Сходить в магазин за хлебом. Купить еду."
}
PROMPT;

  $payload = [
    'model' => 'openai/gpt-4o-mini',
    'messages' => [
      ['role' => 'system', 'content' => $systemPrompt],
      ['role' => 'user', 'content' => $text]
    ],
    'temperature' => 0.2
  ];
} else {
  $tasks = $input['tasks'] ?? [];
  $habits = $input['habits'] ?? [];
  $currentSchedule = $input['schedule'] ?? [];
  $day = trim($input['day'] ?? 'сегодня');

  if (!is_array($tasks) || count($tasks) === 0) {
    http_response_code(400);
    echo json_encode(['error' => 'Нет задач для планирования'], JSON_UNESCAPED_UNICODE);
    exit;
  }

  $userPayload = [
    'day' => $day,
    'tasks' => $tasks,
    'daily_habits' => $habits,
    'current_schedule' => $currentSchedule
  ];

  $systemPrompt = <<<PROMPT
Ты AI-планировщик дня. Нужно составить удобное расписание на русском языке.

Правила:
1. Учитывай все задачи пользователя.
2. Ежедневные дела — это обязательные базовые потребности человека:
еда, вода, отдых, душ, лекарства, сон и другие повторяющиеся вещи.
Их обязательно оставляй в расписании каждый день.

3. Привычки — это развитие человека:
спорт, чтение, рисование, английский, прогулка, медитация и т.д.
Если у привычки нет времени — ставь её в свободное окно автоматически.
3. Учитывай уже существующие дела в расписании.
4. Приоритет бывает только high или low.
5. Сначала ставь high-приоритет.
6. Если у задачи есть время, старайся сохранить его.
7. Если времени нет, подбери реалистичный слот.
8. Учитывай date у каждой задачи. Составляй расписание только для выбранной даты, если она передана.
9. Ежедневные дела и привычки можно повторять каждый день, если у них нет конкретной даты.
8. Не придумывай лишние дела.
9. Обязательно добавляй свободное время между делами, если есть окна.
10. Свободное время возвращай как обычный пункт расписания с type: "free".
11. Ответ верни СТРОГО валидным JSON без markdown.

Формат:
{
  "summary": "короткий комментарий",
  "recommendation": "короткая полезная рекомендация по дню: как лучше выполнить задачи, где сделать перерыв, что поставить первым",
  "schedule": [
    {
      "time": "09:00",
      "title": "Название",
      "details": "описание/вложение/контекст",
      "priority": "high",
      "type": "task",
      "category": "daily"
    },
    {
      "time": "12:30",
      "title": "Свободное время",
      "details": "Можно отдохнуть или оставить буфер",
      "priority": "low",
      "type": "free",
      "category": "free"
    }
  ]
}
PROMPT;

  $payload = [
    'model' => 'openai/gpt-4o-mini',
    'messages' => [
      ['role' => 'system', 'content' => $systemPrompt],
      ['role' => 'user', 'content' => json_encode($userPayload, JSON_UNESCAPED_UNICODE)]
    ],
    'temperature' => 0.35
  ];
}

$ch = curl_init('https://openrouter.ai/api/v1/chat/completions');

curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_POST => true,
  CURLOPT_HTTPHEADER => [
    'Content-Type: application/json',
    'Authorization: Bearer ' . $apiKey,
    'HTTP-Referer: http://localhost',
    'X-Title: Smart Schedule'
  ],
  CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE)
]);

$response = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);

if ($response === false) {
  http_response_code(500);
  echo json_encode(['error' => curl_error($ch)], JSON_UNESCAPED_UNICODE);
  exit;
}

$data = json_decode($response, true);

if ($code >= 400) {
  http_response_code($code);
  echo json_encode([
    'error' => $data['error']['message'] ?? 'OpenRouter error'
  ], JSON_UNESCAPED_UNICODE);
  exit;
}

$content = $data['choices'][0]['message']['content'] ?? '';
$decoded = json_decode($content, true);

if (!is_array($decoded)) {
  echo json_encode([
    'summary' => 'OpenRouter вернул текстовый ответ',
    'schedule' => [],
    'raw' => $content
  ], JSON_UNESCAPED_UNICODE);
  exit;
}

echo json_encode($decoded, JSON_UNESCAPED_UNICODE);


/*
VOICE CLEANUP UPGRADE:
AI now aggressively removes filler words, swearing, exaggeration and extracts only core intent.
*/
