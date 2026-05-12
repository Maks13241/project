require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({ 
    model: "gemini-2.5-flash", // Можеш змінити на gemini-flash-latest
    systemInstruction: "Ти — досвідчений Senior Developer і ментор Максима Тарасенка. Твоя мета: робити рев'ю коду, знаходити баги, а також генерувати практичні завдання для навчання. Відповідай чітко, професійно, структуруй відповіді, використовуй markdown для коду."
});

// Налаштування списку команд у меню
bot.setMyCommands([
    { command: '/start', description: 'Головне меню' },
    { command: '/clear', description: 'Очистити контекст діалогу' }
]);

// Головне меню (Keyboard) - додано кнопку Тренування
const mainMenu = {
    reply_markup: {
        keyboard: [
            ['📅 Мій Розклад', '📊 Журнал Оцінок'],
            ['💻 Ревʼю Коду', '🏋️ Тренування']
        ],
        resize_keyboard: true
    }
};

bot.onText(/\/start/, (msg) => {
    bot.sendMessage(msg.chat.id, `Вітаю, Максиме! Я твій AI-ментор з програмування. \n\nЧим займемося сьогодні? Перевіримо твій код чи потренуємо нові навички?`, mainMenu);
});

bot.onText(/\/clear/, async (msg) => {
    const chatId = msg.chat.id;
    try { await bot.deleteMessage(chatId, msg.message_id); } catch (e) {}
    bot.sendMessage(chatId, "🧹 Діалог скинуто. Готовий до нових завдань!", mainMenu);
});

bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text;

    if (!text) return; // Файли обробляються окремо

    // 1. Обробка статичних кнопок
    if (text === '📅 Мій Розклад') {
        return bot.sendMessage(chatId, "🔗 Твій актуальний розклад занять:\nhttp://195.162.83.28/cgi-bin/timetable.cgi");
    }
    
    if (text === '📊 Журнал Оцінок') {
        return bot.sendMessage(chatId, "🔗 Твій електронний журнал (Google Sheets):\nhttps://docs.google.com/spreadsheets/d/1Vu7IuJJzv97DpIlKo5RakYYlo0-FD6WpMvbCAlaDwq4/edit?gid=443306814#gid=443306814");
    }

    if (text === '💻 Ревʼю Коду') {
        return bot.sendMessage(chatId, "💡 **Як працює Code Review:**\nПросто встав шматок коду в чат, надішли файл (.js, .py, .html тощо) або скріншот екрана. Я знайду помилки і поясню, як їх виправити.", { parse_mode: 'Markdown' });
    }

    // 2. ІНСТРУКЦІЯ ДЛЯ ТРЕНУВАННЯ
    if (text === '🏋️ Тренування') {
        return bot.sendMessage(chatId, "💪 **Режим Тренажера!**\n\nЩоб отримати завдання, напиши мені слово `Тренуй:` і додай тему.\n\n*Приклади:*\n`Тренуй: цикли for у JavaScript`\n`Тренуй: запити SQL SELECT`\n`Тренуй: верстка Flexbox`\n\nЯ згенерую умову, а ти потім скинеш мені код на перевірку!", { parse_mode: 'Markdown' });
    }

    // 3. ГЕНЕРАЦІЯ ЗАВДАННЯ (якщо текст починається з "Тренуй:")
    if (text.toLowerCase().startsWith('тренуй:')) {
        const topic = text.substring(7).trim(); // Вирізаємо все, що після слова "Тренуй:"
        bot.sendMessage(chatId, `⏳ Готую цікаве завдання на тему: *${topic}*...`, { parse_mode: 'Markdown' });
        
        try {
            const prompt = `Ти викладач з програмування. Студент хоче потренуватися. Тема: "${topic}".
            Згенеруй ОДНЕ практичне завдання середньої складності.
            Обов'язкова структура відповіді:
            🎯 **Мета:** (коротко що зробити)
            📝 **Умова:** (детальний опис задачі)
            💻 **Стартовий код:** (дай шаблон коду, який студент має доповнити, використовуй markdown)
            💡 **Підказка:** (натяк на вирішення, але без прямої відповіді)
            Наприкінці напиши: "Чекаю на твоє рішення! Просто надішли мені свій код сюди."`;

            const result = await model.generateContent(prompt);
            return bot.sendMessage(chatId, result.response.text(), { parse_mode: 'Markdown' });
        } catch (e) {
            console.error(e);
            return bot.sendMessage(chatId, "⚠️ Не вдалося згенерувати завдання. Спробуй ще раз.");
        }
    }

    // 4. РЕВ'Ю КОДУ АБО ЧАТ (якщо це просто текст або код від юзера)
    if (!text.startsWith('/')) {
        bot.sendMessage(chatId, "🔍 Аналізую твій код / повідомлення...");
        try {
            const prompt = `Проаналізуй цей текст або код. Якщо це рішення задачі - перевір його, скажи чи правильно, і покажи кращий варіант. Якщо це код з помилкою - знайди її. Ось текст:\n\n${text}`;
            const result = await model.generateContent(prompt);
            bot.sendMessage(chatId, result.response.text(), { parse_mode: 'Markdown' });
        } catch (e) {
            console.error(e);
            bot.sendMessage(chatId, "⚠️ ШІ зараз перевантажений. Спробуй ще раз через 20 секунд.");
        }
    }
});

// Функція обробки файлів (для перевірки коду з файлу/фото)
async function processCodeMaterial(chatId, fileId, mimeType) {
    bot.sendMessage(chatId, "🛠 Читаю файл... Роблю рев'ю коду.");
    try {
        const link = await bot.getFileLink(fileId);
        const response = await axios.get(link, { responseType: 'arraybuffer' });
        const buffer = Buffer.from(response.data);

        const prompt = `Проведи детальне Code Review цього файлу/зображення.
1. Опиши, що робить цей код.
2. Знайди синтаксичні або логічні помилки.
3. Надай виправлений варіант коду у форматі Markdown.
4. Дай поради щодо оптимізації (чистота коду, безпека).`;

        const filePart = { inlineData: { data: buffer.toString("base64"), mimeType } };
        const result = await model.generateContent([prompt, filePart]);
        
        bot.sendMessage(chatId, result.response.text(), { parse_mode: 'Markdown' });
    } catch (error) {
        console.error(error);
        if (error.status === 429) {
            bot.sendMessage(chatId, "⏳ Занадто багато запитів. Почекай 30 секунд і спробуй ще раз.");
        } else {
            bot.sendMessage(chatId, "❌ Не вдалося прочитати файл. Переконайся, що це текстовий формат або чітке фото.");
        }
    }
}

// Слухачі файлів
bot.on('photo', (msg) => processCodeMaterial(msg.chat.id, msg.photo[msg.photo.length - 1].file_id, "image/jpeg"));
bot.on('document', (msg) => {
    const allowedMimeTypes = ['text/plain', 'application/pdf', 'application/json', 'text/html', 'text/javascript'];
    if (allowedMimeTypes.includes(msg.document.mime_type) || !msg.document.mime_type) {
        const mime = msg.document.mime_type || "text/plain"; 
        processCodeMaterial(msg.chat.id, msg.document.file_id, mime);
    } else {
        bot.sendMessage(msg.chat.id, "⚠️ Будь ласка, надсилайте файли у текстових форматах (.txt, .js, .py, .html тощо) або як скріншоти.");
    }
});

console.log("🚀 УКД AI-Ментор з тренажером запущено!");
