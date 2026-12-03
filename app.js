const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const STORE_KEY = "horizon-activities-v1";
const GOAL_KEY = "horizon-weekly-goal-v1";
const PROFILE_KEY = "horizon-profile-v1";

function readJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
let activities = readJSON(STORE_KEY, []).filter(item => item && item.date && Number(item.distance) > 0);
let weeklyGoal = Number(localStorage.getItem(GOAL_KEY) || 10);
let profile = readJSON(PROFILE_KEY, { name: "", weight: "" });
let toastTimer;
let timerSeconds = 0;
let timerInterval = null;
let timerRunning = false;

const today = new Date();
const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
$("#today").textContent = today.toLocaleDateString("pt-BR", { weekday:"short", day:"2-digit", month:"short" });
$("#activity-date").value = localDate(today);
$("#goal-input").value = weeklyGoal;

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function goTo(view) {
  $$(".view").forEach(el => el.classList.toggle("active", el.id === `view-${view}`));
  $$(".nav-link").forEach(el => el.classList.toggle("active", el.dataset.view === view));
  const titles = { inicio:"Olá, que bom ter você aqui", registrar:"Vamos nos movimentar", metas:"Suas metas", historico:"Seu histórico", perfil:"Seu perfil", ajuda:"Como podemos ajudar?" };
  $("#page-title").textContent = view === "inicio" && profile.name ? `Oi, ${profile.name}!` : (titles[view] || "Horizon");
  window.scrollTo({ top:0, behavior:"smooth" });
  if (view === "historico") renderHistory();
}
$$('[data-view]').forEach(button => button.addEventListener("click", () => goTo(button.dataset.view)));

function mondayOf(date) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  d.setHours(0,0,0,0);
  return d;
}
function thisWeekItems() {
  const start = mondayOf(localDate(today));
  const end = new Date(start); end.setDate(end.getDate() + 7);
  return activities.filter(a => {
    const date = new Date(a.date + "T12:00:00");
    return date >= start && date < end;
  });
}
function formatDate(value) {
  return new Date(value + "T12:00:00").toLocaleDateString("pt-BR", { day:"2-digit", month:"short" });
}
function caloriesFor(activity) {
  // Estimativa simples: varia com distância e peso informado. Não é uma medição clínica.
  const weight = Number(profile.weight) || 70;
  const factor = activity.kind === "Corrida" ? 0.95 : 0.55;
  return Math.round(Number(activity.distance) * weight * factor);
}
function activityMarkup(a) {
  const paceSeconds = Math.round((Number(a.duration) / Number(a.distance)) * 60);
  const paceText = Number.isFinite(paceSeconds) ? `${Math.floor(paceSeconds / 60)}:${String(paceSeconds % 60).padStart(2, "0")} min/km` : "";
  return `<div class="activity-row"><div class="activity-icon">${a.kind === "Corrida" ? "🏃" : "🚶"}</div><div class="activity-info"><strong>${a.kind}</strong><small>${formatDate(a.date)} · ${a.duration} min${paceText ? ` · ${paceText}` : ""}</small></div><div class="activity-distance">${Number(a.distance).toLocaleString("pt-BR",{maximumFractionDigits:1})} km</div></div>`;
}
function renderHistory() {
  const html = activities.slice().sort((a,b) => b.date.localeCompare(a.date)).map(activityMarkup).join("");
  $("#history-list").innerHTML = html || '<div class="empty-state">Ainda não tem nada por aqui. Quando fizer sua primeira atividade, ela vai aparecer nesta lista.</div>';
}
function renderChart() {
  const start = mondayOf(localDate(today));
  const days = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  const values = days.map((_, index) => {
    const date = new Date(start); date.setDate(date.getDate() + index);
    const key = localDate(date);
    return activities.filter(a => a.date === key).reduce((sum,a) => sum + Number(a.distance), 0);
  });
  const max = Math.max(1, ...values);
  $("#week-chart").innerHTML = values.map((value,index) => `<div class="chart-day"><div class="chart-bar-wrap"><div class="chart-bar ${value ? "has-value" : ""}" style="height:${Math.max(value ? 8 : 3, value / max * 100)}%" title="${value.toLocaleString("pt-BR")} km"></div></div><span>${days[index]}</span></div>`).join("");
}
function renderAchievements() {
  const totalDistance = activities.reduce((sum,a) => sum + Number(a.distance), 0);
  const items = [
    { icon:"🌱", title:"Primeiro passo", detail:"Registrar sua primeira atividade", done:activities.length >= 1 },
    { icon:"👟", title:"5 km no caminho", detail:"Somar 5 km no total", done:totalDistance >= 5 },
    { icon:"🔥", title:"Constância", detail:"Completar 5 atividades", done:activities.length >= 5 },
    { icon:"🏁", title:"Meta da semana", detail:"Alcançar sua meta semanal", done:thisWeekItems().reduce((sum,a)=>sum+Number(a.distance),0) >= weeklyGoal }
  ];
  $("#achievement-list").innerHTML = items.map(item => `<div class="achievement ${item.done ? "unlocked" : ""}"><span>${item.icon}</span><div><strong>${item.title}</strong><small>${item.detail}</small></div><b>${item.done ? "Feita" : "A seguir"}</b></div>`).join("");
}
function renderProfile() {
  const name = profile.name.trim();
  const initials = name ? name.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase() : "H";
  $("#sidebar-name").textContent = name || "Olá por aqui";
  $("#sidebar-avatar").textContent = initials;
  $("#profile-avatar").textContent = initials;
  $("#profile-greeting").textContent = name ? `Prazer, ${name}` : "Ainda não colocou seu nome";
  $("#profile-name").value = profile.name || "";
  $("#profile-weight").value = profile.weight || "";
}
function render() {
  const week = thisWeekItems();
  const distance = week.reduce((sum,a) => sum + Number(a.distance), 0);
  const minutes = week.reduce((sum,a) => sum + Number(a.duration), 0);
  const calories = week.reduce((sum,a) => sum + caloriesFor(a), 0);
  const percent = Math.min(100, weeklyGoal ? distance / weeklyGoal * 100 : 0);
  const number = value => value.toLocaleString("pt-BR", { maximumFractionDigits:1 });
  $("#week-distance").innerHTML = `${number(distance)} <i>km</i>`;
  $("#week-time").innerHTML = `${minutes} <i>min</i>`;
  $("#week-count").textContent = week.length;
  $("#week-calories").innerHTML = `${calories} <i>kcal</i>`;
  $("#goal-progress").textContent = `${number(distance)} km`;
  $("#goal-target").textContent = `de ${weeklyGoal} km`;
  $("#goal-bar").style.width = `${percent}%`;
  $("#goal-percent").textContent = `${Math.round(percent)}% concluído`;
  $("#goal-detail-title").textContent = `${number(distance)} km de ${weeklyGoal} km`;
  $("#goal-detail-bar").style.width = `${percent}%`;
  $("#goal-detail-text").textContent = percent >= 100 ? "Você chegou lá. Parabéns!" : distance === 0 ? "Ainda dá tempo de começar. Escolha um dia e vá no seu ritmo." : `Faltam ${number(Math.max(0, weeklyGoal-distance))} km para chegar à sua meta.`;
  const recent = activities.slice().sort((a,b) => b.date.localeCompare(a.date)).slice(0,3).map(activityMarkup).join("");
  $("#recent-list").innerHTML = recent || '<div class="empty-state">Nenhuma atividade por enquanto. Quando registrar uma, ela aparece aqui.</div>';
  renderChart(); renderAchievements(); renderHistory(); renderProfile();
}

$("#activity-form").addEventListener("submit", event => {
  event.preventDefault();
  const distance = Number($("#distance").value);
  const duration = Number($("#duration").value);
  const date = $("#activity-date").value;
  if (!Number.isFinite(distance) || distance <= 0 || distance > 300 || !Number.isInteger(duration) || duration < 1 || duration > 1440 || !date) {
    showToast("Dá uma conferida na distância e na duração."); return;
  }
  if (date > localDate(today)) { showToast("Escolha hoje ou uma data anterior."); return; }
  const kind = $('input[name="kind"]:checked').value;
  activities.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), kind, distance, duration, date });
  localStorage.setItem(STORE_KEY, JSON.stringify(activities));
  event.target.reset();
  $("#activity-date").value = localDate(today);
  stopTimer(true);
  render(); goTo("inicio"); showToast("Atividade salva. Bom trabalho!");
});
$("#goal-form").addEventListener("submit", event => {
  event.preventDefault();
  const value = Number($("#goal-input").value);
  if (!Number.isFinite(value) || value < 1 || value > 300) { showToast("Escolha uma meta entre 1 e 300 km."); return; }
  weeklyGoal = value; localStorage.setItem(GOAL_KEY, String(weeklyGoal)); render(); showToast("Meta atualizada.");
});
$("#profile-form").addEventListener("submit", event => {
  event.preventDefault();
  const name = $("#profile-name").value.trim();
  const weight = $("#profile-weight").value;
  if (weight && (Number(weight) < 30 || Number(weight) > 250)) { showToast("Confira o peso informado."); return; }
  profile = { name, weight };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  render(); showToast("Informações salvas.");
});

function updateTimerDisplay() {
  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;
  $("#timer-display").textContent = `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`;
}
function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  $("#timer-start").textContent = "Em andamento";
  $("#timer-start").disabled = true;
  $("#timer-pause").disabled = false;
  timerInterval = setInterval(() => { timerSeconds++; updateTimerDisplay(); }, 1000);
}
function pauseTimer() {
  if (!timerRunning) return;
  clearInterval(timerInterval); timerInterval = null; timerRunning = false;
  $("#timer-start").textContent = "Continuar"; $("#timer-start").disabled = false; $("#timer-pause").disabled = true;
}
function stopTimer(reset) {
  clearInterval(timerInterval); timerInterval = null; timerRunning = false;
  if (reset) timerSeconds = 0;
  updateTimerDisplay();
  $("#timer-start").textContent = "Começar"; $("#timer-start").disabled = false; $("#timer-pause").disabled = true;
}
$("#timer-start").addEventListener("click", startTimer);
$("#timer-pause").addEventListener("click", pauseTimer);
$("#timer-reset").addEventListener("click", () => { stopTimer(true); showToast("Cronômetro zerado."); });

render();
