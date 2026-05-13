# УКД AI-Ментор

Цей Telegram-бот створений для допомоги студентам у навчанні. Він виступає в ролі AI-ментора: проводить рев'ю коду, знаходить баги, генерує практичні завдання для тренування та надає швидкий доступ до університетського розкладу і журналу оцінок.

## ⚙️ Логіка роботи бота та архітектура

Нижче наведена діаграма, яка ілюструє, як бот обробляє запити користувача та взаємодіє з Google Generative AI (Gemini):

```mermaid
graph TD
    User([Користувач])
    Bot[Telegram Бот]
    AI[Google Generative AI API]
    ExternalLinks[Зовнішні посилання]
    
    User -->|/start| Bot
    User -->|📅 Мій Розклад| Bot
    User -->|📊 Журнал Оцінок| Bot
    User -->|💻 Ревʼю Коду| Bot
    User -->|🏋️ Тренування| Bot
    User -->|Тренуй: тема| Bot
    User -->|Текст / Код| Bot
    User -->|Фото / Документ| Bot

    %% Start Command
    Bot -->|/start| BotStart[Надіслати привітальне повідомлення та головне меню]
    
    %% Menu Buttons
    Bot -->|📅 Мій Розклад| BotSchedule[Надіслати посилання на розклад]
    BotSchedule -.-> ExternalLinks
    
    Bot -->|📊 Журнал Оцінок| BotGrades[Надіслати посилання на журнал оцінок]
    BotGrades -.-> ExternalLinks
    
    Bot -->|💻 Ревʼю Коду| BotReviewInstr[Надіслати інструкції для рев'ю коду]
    Bot -->|🏋️ Тренування| BotTrainInstr[Надіслати інструкції для тренування]

    %% Generate Practice Task
    Bot -->|Тренуй: тема| BotTrainProcess[Надіслати: ⏳ Готую завдання...]
    BotTrainProcess --> AITaskGen[Згенерувати завдання]
    AITaskGen -->|Промпт: Ти викладач...| AI
    AI -->|Згенероване завдання| AITaskGen
    AITaskGen --> BotTaskSend[Надіслати завдання]

    %% Analyze Text/Code
    Bot -->|Текст / Код| BotCodeProcess[Надіслати: 🔍 Аналізую...]
    BotCodeProcess --> AICodeReview[Проаналізувати текст/код]
    AICodeReview -->|Промпт: Проаналізуй цей текст...| AI
    AI -->|Результат аналізу| AICodeReview
    AICodeReview --> BotSendReview[Надіслати результат рев'ю]

    %% Handle Photos/Documents
    Bot -->|Фото / Документ| BotFileProcess[Завантажити та обробити файл]
    BotFileProcess --> AIFileReview[Провести детальне рев'ю]
    AIFileReview -->|Промпт: Проведи рев'ю + файл| AI
    AI -->|Звіт про рев'ю| AIFileReview
    AIFileReview --> BotSendFileReview[Надіслати результат рев'ю]
```

## 🚀 Запуск
1. Клонуйте репозиторій.
2. Встановіть залежності: `npm install`
3. Створіть файл `.env` та додайте ваші ключі: `TELEGRAM_BOT_TOKEN` та `GEMINI_API_KEY`.
4. Запустіть бота: `node index.js`
