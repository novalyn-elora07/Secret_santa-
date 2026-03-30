/**
 * script.js – Secret Santa Generator Frontend Logic
 * Handles:
 *   - Dynamic participant name rows
 *   - Form validation & serialization
 *   - Paste-to-load names
 *   - Table toggle on result page
 *   - Copy assignments to clipboard
 *   - Print results
 *   - History item expand/collapse
 */

"use strict";

/* =====================================================
   PARTICIPANT INPUT – INDEX PAGE
   ===================================================== */

let participantCount = 0;

/**
 * Count existing rows and update the global counter & badge.
 */
function syncCount() {
  const rows = document.querySelectorAll(".participant-row");
  participantCount = rows.length;

  const badge = document.getElementById("participantCount");
  if (badge) badge.textContent = participantCount;

  // Re-number all rows
  rows.forEach((row, i) => {
    const numEl = row.querySelector(".participant-number");
    if (numEl) numEl.textContent = i + 1;
    row.setAttribute("data-index", i);
  });
}

/**
 * Add a new participant input row.
 */
function addParticipant() {
  const list = document.getElementById("participantsList");
  if (!list) return;

  const currentRows = list.querySelectorAll(".participant-row").length;
  const newIndex = currentRows;

  const row = document.createElement("div");
  row.className = "participant-row";
  row.setAttribute("data-index", newIndex);
  row.innerHTML = `
    <div class="participant-number">${newIndex + 1}</div>
    <input
      type="text"
      class="participant-input"
      placeholder="Enter name…"
      autocomplete="off"
      id="participant_${newIndex}"
    />
    <button type="button" class="btn-remove" onclick="removeParticipant(this)" title="Remove">×</button>
  `;

  list.appendChild(row);

  // Focus the new input
  const input = row.querySelector(".participant-input");
  if (input) setTimeout(() => input.focus(), 50);

  syncCount();
}

/**
 * Remove a participant row (minimum 2 must remain).
 * @param {HTMLElement} btn – The remove button that was clicked
 */
function removeParticipant(btn) {
  const list = document.getElementById("participantsList");
  if (!list) return;

  const rows = list.querySelectorAll(".participant-row");
  if (rows.length <= 2) {
    shakeElement(btn.closest(".participant-row"));
    showInlineError("You need at least 2 participants!");
    return;
  }

  const row = btn.closest(".participant-row");
  row.style.transition = "opacity 0.2s, transform 0.2s";
  row.style.opacity = "0";
  row.style.transform = "translateX(-14px)";
  setTimeout(() => { row.remove(); syncCount(); }, 200);
}

/**
 * Load names from the paste textarea into individual rows.
 */
function loadFromPaste() {
  const textarea = document.getElementById("pasteInput");
  if (!textarea || !textarea.value.trim()) return;

  const names = textarea.value
    .split(/[,\n]+/)
    .map(n => n.trim())
    .filter(n => n.length > 0);

  if (names.length === 0) return;

  const list = document.getElementById("participantsList");
  if (!list) return;

  // Clear existing rows
  list.innerHTML = "";

  names.forEach((name, i) => {
    const row = document.createElement("div");
    row.className = "participant-row";
    row.setAttribute("data-index", i);
    row.innerHTML = `
      <div class="participant-number">${i + 1}</div>
      <input
        type="text"
        class="participant-input"
        placeholder="Enter name…"
        autocomplete="off"
        id="participant_${i}"
        value="${escapeHtml(name)}"
      />
      <button type="button" class="btn-remove" onclick="removeParticipant(this)" title="Remove">×</button>
    `;
    list.appendChild(row);
  });

  syncCount();
  textarea.value = "";

  // Soft flash the list
  list.style.transition = "opacity 0.15s";
  list.style.opacity = "0.4";
  setTimeout(() => { list.style.opacity = "1"; }, 150);
}

/**
 * Serialize all participant inputs into the hidden field before submit.
 * @returns {boolean} false if validation fails
 */
function serializeParticipants() {
  const inputs = document.querySelectorAll(".participant-input");
  const names = [];

  inputs.forEach(input => {
    const val = input.value.trim();
    if (val) names.push(val);
  });

  // Validation: minimum 2
  if (names.length < 2) {
    showInlineError("Please add at least 2 participant names.");
    return false;
  }

  document.getElementById("participantsHidden").value = names.join(",");
  return true;
}

/* =====================================================
   FORM SUBMISSION
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
  syncCount();

  const form = document.getElementById("santaForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      if (!serializeParticipants()) {
        e.preventDefault();
        return;
      }

      // Show loading state on button
      const btn = document.getElementById("generateBtn");
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span class="btn-icon">⏳</span> Generating…';
      }
    });
  }

  // Allow pressing Enter in an input to add next participant
  document.body.addEventListener("keydown", (e) => {
    if (
      e.key === "Enter" &&
      e.target.classList.contains("participant-input")
    ) {
      e.preventDefault();
      const rows = document.querySelectorAll(".participant-row");
      const currentRow = e.target.closest(".participant-row");
      const idx = Array.from(rows).indexOf(currentRow);

      if (idx === rows.length - 1) {
        addParticipant();
      } else {
        // Focus next
        const nextInput = rows[idx + 1].querySelector(".participant-input");
        if (nextInput) nextInput.focus();
      }
    }
  });
});

/* =====================================================
   RESULT PAGE – TABLE TOGGLE
   ===================================================== */

function toggleTable() {
  const table = document.getElementById("assignmentTable");
  const btn = document.getElementById("tableToggleBtn");
  if (!table || !btn) return;

  if (table.classList.contains("hidden")) {
    table.classList.remove("hidden");
    btn.textContent = "Hide Table";
  } else {
    table.classList.add("hidden");
    btn.textContent = "Show Table";
  }
}

/* =====================================================
   RESULT PAGE – COPY TO CLIPBOARD
   ===================================================== */

function copyResults() {
  if (typeof assignmentData === "undefined") return;

  const lines = Object.entries(assignmentData).map(
    ([giver, receiver]) => `🎅 ${giver}  →  🎁 ${receiver}`
  );

  const text = [
    "🎄 Secret Santa Assignments 🎄",
    "================================",
    ...lines,
    "================================",
    "Generated by Secret Santa Generator",
  ].join("\n");

  navigator.clipboard
    .writeText(text)
    .then(() => showToast("✅ Copied to clipboard!"))
    .catch(() => {
      // Fallback for older browsers
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("✅ Copied to clipboard!");
    });
}

/* =====================================================
   RESULT PAGE – PRINT
   ===================================================== */

function printResults() {
  window.print();
}

/* =====================================================
   HISTORY PAGE – EXPAND/COLLAPSE
   ===================================================== */

function toggleHistoryItem(btn) {
  const card = btn.closest(".history-card");
  if (!card) return;

  const body = card.querySelector(".history-body");
  if (!body) return;

  if (body.classList.contains("hidden")) {
    body.classList.remove("hidden");
    btn.textContent = "Hide ▴";
  } else {
    body.classList.add("hidden");
    btn.textContent = "Show ▾";
  }
}

/* =====================================================
   UTILITIES
   ===================================================== */

/**
 * Show a floating toast message.
 * @param {string} message
 * @param {number} duration - milliseconds (default 2500)
 */
function showToast(message, duration = 2500) {
  let toast = document.getElementById("copyToast");

  if (!toast) {
    toast = document.createElement("div");
    toast.id = "copyToast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.remove("hidden");

  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.add("hidden");
  }, duration);
}

/**
 * Show a small inline error message below the form.
 * @param {string} message
 */
function showInlineError(message) {
  // Remove any existing inline error
  const existing = document.querySelector(".inline-error");
  if (existing) existing.remove();

  const err = document.createElement("div");
  err.className = "alert alert-error inline-error";
  err.style.marginTop = "0.75rem";
  err.innerHTML = `
    <span class="alert-icon">⚠️</span>
    <span>${escapeHtml(message)}</span>
    <button class="alert-close" onclick="this.parentElement.remove()">×</button>
  `;

  const form = document.getElementById("santaForm");
  if (form) {
    form.insertAdjacentElement("afterend", err);
    setTimeout(() => err.remove(), 4000);
  }
}

/**
 * Apply a shake animation to an element.
 * @param {HTMLElement} el
 */
function shakeElement(el) {
  if (!el) return;
  el.style.animation = "none";
  el.offsetHeight; // reflow
  el.style.animation = "shake 0.35s ease";
  setTimeout(() => { el.style.animation = ""; }, 400);
}

/**
 * Escape HTML special characters.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
  return String(str).replace(/[&<>"']/g, m => map[m]);
}
