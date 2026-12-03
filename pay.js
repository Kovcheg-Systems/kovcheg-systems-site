(() => {
  "use strict";
  const API = "https://api.doroga-bunker.ru";
  const $ = (id) => document.getElementById(id);
  const priceEl = $("pay-price"), form = $("pay-form"), noCode = $("pay-nocode");
  const errorEl = $("pay-error"), submit = $("pay-submit");
  const code = (new URLSearchParams(location.search).get("code") || "").toUpperCase();
  const rawProduct = new URLSearchParams(location.search).get("product") || "";
  const product = /^[a-z0-9-]{1,64}$/.test(rawProduct) ? rawProduct : "";
  if (product === "axel-reels") {
    const lead = document.querySelector(".pay-lead");
    if (lead) lead.textContent = "Платная подписка Axel-Reels: подписка на программное обеспечение (цифровая услуга).";
    const offer = document.querySelector('#pay-agree + span a[href="doc-offer.html"]');
    if (offer) offer.setAttribute("href", "doc-offer-axel.html");
  }
  const CODE_RE = /^[A-HJ-KM-NP-Z2-9]{8}$/;

  const ERRORS = {
    invalid_pay_code: "Код недействителен, истёк или уже использован. Вернитесь в приложение и нажмите «Оформить на сайте» ещё раз.",
    invalid_contact: "Проверьте адрес электронной почты.",
    pay_rate_limited: "Слишком много запросов. Попробуйте через минуту.",
    payment_unavailable: "Не удалось создать платёж. Попробуйте позже.",
    pay_disabled: "Оплата временно недоступна."
  };
  const showError = (text) => { errorEl.textContent = text; errorEl.hidden = !text; };

  fetch(API + "/v1/pay/price" + (product ? "?product=" + encodeURIComponent(product) : ""), { method: "GET" })
    .then((r) => r.ok ? r.json() : Promise.reject(r))
    .then((d) => {
      // Для продукта сервер отдаёт список тарифов, для Барабашки по умолчанию один объект.
      const item = Array.isArray(d) ? d[0] : { kopecks: d.amount_rub * 100, days: d.period_days };
      const rub = new Intl.NumberFormat("ru-RU").format(item.kopecks / 100);
      priceEl.textContent = rub + " ₽ за " + item.days + " дней";
    })
    .catch(() => { priceEl.textContent = "будет показана перед оплатой"; });

  if (!CODE_RE.test(code)) { noCode.hidden = false; return; }
  form.hidden = false;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    showError("");
    const email = $("pay-email").value.trim();
    if (!$("pay-agree").checked) { showError("Отметьте согласие с условиями."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showError(ERRORS.invalid_contact); return; }
    submit.disabled = true;
    fetch(API + "/v1/pay/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code, email: email })
    })
      .then((r) => r.json().then((j) => ({ ok: r.ok, body: j })))
      .then(({ ok, body }) => {
        if (ok && body.payment_url) { location.href = body.payment_url; return; }
        const c = body && body.detail && body.detail.code || body && body.error && body.error.code || "";
        showError(ERRORS[c] || "Не удалось создать платёж. Попробуйте позже.");
        submit.disabled = false;
      })
      .catch(() => { showError("Нет связи с сервером. Попробуйте позже."); submit.disabled = false; });
  });
})();
