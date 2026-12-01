import { publicKey } from "./public-key.js";

const step = document.querySelector("#step");
const detail = document.querySelector("#detail");
const action = document.querySelector("#action");
const feedback = document.querySelector("#feedback");
const renew = document.querySelector("#renew");
let registration;
let subscription;

function show(title, instructions, button = "") {
  step.textContent = title;
  detail.textContent = instructions;
  action.textContent = button;
  action.hidden = !button;
}

function showSubscription() {
  renew.hidden = false;
  show("Передай подписку на Mac", "Скопируй данные и выполни на Mac команду codex-push import. Она прочитает буфер обмена и отправит тестовое уведомление.", "Скопировать данные");
}

function denied() {
  show("Уведомления выключены", "Открой «Настройки» iPhone, затем «Уведомления» и «Codex готов». Разреши уведомления и открой приложение снова.");
}

async function setup() {
  if (!(matchMedia("(display-mode: standalone)").matches || navigator.standalone)) return;
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
    show("Web Push недоступен", "Для подключения нужен iPhone с iOS 16.4 или новее. Открой приложение с экрана «Домой».");
    return;
  }
  await navigator.serviceWorker.register("./sw.js");
  registration = await navigator.serviceWorker.ready;
  if (Notification.permission === "denied") return denied();
  subscription = await registration.pushManager.getSubscription();
  if (subscription) return showSubscription();
  show("Подключи уведомления", "Разреши системные уведомления для этого iPhone.", "Включить уведомления");
}

renew.addEventListener("click", async () => {
  action.disabled = true;
  renew.disabled = true;
  try {
    await subscription.unsubscribe();
    subscription = null;
    renew.hidden = true;
    document.querySelector("#manual").hidden = true;
    document.querySelector("#data").value = "";
    feedback.textContent = "";
    show("Подключи iPhone заново", "Включи уведомления, затем скопируй новые данные и выполни на Mac команду codex-push import.", "Включить уведомления");
  } catch {
    feedback.textContent = "Не удалось обновить подписку. Проверь интернет и повтори.";
  } finally {
    action.disabled = false;
    renew.disabled = false;
  }
});

action.addEventListener("click", async () => {
  action.disabled = true;
  feedback.textContent = "";
  try {
    if (subscription) {
      const data = JSON.stringify({version: 1, publicKey, subscription: subscription.toJSON()});
      try {
        await navigator.clipboard.writeText(data);
        feedback.textContent = "Скопировано. На Mac выполни codex-push import.";
      } catch {
        document.querySelector("#manual").hidden = false;
        const field = document.querySelector("#data");
        field.value = data;
        field.focus();
        field.select();
        feedback.textContent = "Скопируй выделенный текст вручную.";
      }
      return;
    }
    // Call from the tap handler, as required by iOS.
    const permission = await Notification.requestPermission();
    if (permission === "denied") return denied();
    if (permission !== "granted") {
      feedback.textContent = "Для подключения нажми кнопку ещё раз и разреши уведомления.";
      return;
    }
    const decoded = atob(publicKey.replaceAll("-", "+").replaceAll("_", "/"));
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: Uint8Array.from(decoded, c => c.charCodeAt(0))
    });
    showSubscription();
  } catch {
    feedback.textContent = "Подключение не удалось. Проверь интернет и повтори.";
  } finally {
    action.disabled = false;
  }
});

setup().catch(() => show("Не удалось подключиться", "Проверь интернет и открой приложение ещё раз."));
