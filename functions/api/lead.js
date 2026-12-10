/**
 * Cloudflare Pages Function: приём заявок с сайта Barbie Beauty.
 *
 * Адрес: /api/lead  (файл functions/api/lead.js -> маршрут /api/lead)
 *
 * Зачем нужна: токен бота лежит в переменной окружения Cloudflare
 * и в браузер не попадает. Раньше токен был прямо в lead-config.js,
 * то есть его видел любой, кто открыл исходник страницы.
 *
 * Переменные окружения (Pages -> Settings -> Variables and Secrets):
 *   TG_TOKEN — токен бота от @BotFather
 *   TG_CHAT  — chat_id получателя заявок
 */

const MAX_LEN = 300;
// сколько заявок с одного IP пропускаем за минуту
const RATE_LIMIT = 5;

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

function clean(value) {
  return typeof value === "string" ? value.trim().slice(0, MAX_LEN) : "";
}

function rateLimited(ip) {
  const now = Date.now();
  const win = hits.get(ip) || [];
  const fresh = win.filter((t) => now - t < 60_000);
  fresh.push(now);
  hits.set(ip, fresh);
  return fresh.length > RATE_LIMIT;
}

/** Собирает текст заявки. Формат совпадает с тем, что слал браузер. */
function buildText(data) {
  const kind = data.kind === "booking" ? "booking" : "callback";
  const lines = [
    kind === "booking" ? "ЗАЯВКА: запис на послугу" : "ЗАЯВКА: передзвонити",
    "",
    "Імʼя: " + (clean(data.name) || "-"),
    "Телефон: " + (clean(data.phone) || "-"),
  ];

  if (kind === "booking") {
    if (data.service) lines.push("Послуга: " + clean(data.service));
    if (data.master) lines.push("Майстер: " + clean(data.master));
    if (data.date) lines.push("Дата: " + clean(data.date));
    if (data.time) lines.push("Час: " + clean(data.time));
  }

  lines.push("", "Сайт: Barbie Beauty");
  return lines.join("\n");
}

export async function onRequestPost({ request, env }) {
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

  // ловушка для спам-ботов: человек это поле не видит
  if (clean(data.company)) {
    return json({ ok: true }); // молча делаем вид, что всё ок
  }

  const name = clean(data.name);
  const phone = clean(data.phone);
  if (name.length < 2) return json({ ok: false, error: "Вкажіть імʼя" }, 400);

  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) {
    return json({ ok: false, error: "Перевірте номер телефону" }, 400);
  }

  if (!env.TG_TOKEN || !env.TG_CHAT) {
    return json({ ok: false, error: "Не налаштовано прийом заявок" }, 500);
  }

  const tgUrl = `https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`;

  try {
    const res = await fetch(tgUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TG_CHAT,
        text: buildText(data),
        disable_web_page_preview: true,
      }),
    });
    const result = await res.json();

    if (result && result.ok) return json({ ok: true });

    return json(
      { ok: false, error: "Не вдалося надіслати", detail: result.description || "" },
      502
    );
  } catch {
    return json({ ok: false, error: "Немає звʼязку з Telegram" }, 502);
  }
}

/** GET отдаёт только статус — удобно проверить, что функция жива. */
export async function onRequestGet({ env }) {
  return json({
    ok: true,
    ready: Boolean(env.TG_TOKEN && env.TG_CHAT),
    hint: "POST сюда отправляет заявку в Telegram",
  });
}
