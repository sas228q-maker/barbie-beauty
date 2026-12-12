/**
 * Воркер для сайта Barbie Beauty.
 *
 * Что делает:
 *   POST /api/lead  — принимает заявку с формы и отправляет в Telegram
 *   всё остальное   — отдаёт статические файлы сайта
 *
 * Зачем серверная часть: токен бота лежит в секретах Cloudflare
 * (TG_TOKEN, TG_CHAT) и в браузер не попадает.
 */

const MAX_LEN = 300;
const RATE_LIMIT = 5;          // заявок в минуту с одного IP
const hits = new Map();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function clean(v) {
  return typeof v === "string" ? v.trim().slice(0, MAX_LEN) : "";
}

function rateLimited(ip) {
  const now = Date.now();
  const win = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  win.push(now);
  hits.set(ip, win);
  return win.length > RATE_LIMIT;
}

function buildText(data) {
  const kind = data.kind === "booking" ? "booking" : "callback";
  const lines = [
    kind === "booking" ? "ЗАЯВКА: запис на послугу" : "ЗАЯВКА: передзвонити",
    "",
    "Імʼя: " + (clean(data.name) || "-"),
    "Телефон: " + (clean(data.phone) || "-"),
  ];
  if (kind === "booking") {
    const list = Array.isArray(data.services)
      ? data.services.map(clean).filter(Boolean)
      : [];
    if (list.length > 1) {
      lines.push("Послуги (" + list.length + "):");
      list.forEach((s) => lines.push("  - " + s));
    } else if (list.length === 1 || data.service) {
      lines.push("Послуга: " + (list[0] || clean(data.service)));
    }
    if (data.master) lines.push("Майстер: " + clean(data.master));
    if (data.date) lines.push("Дата: " + clean(data.date));
    if (data.time) lines.push("Час: " + clean(data.time));
  }
  if (data.comment) lines.push("Коментар: " + clean(data.comment));
  lines.push("", "Сайт: Barbie Beauty");
  return lines.join("\n");
}

async function handleLead(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (rateLimited(ip)) {
    return json({ ok: false, error: "Забагато заявок, спробуйте за хвилину" }, 429);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, error: "Некоректний запит" }, 400);
  }

  // ловушка для спам-ботов: живой человек это поле не заполнит
  if (clean(data.company)) return json({ ok: true });

  if (clean(data.name).length < 2) {
    return json({ ok: false, error: "Вкажіть імʼя" }, 400);
  }
  if (clean(data.phone).replace(/\D/g, "").length < 10) {
    return json({ ok: false, error: "Перевірте номер телефону" }, 400);
  }

  if (!env.TG_TOKEN || !env.TG_CHAT) {
    return json({ ok: false, error: "Не налаштовано прийом заявок" }, 500);
  }

  const text = buildText(data);

  async function send(chatId, threadId) {
    const body = {
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    };
    if (threadId) body.message_thread_id = Number(threadId);
    const res = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.json();
  }

  // 1. основная доставка - в группу, в ветку «Записи»
  try {
    const r = await send(env.TG_CHAT, env.TG_THREAD);
    if (r && r.ok) return json({ ok: true });
  } catch {
    /* падаем в резерв */
  }

  // 2. резерв - личный чат владельца, без ветки.
  //    Срабатывает, если бота убрали из группы, ветку удалили,
  //    группу заархивировали или Telegram ответил ошибкой
  if (env.TG_FALLBACK) {
    try {
      const r2 = await send(env.TG_FALLBACK, null);
      if (r2 && r2.ok) return json({ ok: true, via: "fallback" });
    } catch {
      /* ниже вернём ошибку */
    }
  }

  return json({ ok: false, error: "Не вдалося надіслати" }, 502);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/lead") {
      if (request.method === "POST") return handleLead(request, env);
      if (request.method === "GET") {
        return json({
          ok: true,
          ready: Boolean(env.TG_TOKEN && env.TG_CHAT),
          thread: env.TG_THREAD || null,
      fallback: Boolean(env.TG_FALLBACK),
      hint: "POST сюда отправляет заявку в Telegram",
        });
      }
      return json({ ok: false, error: "Метод не підтримується" }, 405);
    }

    // всё остальное — статика сайта
    return env.ASSETS.fetch(request);
  },
};
