
import {
  initializeApp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getDatabase,
  ref,
  onValue,
  set,
  get,
  update
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// =====================================================
// FIREBASE CONFIGURATION
// =====================================================

const firebaseConfig = {
  apiKey: "AIzaSyCLxmuu8NrYaIJEYzhej_sQ6t-gDxgP7Ac",
  authDomain: "glory-33a47.firebaseapp.com",
  databaseURL: "https://glory-33a47-default-rtdb.firebaseio.com",
  projectId: "glory-33a47",
  storageBucket: "glory-33a47.firebasestorage.app",
  messagingSenderId: "97773537330",
  appId: "1:97773537330:web:29f57d3b86e228e024142b",
  measurementId: "G-69MVDZ7L72"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const $ = (id) => document.getElementById(id);

// =====================================================
// SAFE HTML HELPERS
// =====================================================

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value;
}

function setHTML(id, value) {
  const element = $(id);
  if (element) element.innerHTML = value;
}

function setValue(id, value) {
  const element = $(id);
  if (element) element.value = value;
}

function setChecked(id, value) {
  const element = $(id);
  if (element) element.checked = Boolean(value);
}

function addClick(id, callback) {
  const element = $(id);

  if (!element) {
      console.warn(`[GLORY] Missing HTML element: #${id}`);
      return;
  }

  element.addEventListener("click", callback);
}

// =====================================================
// GLOBAL VARIABLES
// =====================================================

let allRecords = [];
let chart = null;
let selectedDate = null;

const SETTINGS_PATH = "/Activity8_Settings";

const DEFAULT_SETTINGS = {
  temperatureLow: 18,
  temperatureHigh: 35,
  humidityLow: 30,
  humidityHigh: 80,
  recipientEmail: "",
  emailEnabled: true,
  motionEmailEnabled: true
};

// =====================================================
// CONNECTION STATUS
// =====================================================

function setConnection(connected, message) {
  const connection = $("connection");

  if (connection) {
      connection.classList.toggle("connected", connected);
      connection.classList.toggle("disconnected", !connected);
  }

  setText("connectionText", message);
  setText(
      "systemConnection",
      connected ? "Connected" : "Disconnected"
  );
}

// =====================================================
// NUMBER FORMAT
// =====================================================

function formatNumber(value, digits = 1) {
  const number = Number(value);

  return Number.isFinite(number)
      ? number.toFixed(digits)
      : "--";
}

// =====================================================
// LATEST SENSOR RECORD
// =====================================================

function updateLatestRecord(record) {
  if (!record) return;

  setHTML(
      "temperatureValue",
      `${formatNumber(record.temperature)}<small>°C</small>`
  );

  setHTML(
      "humidityValue",
      `${formatNumber(record.humidity)}<small>%</small>`
  );

  setText(
      "lastUpdate",
      `${record.date} ${record.time}`
  );

  setText("sensorConnection", "Receiving data");
}

// =====================================================
// COLLECT FIREBASE SENSOR RECORDS
// =====================================================

function collectRecords(data) {
  const records = [];

  if (!data || typeof data !== "object") {
      return records;
  }

  Object.entries(data).forEach(([date, times]) => {
      if (!times || typeof times !== "object") return;

      Object.entries(times).forEach(([time, reading]) => {
          if (!reading || typeof reading !== "object") return;

          const temperature = Number(reading.temperature);
          const humidity = Number(reading.humidity);

          if (
              !Number.isFinite(temperature) ||
              !Number.isFinite(humidity)
          ) {
              return;
          }

          records.push({
              date,
              time,
              temperature,
              humidity
          });
      });
  });

  records.sort((a, b) => {
      const first = `${a.date} ${a.time}`;
      const second = `${b.date} ${b.time}`;

      return first.localeCompare(second);
  });

  return records;
}

// =====================================================
// RENDER SENSOR TABLE
// =====================================================

function renderTable(targetId, records) {
  const target = $(targetId);

  if (!target) {
      console.warn(`[GLORY] Missing table: #${targetId}`);
      return;
  }

  if (!records || records.length === 0) {
      target.innerHTML = `
          <tr>
              <td colspan="4">No records available.</td>
          </tr>
      `;
      return;
  }

  const newestFirst = [...records].reverse().slice(0, 100);

  target.innerHTML = newestFirst.map(record => `
      <tr>
          <td>${record.date}</td>
          <td>${record.time}</td>
          <td>${record.temperature.toFixed(1)} °C</td>
          <td>${record.humidity.toFixed(1)} %</td>
      </tr>
  `).join("");
}

// =====================================================
// UPDATE RECORD COUNTS
// =====================================================

function updateCounts() {
  setText("historyCount", allRecords.length);
  setText("historyCountTop", allRecords.length);
}

// =====================================================
// SENSOR CHART
// =====================================================

function renderChart(records) {
  const canvas = $("sensorChart");

  if (!canvas || typeof Chart === "undefined") {
      console.warn("[GLORY] Chart.js or sensorChart is unavailable.");
      return;
  }

  const chartRecords = records.slice(-50);

  const labels = chartRecords.map(item =>
      `${item.date} ${item.time}`
  );

  const temperature = chartRecords.map(item => item.temperature);
  const humidity = chartRecords.map(item => item.humidity);

  if (chart) {
      chart.destroy();
      chart = null;
  }

  chart = new Chart(canvas, {
      type: "line",

      data: {
          labels,

          datasets: [
              {
                  label: "Temperature (°C)",
                  data: temperature,
                  borderColor: "#ff4fa3",
                  backgroundColor: "rgba(255,79,163,.12)",
                  yAxisID: "y",
                  tension: 0.3,
                  fill: true
              },
              {
                  label: "Humidity (%)",
                  data: humidity,
                  borderColor: "#a855f7",
                  backgroundColor: "rgba(168,85,247,.10)",
                  yAxisID: "y1",
                  tension: 0.3,
                  fill: true
              }
          ]
      },

      options: {
          responsive: true,
          maintainAspectRatio: false,

          interaction: {
              mode: "index",
              intersect: false
          },

          plugins: {
              legend: {
                  labels: {
                      color: "#fff7fc"
                  }
              }
          },

          scales: {
              x: {
                  ticks: {
                      color: "#d8bfd0",
                      maxTicksLimit: 8
                  },
                  grid: {
                      color: "rgba(255,255,255,.06)"
                  }
              },

              y: {
                  type: "linear",
                  position: "left",

                  title: {
                      display: true,
                      text: "Temperature (°C)",
                      color: "#ff8ac7"
                  },

                  ticks: {
                      color: "#ff8ac7"
                  },

                  grid: {
                      color: "rgba(255,255,255,.07)"
                  }
              },

              y1: {
                  type: "linear",
                  position: "right",

                  title: {
                      display: true,
                      text: "Humidity (%)",
                      color: "#c4a0ff"
                  },

                  ticks: {
                      color: "#c4a0ff"
                  },

                  grid: {
                      drawOnChartArea: false
                  }
              }
          }
      }
  });
}

// =====================================================
// HISTORY FILTER
// =====================================================

function applyHistoryFilter() {
  const dateInput = $("historyDate");

  if (!dateInput) return;

  selectedDate = dateInput.value || null;

  const filtered = selectedDate
      ? allRecords.filter(item => item.date === selectedDate)
      : allRecords;

  renderTable("historyRows", filtered);
}

// =====================================================
// FIREBASE SENSOR LISTENER
// =====================================================

function listenToSensorData() {
  const dataRef = ref(db, "/ESP32_Data");

  onValue(dataRef, (snapshot) => {
      const data = snapshot.val();

      allRecords = collectRecords(data);

      updateCounts();
      renderTable("dataRows", allRecords);
      renderChart(allRecords);

      if (allRecords.length > 0) {
          updateLatestRecord(allRecords[allRecords.length - 1]);
      } else {
          setText("sensorConnection", "No records yet");
      }

      applyHistoryFilter();

  }, (error) => {
      console.error("[GLORY] Sensor data error:", error);
      setText("sensorConnection", "Read error");
  });
}

// =====================================================
// MOTION STATUS LISTENER
// =====================================================

function listenToMotion() {
  onValue(
      ref(db, "/Motion_Status/detected"),

      (snapshot) => {
          const detected = snapshot.val() === true;

          setText(
              "motionValue",
              detected ? "DETECTED" : "CLEAR"
          );

          setText(
              "motionDescription",
              detected
                  ? "Movement detected"
                  : "No movement detected"
          );

          setText(
              "motionStatus",
              detected ? "Motion detected" : "No motion"
          );
      },

      (error) => {
          console.error("[GLORY] Motion status error:", error);
          setText("motionStatus", "Unavailable");
      }
  );
}

// =====================================================
// LED STATUS LISTENER
// =====================================================

function listenToLEDStatus(ledNumber) {
  const ledRef = ref(db, `/LED_Status/LED${ledNumber}`);

  onValue(
      ledRef,

      (snapshot) => {
          const isOn = snapshot.val() === true;

          setText(
              `led${ledNumber}Status`,
              isOn ? "ON" : "OFF"
          );
      },

      (error) => {
          console.error(
              `[GLORY] LED${ledNumber} status error:`,
              error
          );
      }
  );
}

// =====================================================
// SEND LED COMMAND
// =====================================================

async function sendLEDCommand(ledNumber, state) {
  try {
      await set(
          ref(db, `/LED_Control/LED${ledNumber}`),
          state
      );

      console.log(
          `[GLORY LED${ledNumber}] Command sent:`,
          state
      );

  } catch (error) {
      console.error(
          `[GLORY LED${ledNumber}] Command failed:`,
          error
      );

      alert(
          `Unable to send LED ${ledNumber} command. Check Firebase connection and rules.`
      );
  }
}

// =====================================================
// LED BUTTONS
// =====================================================

function setupLEDButtons() {
  addClick("led1On", () => sendLEDCommand(1, true));
  addClick("led1Off", () => sendLEDCommand(1, false));

  addClick("led2On", () => sendLEDCommand(2, true));
  addClick("led2Off", () => sendLEDCommand(2, false));
}

// =====================================================
// HISTORY BUTTONS
// =====================================================

function setupHistoryButtons() {
  addClick("showHistoryBtn", applyHistoryFilter);

  addClick("showAllBtn", () => {
      setValue("historyDate", "");
      selectedDate = null;

      renderTable("historyRows", allRecords);
  });

  addClick("refreshBtn", async () => {
      try {
          const snapshot = await get(ref(db, "/ESP32_Data"));

          allRecords = collectRecords(snapshot.val());

          updateCounts();
          renderTable("dataRows", allRecords);

          const filtered = selectedDate
              ? allRecords.filter(item => item.date === selectedDate)
              : allRecords;

          renderTable("historyRows", filtered);
          renderChart(allRecords);

          if (allRecords.length > 0) {
              updateLatestRecord(allRecords[allRecords.length - 1]);
          }

          console.log("[GLORY] Sensor data refreshed.");

      } catch (error) {
          console.error("[GLORY] Refresh failed:", error);

          alert(
              "Unable to refresh data. Please check your connection."
          );
      }
  });
}

// =====================================================
// ACTIVITY 8 SETTINGS MESSAGE
// =====================================================

function showSettingsMessage(message, isError = false) {
  const target = $("settingsMessage");

  if (!target) return;

  target.textContent = message;
  target.style.color = isError ? "#ff7b9c" : "#54e6a3";
}

// =====================================================
// LOAD SETTINGS INTO FORM
// =====================================================

function setSettingsForm(settings) {
  setValue(
      "temperatureLow",
      settings.temperatureLow ?? DEFAULT_SETTINGS.temperatureLow
  );

  setValue(
      "temperatureHigh",
      settings.temperatureHigh ?? DEFAULT_SETTINGS.temperatureHigh
  );

  setValue(
      "humidityLow",
      settings.humidityLow ?? DEFAULT_SETTINGS.humidityLow
  );

  setValue(
      "humidityHigh",
      settings.humidityHigh ?? DEFAULT_SETTINGS.humidityHigh
  );

  setValue(
      "recipientEmail",
      settings.recipientEmail ?? ""
  );

  setChecked(
      "emailEnabled",
      settings.emailEnabled ?? true
  );

  setChecked(
      "motionEmailEnabled",
      settings.motionEmailEnabled ?? true
  );
}

// =====================================================
// FIREBASE ACTIVITY 8 SETTINGS LISTENER
// =====================================================

function listenToActivity8Settings() {
  onValue(
      ref(db, SETTINGS_PATH),

      (snapshot) => {
          const saved = snapshot.val() || {};

          setSettingsForm({
              ...DEFAULT_SETTINGS,
              ...saved
          });

          showSettingsMessage(
              "Settings synchronized with Firebase."
          );
      },

      (error) => {
          console.error(
              "[GLORY ACTIVITY 8] Settings read error:",
              error
          );

          showSettingsMessage(
              "Unable to load settings. Check Firebase rules.",
              true
          );
      }
  );
}

// =====================================================
// SAVE ACTIVITY 8 SETTINGS
// =====================================================

async function saveActivity8Settings() {
  const temperatureLowElement = $("temperatureLow");
  const temperatureHighElement = $("temperatureHigh");
  const humidityLowElement = $("humidityLow");
  const humidityHighElement = $("humidityHigh");
  const recipientElement = $("recipientEmail");
  const emailElement = $("emailEnabled");
  const motionElement = $("motionEmailEnabled");

  if (
      !temperatureLowElement ||
      !temperatureHighElement ||
      !humidityLowElement ||
      !humidityHighElement ||
      !recipientElement ||
      !emailElement ||
      !motionElement
  ) {
      showSettingsMessage(
          "Some Activity 8 settings fields are missing from index.html.",
          true
      );
      return;
  }

  const settings = {
      temperatureLow: Number(temperatureLowElement.value),
      temperatureHigh: Number(temperatureHighElement.value),
      humidityLow: Number(humidityLowElement.value),
      humidityHigh: Number(humidityHighElement.value),
      recipientEmail: recipientElement.value.trim(),
      emailEnabled: emailElement.checked,
      motionEmailEnabled: motionElement.checked
  };

  if (
      !Number.isFinite(settings.temperatureLow) ||
      !Number.isFinite(settings.temperatureHigh) ||
      !Number.isFinite(settings.humidityLow) ||
      !Number.isFinite(settings.humidityHigh)
  ) {
      showSettingsMessage(
          "Please enter valid threshold values.",
          true
      );
      return;
  }

  if (settings.temperatureLow >= settings.temperatureHigh) {
      showSettingsMessage(
          "Temperature LOW must be lower than Temperature HIGH.",
          true
      );
      return;
  }

  if (
      settings.humidityLow >= settings.humidityHigh ||
      settings.humidityLow < 0 ||
      settings.humidityHigh > 100
  ) {
      showSettingsMessage(
          "Humidity must be valid (0–100), and LOW must be lower than HIGH.",
          true
      );
      return;
  }

  if (
      settings.recipientEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.recipientEmail)
  ) {
      showSettingsMessage(
          "Please enter a valid recipient email address.",
          true
      );
      return;
  }

  try {
      await update(
          ref(db, SETTINGS_PATH),
          settings
      );

      showSettingsMessage(
          "Activity 8 settings saved successfully!"
      );

      console.log("[GLORY ACTIVITY 8] Settings saved.");

  } catch (error) {
      console.error(
          "[GLORY ACTIVITY 8] Settings save error:",
          error
      );

      showSettingsMessage(
          "Save failed. Check Firebase authentication and database rules.",
          true
      );
  }
}

// =====================================================
// ACTIVITY 8 SETTINGS BUTTONS
// =====================================================

function setupActivity8Settings() {
  addClick("saveSettingsBtn", saveActivity8Settings);

  addClick("resetSettingsBtn", () => {
      setSettingsForm(DEFAULT_SETTINGS);

      showSettingsMessage(
          "Default values loaded. Click Save Settings to apply them."
      );
  });

  listenToActivity8Settings();
}

// =====================================================
// START DASHBOARD
// =====================================================

function startDashboard() {
  console.log("[GLORY] Starting dashboard...");

  setConnection(true, "Connected");

  listenToSensorData();
  listenToMotion();

  listenToLEDStatus(1);
  listenToLEDStatus(2);

  setupLEDButtons();
  setupHistoryButtons();
  setupActivity8Settings();

  console.log("[GLORY] Dashboard initialized.");
}

// =====================================================
// FIREBASE AUTHENTICATION
// =====================================================

signInAnonymously(auth).catch((error) => {
  console.error(
      "[GLORY] Anonymous sign-in failed:",
      error
  );

  setConnection(false, "Authentication failed");
});

onAuthStateChanged(auth, (user) => {
  if (user) {
      console.log(
          "[GLORY] Firebase authenticated:",
          user.uid
      );

      startDashboard();

  } else {
      setConnection(false, "Not authenticated");
  }
});

// =====================================================
// INTERNET CONNECTION STATUS
// =====================================================

window.addEventListener("online", () => {
  console.log("[GLORY] Browser is online");
});

window.addEventListener("offline", () => {
  setConnection(false, "Offline");
  setText("sensorConnection", "Offline");
});

console.log("[GLORY] Activity 8 app.js loaded successfully.");
