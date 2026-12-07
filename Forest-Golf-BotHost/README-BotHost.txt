FOREST GOLF — Telegram-бот, база и игровой сервер

1. Разверни этот проект на Bothost.ru как Node.js-приложение с HTTPS-доменом. Стартовая команда npm start (node server/index.js). Вкл. публичный HTTP-порт в панели, приложение слушает PORT на 0.0.0.0. При Docker-сборке используется Dockerfile.
2. В переменных BotHost задай BOT_TOKEN от BotFather и MINI_APP_URL с HTTPS-адресом фронтенда Wasmer. URL автоматически разрешается как Origin для API и WebSocket. Дополнительные Origins при необходимости задай в FOREST_ALLOWED_ORIGINS через запятые. Токен хранится только на BotHost.
3. Проверь https://ТВОЙ-ДОМЕН-BOTHOST/health. Затем напиши боту /start и нажми «Играть». Бот работает через long polling. Используй одного запущенного экземпляра на токен. Если на том же токене активен webhook, выключи его при переводе бота на polling.
4. Профили и победы пишутся в DATA_DIR/forest-golf.json. На BotHost DATA_DIR указывает на постоянный том /app/data. В health поле storage должно быть true. Активные комнаты находятся в памяти Node-процесса и сбрасываются при перезапуске.
5. Если прокси блокирует Upgrade, клиент автоматически переключается с WSS на HTTPS-опрос. WebSocket быстрее; оба варианта используют одни игровые комнаты.

Документация: https://bothost.ru/docs/
