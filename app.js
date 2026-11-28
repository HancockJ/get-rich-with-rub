// Today's date in Eastern time, as YYYY-MM-DD.
function todayET() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
}

function fmtOdds(o) { return o > 0 ? "+" + o : String(o); }

function fmtDate(d) {
  return new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Units won or lost on a graded pick.
function profit(p) {
  if (p.result === "W") return p.odds > 0 ? p.units * p.odds / 100 : p.units * 100 / -p.odds;
  if (p.result === "L") return -p.units;
  return 0;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function signed(n) { return (n > 0 ? "+" : "") + n.toFixed(2); }

function render() {
  const today = todayET();
  document.getElementById("today").textContent =
    new Date(today + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  const todays = PICKS.filter(p => p.date === today);
  document.getElementById("free-picks").innerHTML = todays.length
    ? todays.map(p => `
      <div class="pick">
        <div class="game">${esc(p.game)}</div>
        <div class="play">${esc(p.pick)}</div>
        <div class="meta"><span>Odds <b>${fmtOdds(p.odds)}</b></span><span>Units <b>${p.units}</b></span>${p.result ? `<span>Result <b>${p.result}</b></span>` : ""}</div>
        ${p.note ? `<div class="note">${esc(p.note)}</div>` : ""}
      </div>`).join("")
    : `<div class="empty">Today's free pick hasn't dropped yet. Check back before tip-off.</div>`;

  const graded = PICKS.filter(p => p.result);
  const w = graded.filter(p => p.result === "W").length;
  const l = graded.filter(p => p.result === "L").length;
  const pu = graded.filter(p => p.result === "P").length;
  const units = graded.reduce((s, p) => s + profit(p), 0);
  const risked = graded.filter(p => p.result !== "P").reduce((s, p) => s + p.units, 0);
  const roi = risked ? units / risked * 100 : 0;
  const cls = n => n > 0 ? "up" : n < 0 ? "down" : "";

  document.getElementById("stats").innerHTML = `
    <div class="stat"><div class="v">${w}-${l}${pu ? "-" + pu : ""}</div><div class="k">Record</div></div>
    <div class="stat"><div class="v ${cls(units)}">${signed(units)}</div><div class="k">Units</div></div>
    <div class="stat"><div class="v ${cls(roi)}">${roi.toFixed(1)}%</div><div class="k">ROI</div></div>`;

  document.getElementById("history").innerHTML = graded.length
    ? `<table>
        <tr><th>Date</th><th>Pick</th><th>Odds</th><th class="res">Units</th></tr>
        ${graded.map(p => `<tr>
          <td>${fmtDate(p.date)}</td>
          <td>${esc(p.pick)}<small>${esc(p.game)}</small></td>
          <td>${fmtOdds(p.odds)}</td>
          <td class="res ${cls(profit(p))}">${p.result} ${signed(profit(p))}</td>
        </tr>`).join("")}
      </table>`
    : `<div class="empty">The record starts with Rub's first graded pick.</div>`;
}

render();
