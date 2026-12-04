const API = "http://localhost:3000/api";
const DEFAULT_CITIES = [
  "Vilnius",
  "Kaunas",
  "Klaipėda",
  "Šiauliai",
  "Panevėžys",
  "Alytus",
];

const CONDITIONS = {
  clear: { text: "Giedra", icon: "☀️" },
  "partly-cloudy": { text: "Mažai debesuota", icon: "🌤️" },
  "cloudy-with-sunny-intervals": {
    text: "Debesuota, pro debesis prasiskverbia saulė",
    icon: "⛅",
  },
  cloudy: { text: "Debesuota", icon: "☁️" },
  fog: { text: "Rūkas", icon: "🌫️" },
  "light-rain": { text: "Silpnas lietus", icon: "🌦️" },
  rain: { text: "Lietus", icon: "🌧️" },
  "heavy-rain": { text: "Smarkus lietus", icon: "🌧️" },
  sleet: { text: "Šlapdriba", icon: "🌨️" },
  "light-snow": { text: "Silpnas sniegas", icon: "🌨️" },
  snow: { text: "Sniegas", icon: "❄️" },
  "heavy-snow": { text: "Smarkus sniegas", icon: "❄️" },
  thunder: { text: "Perkūnija", icon: "⛈️" },
  "isolated-thunderstorms": { text: "Trumpas lietus su perkūnija", icon: "⛈️" },
  thunderstorms: { text: "Lietus su perkūnija", icon: "⛈️" },
  "heavy-rain-with-thunderstorms": { text: "Smarkus lietus su perkūnija", icon: "⛈️" },
  "light-sleet": { text: "Nedidelė šlapdriba", icon: "🌨️" },
  "freezing-rain": { text: "Lijundra", icon: "🌧️" },
  hail: { text: "Kruša", icon: "🌨️" },
};

const addForm = document.getElementById("add-form");
const cityInput = document.getElementById("city-input");
const addBtn = document.getElementById("add-btn");
const messageEl = document.getElementById("message");
const daySelect = document.getElementById("day-select");
const mainGrid = document.getElementById("main-grid");
const addedGrid = document.getElementById("added-grid");
const emptyAddedEl = document.getElementById("empty-added");

let added = JSON.parse(localStorage.getItem("savedCities")) || [];
let places = null;
const forecasts = {};

const normalize = (name) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
const allCities = () => [...DEFAULT_CITIES, ...added];
const round = (value) => Math.round(value * 10) / 10;
const toDate = (str) => new Date(str.replace(" ", "T") + "Z");

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function findPlace(name) {
  if (!places) places = await getJson(`${API}/places`);
  return places.find((p) => normalize(p.name) === normalize(name));
}

async function getForecast(code) {
  if (!forecasts[code])
    forecasts[code] = await getJson(
      `${API}/places/${code}/forecasts/long-term`,
    );
  return forecasts[code];
}

function getTarget() {
  const d = new Date();
  if (daySelect.value === "tomorrow") {
    d.setDate(d.getDate() + 1);
    d.setHours(12, 0, 0, 0);
  }
  return d;
}

function closestForecast(items, target) {
  return items.reduce((best, item) =>
    Math.abs(toDate(item.forecastTimeUtc) - target) <
    Math.abs(toDate(best.forecastTimeUtc) - target)
      ? item
      : best,
  );
}

function createCard(name, removable) {
  const card = document.createElement("article");
  card.className = "card";
  card.dataset.name = name;

  const title = document.createElement("h3");
  title.textContent = name;

  const body = document.createElement("div");
  body.className = "body";
  body.textContent = "Kraunama...";
  card.append(title, body);

  if (removable) {
    const removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.textContent = "Pašalinti";
    removeBtn.onclick = () => removeCity(name);
    card.append(removeBtn);
  }
  return card;
}

async function showWeather(card) {
  const body = card.querySelector(".body");
  body.className = "body";
  try {
    const place = await findPlace(card.dataset.name);
    const data = await getForecast(place.code);
    const f = closestForecast(data.forecastTimestamps, getTarget());
    const cond = CONDITIONS[f.conditionCode] || {
      text: f.conditionCode,
      icon: "❔",
    };
    const time = toDate(f.forecastTimeUtc).toLocaleString("lt-LT", {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    });

    body.innerHTML = `
      <p>Temperatūra: ${round(f.airTemperature)}°C</p>
      <p>Jutiminė temperatūra: ${round(f.feelsLikeTemperature)}°C</p>
      <div class="icon">${cond.icon}</div>
      <p class="status">Oro sąlygos: ${cond.text}</p>
      <p class="time">Prognozė: ${time}</p>`;
  } catch (err) {
    body.className = "body error";
    body.textContent = "Nepavyko gauti orų duomenų.";
  }
}

function render() {
  mainGrid.replaceChildren(
    ...DEFAULT_CITIES.map((name) => createCard(name, false)),
  );
  addedGrid.replaceChildren(...added.map((name) => createCard(name, true)));
  emptyAddedEl.hidden = added.length > 0;
  [...mainGrid.children, ...addedGrid.children].forEach(showWeather);
}

function showMessage(text) {
  messageEl.textContent = text;
}

async function addCity(event) {
  event.preventDefault();
  const name = cityInput.value.trim();

  if (!name) return showMessage("Įveskite miesto pavadinimą.");
  if (allCities().some((c) => normalize(c) === normalize(name)))
    return showMessage("Šis miestas jau pridėtas.");

  addBtn.disabled = true;
  showMessage("Tikrinama...");
  try {
    const place = await findPlace(name);
    if (!place) return showMessage("Tokio miesto nėra.");

    added.push(place.name);
    localStorage.setItem("savedCities", JSON.stringify(added));
    cityInput.value = "";
    showMessage("");
    render();
  } catch (err) {
    showMessage("Nepavyko patikrinti miesto. Bandykite vėliau.");
  } finally {
    addBtn.disabled = false;
  }
}

function removeCity(name) {
  added = added.filter((c) => c !== name);
  localStorage.setItem("savedCities", JSON.stringify(added));
  render();
}

addForm.addEventListener("submit", addCity);
daySelect.addEventListener("change", render);
render();
