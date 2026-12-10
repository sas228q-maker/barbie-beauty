/* Настройки приёма заявок для сайта Barbie Beauty.
   Файл публичный - токен виден в исходнике. Бот умеет только писать владельцу,
   поэтому риск ограничен спамом. При необходимости токен перевыпускается
   у @BotFather командой /revoke.

   chat сейчас = аккаунт заказчика (тестовый режим).
   Когда студия нажмёт Start у бота - заменить на её chat_id. */
window.SH_LEAD = {
  /* endpoint — адрес серверной функции на Cloudflare Pages.
     Пусто = форма шлёт напрямую в Telegram (режим GitHub Pages).
     Когда Cloudflare заработает, поставить: endpoint: "/api/lead",
     и тогда токен ниже можно удалить совсем. */
  endpoint: "",
  token: "9099298409:AAGfMNP5OfPbxDNOAJdhxfXj-BVOKujO1Ec",
  chat: "6388838960",
  bot: "barbiebeautydubno_bot",
  owner: "Sanik9991"
};
