// ==========================================================
// NovaTab Script — Premium Edition
// Handles: live clock, date, rotating greeting, weather,
// quick links (pure HTML/CSS, no JS needed), and the full
// settings panel (clock format, seconds, accent color,
// wallpaper, animations toggle).
// ==========================================================

/* ---------- Element references ----------
   We grab every element we'll update once, at the top,
   so we don't have to search the page repeatedly. */
const clockElement = document.getElementById("clock");
const dateElement = document.getElementById("date");
const greetingElement = document.getElementById("greeting");
const greetingSubElement = document.getElementById("greeting-sub");

const weatherIconElement = document.getElementById("weather-icon");
const weatherTempElement = document.getElementById("weather-temp");
const weatherCityElement = document.getElementById("weather-city");
const weatherDescElement = document.getElementById("weather-desc");
const weatherFeelsLikeElement = document.getElementById("weather-feelslike");
const weatherHumidityElement = document.getElementById("weather-humidity");
const weatherWindElement = document.getElementById("weather-wind");

const settingsToggleButton = document.getElementById("settings-toggle");
const settingsCloseButton = document.getElementById("settings-close");
const settingsPanel = document.getElementById("settings-panel");
const settingsBackdrop = document.getElementById("settings-backdrop");

const clockFormatCheckbox = document.getElementById("toggle-clock-format");
const secondsCheckbox = document.getElementById("toggle-seconds");
const animationsCheckbox = document.getElementById("toggle-animations");
const accentSwatches = document.querySelectorAll(".accent-swatch");
const wallpaperButtons = document.querySelectorAll(".wallpaper-option");

/* ---------- Shared settings state ----------
   These variables hold the user's current preferences.
   They start with sensible defaults and get updated whenever
   the user changes something in the settings panel. */
let use12HourClock = false; // false = 24-hour clock (default)
let showSeconds = true;     // true = show seconds in the clock

// ==========================================================
// CLOCK, DATE & GREETING
// ==========================================================

/**
 * Adds a leading zero to single-digit numbers.
 * Example: 5 -> "05", 12 -> "12"
 */
function padNumber(number) {
  return String(number).padStart(2, "0");
}

/**
 * Updates the clock text with the current time.
 * Respects the user's 12/24-hour and seconds preferences.
 */
function updateClock() {
  const now = new Date();
  let hours = now.getHours();
  const minutes = padNumber(now.getMinutes());
  const seconds = padNumber(now.getSeconds());
  let suffix = "";

  if (use12HourClock) {
    // Convert 24-hour format to 12-hour format
    suffix = hours >= 12 ? " PM" : " AM";
    hours = hours % 12;
    if (hours === 0) hours = 12; // 0 o'clock becomes 12
  }

  const hoursText = padNumber(hours);
  const timeText = showSeconds
    ? `${hoursText}:${minutes}:${seconds}`
    : `${hoursText}:${minutes}`;

  clockElement.textContent = timeText + suffix;
}

/**
 * Updates the date text with today's full date.
 * Example: "Tuesday, July 14, 2026"
 */
function updateDate() {
  const now = new Date();
  const dateOptions = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  dateElement.textContent = now.toLocaleDateString(undefined, dateOptions);
}

/**
 * Sets the greeting message based on the current hour of the day.
 * The name "Viraj" is hardcoded here — swap it for your own name,
 * or later hook it up to a settings input if you want it editable.
 */
function updateGreeting() {
  const currentHour = new Date().getHours();
  let timeOfDay;

  if (currentHour < 12) {
    timeOfDay = "Morning";
  } else if (currentHour < 18) {
    timeOfDay = "Afternoon";
  } else {
    timeOfDay = "Evening";
  }

  greetingElement.textContent = `👋 Good ${timeOfDay}, Viraj`;
}

/* ---------- Rotating motivational subtext ----------
   A small list of messages that cycle every few seconds,
   with a gentle fade transition handled by CSS classes. */
const motivationalMessages = [
  "Ready to build something amazing today?",
  "One line of code at a time.",
  "Explorers make their own map.",
  "Small steps still move the mission forward.",
  "Curiosity is fuel. Keep going.",
];

let currentMessageIndex = 0;

/**
 * Fades out the current message, swaps the text, then fades it
 * back in. CSS handles the actual fade via the "fade-out" class.
 */
function rotateGreetingMessage() {
  greetingSubElement.classList.add("fade-out");

  // Wait for the fade-out transition to finish before changing the text
  setTimeout(() => {
    currentMessageIndex = (currentMessageIndex + 1) % motivationalMessages.length;
    greetingSubElement.textContent = motivationalMessages[currentMessageIndex];
    greetingSubElement.classList.remove("fade-out");
  }, 400); // matches the 0.4s transition duration in style.css
}

/**
 * Runs the clock/date/greeting updates together.
 * Called once immediately, then every second.
 */
function refreshPage() {
  updateClock();
  updateDate();
  updateGreeting();
}

refreshPage();
setInterval(refreshPage, 1000);

// Rotate the motivational message every 6 seconds
setInterval(rotateGreetingMessage, 6000);

// ==========================================================
// WEATHER CARD
// Uses the free Open-Meteo API (no key required) for weather,
// and BigDataCloud's free reverse-geocoding endpoint for the
// city name. Now also reads humidity, wind speed, and a
// feels-like temperature.
// ==========================================================

/**
 * Converts Open-Meteo's numeric "weather code" into
 * a simple emoji + text description.
 */
function getWeatherInfo(code) {
  if (code === 0) return { icon: "☀️", desc: "Clear sky" };
  if (code === 1 || code === 2) return { icon: "🌤️", desc: "Partly cloudy" };
  if (code === 3) return { icon: "☁️", desc: "Overcast" };
  if (code === 45 || code === 48) return { icon: "🌫️", desc: "Foggy" };
  if (code >= 51 && code <= 57) return { icon: "🌦️", desc: "Drizzle" };
  if (code >= 61 && code <= 67) return { icon: "🌧️", desc: "Rainy" };
  if (code >= 71 && code <= 77) return { icon: "🌨️", desc: "Snowy" };
  if (code >= 80 && code <= 82) return { icon: "🌧️", desc: "Rain showers" };
  if (code >= 95) return { icon: "⛈️", desc: "Thunderstorm" };
  return { icon: "🌡️", desc: "Unknown conditions" };
}

/**
 * Fetches current weather + feels-like + humidity + wind speed
 * for given coordinates from Open-Meteo.
 */
async function fetchWeather(latitude, longitude) {
  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code`;

  const response = await fetch(weatherUrl);
  const data = await response.json();
  const current = data.current;

  const temperature = Math.round(current.temperature_2m);
  const feelsLike = Math.round(current.apparent_temperature);
  const humidity = Math.round(current.relative_humidity_2m);
  const windSpeed = Math.round(current.wind_speed_10m);
  const { icon, desc } = getWeatherInfo(current.weather_code);

  weatherTempElement.textContent = `${temperature}°C`;
  weatherIconElement.textContent = icon;
  weatherDescElement.textContent = desc;
  weatherFeelsLikeElement.textContent = `${feelsLike}°C`;
  weatherHumidityElement.textContent = `${humidity}%`;
  weatherWindElement.textContent = `${windSpeed} km/h`;
}

/**
 * Fetches a human-readable city name for given coordinates
 * using BigDataCloud's free reverse-geocoding API.
 */
async function fetchCityName(latitude, longitude) {
  const geoUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;

  const response = await fetch(geoUrl);
  const data = await response.json();
  const city = data.city || data.locality || "Unknown Location";
  weatherCityElement.textContent = city;
}

/**
 * Uses the browser's Geolocation API to find the user's coordinates,
 * then fetches weather + city name for that location.
 */
function loadWeather() {
  if (!navigator.geolocation) {
    weatherCityElement.textContent = "Location not supported";
    weatherDescElement.textContent = "";
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      fetchWeather(latitude, longitude);
      fetchCityName(latitude, longitude);
    },
    () => {
      weatherCityElement.textContent = "Location unavailable";
      weatherDescElement.textContent = "Enable location access to see weather";
    }
  );
}

loadWeather();

// ==========================================================
// SETTINGS PANEL
// Handles opening/closing the sidebar, and wiring up every
// individual setting (clock format, seconds, accent color,
// wallpaper, animations).
// ==========================================================

/**
 * Opens the settings panel: slides it in, shows the backdrop,
 * and updates aria-expanded/aria-hidden for screen readers.
 */
function openSettingsPanel() {
  settingsPanel.classList.add("open");
  settingsBackdrop.classList.add("visible");
  settingsPanel.setAttribute("aria-hidden", "false");
  settingsToggleButton.setAttribute("aria-expanded", "true");
}

/**
 * Closes the settings panel: slides it out, hides the backdrop,
 * and resets the aria attributes.
 */
function closeSettingsPanel() {
  settingsPanel.classList.remove("open");
  settingsBackdrop.classList.remove("visible");
  settingsPanel.setAttribute("aria-hidden", "true");
  settingsToggleButton.setAttribute("aria-expanded", "false");
}

// Gear button opens the panel
settingsToggleButton.addEventListener("click", openSettingsPanel);

// Close (✕) button and clicking the dark backdrop both close the panel
settingsCloseButton.addEventListener("click", closeSettingsPanel);
settingsBackdrop.addEventListener("click", closeSettingsPanel);

// Pressing Escape also closes the panel, for keyboard users
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSettingsPanel();
  }
});

/* ---------- Clock format toggle (12h / 24h) ---------- */
clockFormatCheckbox.addEventListener("change", () => {
  use12HourClock = clockFormatCheckbox.checked;
  updateClock(); // update immediately instead of waiting for the next tick
});

/* ---------- Seconds toggle ---------- */
secondsCheckbox.addEventListener("change", () => {
  showSeconds = secondsCheckbox.checked;
  updateClock();
});

/* ---------- Accent color swatches ----------
   Each swatch button has a data-color attribute (e.g. "#3d8bff").
   Clicking one updates the --accent-color CSS variable on the
   root element, which every other styled element already reads from. */
accentSwatches.forEach((swatch) => {
  swatch.addEventListener("click", () => {
    const chosenColor = swatch.getAttribute("data-color");
    document.documentElement.style.setProperty("--accent-color", chosenColor);
  });
});

/* ---------- Wallpaper picker ----------
   Each button has a data-wallpaper attribute with just the filename
   (e.g. "earth.jpg"). Clicking one builds the image path and sets
   the --wallpaper-url CSS variable — the ENTIRE wallpaper system is
   just this one variable update. Add more buttons in index.html and
   matching images in assets/wallpapers/ to support more wallpapers. */
wallpaperButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const fileName = button.getAttribute("data-wallpaper");
    const imagePath = `assets/wallpapers/${fileName}`;
    document.documentElement.style.setProperty(
      "--wallpaper-url",
      `url('${imagePath}')`
    );
  });
});

/* ---------- Animations toggle ----------
   Adds/removes a class on <body> that style.css uses to pause
   all the decorative background animations. */
animationsCheckbox.addEventListener("change", () => {
  if (animationsCheckbox.checked) {
    document.body.classList.remove("animations-off");
  } else {
    document.body.classList.add("animations-off");
  }
});
