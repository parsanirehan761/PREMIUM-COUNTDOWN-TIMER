"use strict";

const DAY = 24 * 60 * 60 * 1000;
const milestones = [
  { id: "week", offset: 7 * DAY, title: "1 Week Left" },
  { id: "two-days", offset: 2 * DAY, title: "48 Hours Left" },
  { id: "one-day", offset: DAY, title: "24 Hours Left" },
  { id: "zero", offset: 60 * 60 * 1000, title: "0 Days Left" },
  { id: "final", offset: 0, title: "Day!" }
];

const targetInput = document.querySelector("#target-date");
const settingsToggle = document.querySelector(".settings-toggle");
const settingsPanel = document.querySelector("#settings-panel");
const milestoneTitle = document.querySelector("#next-milestone-title");
const milestoneSubtitle = document.querySelector("#next-milestone-subtitle");
const timeline = document.querySelector("#milestone-timeline");
const progressLine = document.querySelector(".timeline__track-progress");
let targetTime = createDefaultTarget();
let lastDisplay = {};

function createDefaultTarget() {
  // Default to one week from now; users can change the target from the settings control.
  return Date.now() + 7 * DAY;
}

function toLocalDateTimeValue(timestamp) {
  const date = new Date(timestamp);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
  return localDate.toISOString().slice(0, 16);
}

function updateDigitGroup(unit, value) {
  const digits = String(value).padStart(2, "0").split("");
  const pair = document.querySelector(`[data-unit="${unit}"] .digit-pair`);

  while (pair.children.length < digits.length) {
    const digit = document.createElement("span");
    digit.className = "digit";
    pair.append(digit);
  }
  while (pair.children.length > digits.length) {
    pair.lastElementChild.remove();
  }
  pair.classList.toggle("digit-pair--wide", digits.length > 2);
  pair.style.setProperty("--digit-count", String(digits.length));

  Array.from(pair.children).forEach((element, index) => {
    const nextDigit = digits[index] || "0";
    if (element.textContent !== nextDigit) {
      element.textContent = nextDigit;
      element.classList.add("is-changing");
      window.setTimeout(() => element.classList.remove("is-changing"), 180);
    }
  });
}

function getMilestoneState(now) {
  const milestoneTimes = milestones.map((milestone) => ({
    ...milestone,
    at: targetTime - milestone.offset
  }));
  const completedCount = milestoneTimes.filter((milestone) => now >= milestone.at).length;
  const activeIndex = Math.min(completedCount, milestoneTimes.length - 1);
  return { milestoneTimes, completedCount, activeIndex };
}

function formatTimeUntil(timestamp, now) {
  const totalSeconds = Math.max(0, Math.ceil((timestamp - now) / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `in ${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `in ${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `in ${minutes}m ${seconds}s`;
  }
  return `in ${seconds}s`;
}

function updateTimeline(now, state) {
  const steps = timeline.querySelectorAll(".timeline-step");
  steps.forEach((step, index) => {
    step.classList.toggle("is-complete", index < state.completedCount);
    step.classList.toggle("is-active", index === state.activeIndex && now < targetTime);
    step.classList.toggle("is-upcoming", index > state.activeIndex && now < targetTime);

    if (now >= targetTime) {
      step.classList.toggle("is-complete", true);
      step.classList.remove("is-active", "is-upcoming");
    }
  });

  const progressIndex = now >= targetTime
    ? steps.length - 1
    : state.activeIndex;
  const progressPercent = (progressIndex / (steps.length - 1)) * 100;
  progressLine.style.width = `${progressPercent}%`;
}

function updateMilestoneNotice(now, state) {
  if (now >= targetTime) {
    milestoneTitle.textContent = "Countdown Complete";
    milestoneSubtitle.textContent = "Your milestone has arrived.";
    return;
  }

  const next = state.milestoneTimes[state.activeIndex];
  if (!next || next.at <= now) {
    milestoneTitle.textContent = "0 Days Left";
    milestoneSubtitle.textContent = formatTimeUntil(targetTime, now);
    return;
  }

  milestoneTitle.textContent = next.title;
  milestoneSubtitle.textContent = `Don't miss out (${formatTimeUntil(next.at, now)})`;
}

function updateCountdown() {
  const now = Date.now();
  const remaining = Math.max(0, targetTime - now);
  const totalSeconds = Math.ceil(remaining / 1000);
  const values = {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60
  };

  Object.entries(values).forEach(([unit, value]) => {
    updateDigitGroup(unit, value);
  });

  const state = getMilestoneState(now);
  updateMilestoneNotice(now, state);
  updateTimeline(now, state);
}

function configureTarget(event) {
  event.preventDefault();
  const selectedTime = new Date(targetInput.value).getTime();

  if (!Number.isFinite(selectedTime)) {
    targetInput.setCustomValidity("Choose a valid date and time.");
    targetInput.reportValidity();
    return;
  }
  if (selectedTime <= Date.now()) {
    targetInput.setCustomValidity("Choose a future date and time.");
    targetInput.reportValidity();
    return;
  }

  targetInput.setCustomValidity("");
  targetTime = selectedTime;
  updateCountdown();
  settingsPanel.hidden = true;
  settingsToggle.setAttribute("aria-expanded", "false");
}

settingsToggle.addEventListener("click", () => {
  const isExpanded = settingsToggle.getAttribute("aria-expanded") === "true";
  settingsToggle.setAttribute("aria-expanded", String(!isExpanded));
  settingsPanel.hidden = isExpanded;
  if (!isExpanded) {
    targetInput.value = toLocalDateTimeValue(targetTime);
    targetInput.focus();
  }
});

settingsPanel.addEventListener("submit", configureTarget);
targetInput.addEventListener("input", () => targetInput.setCustomValidity(""));

updateCountdown();
window.setInterval(updateCountdown, 1000);
