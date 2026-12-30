const $ = id => document.getElementById(id);
const form = $("form"), aside = document.querySelector("aside");

const samples = {
  low: [35, 85000, "MORTGAGE", 8, "HOMEIMPROVEMENT", "A", 10000, 7.49, "N", 10],
  high: [23, 24000, "RENT", 0, "PERSONAL", "F", 12000, 18.9, "Y", 2]
};

const ratio = () => {
  const income = +form.person_income.value, amount = +form.loan_amnt.value;
  return income > 0 ? Math.round(amount / income * 100) / 100 : 0;
};
const showRatio = () => $("ratio").textContent = ratio() ? Math.round(ratio() * 100) + "%" : "–";
form.addEventListener("input", showRatio);

document.querySelectorAll("[data-sample]").forEach(btn => btn.onclick = () => {
  const fields = form.querySelectorAll("input,select");
  samples[btn.dataset.sample].forEach((v, i) => fields[i].value = v);
  showRatio();
});

function countUp(target) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("pct").textContent = target.toFixed(1) + "%";
    return;
  }
  const start = performance.now();
  requestAnimationFrame(function step(now) {
    const t = Math.min(Math.max((now - start) / 1000, 0), 1);
    $("pct").textContent = (target * (1 - (1 - t) ** 3)).toFixed(1) + "%";
    if (t < 1) requestAnimationFrame(step);
  });
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  ["person_age", "person_income", "loan_amnt", "loan_int_rate", "cb_person_cred_hist_length"]
    .forEach(k => data[k] = Number(data[k]));
  data.loan_percent_income = ratio();

  const btn = $("submit");
  btn.disabled = true;
  btn.textContent = "Checking…";
  try {
    const res = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Server returned " + res.status);
    const r = await res.json();
    const p = r.Default_probability * 100;
    aside.style.setProperty("--tone", r.Default_prediction ? "var(--bad)" : "var(--good)");
    $("arc").style.strokeDasharray = `${p} 100`;
    $("mark").style.opacity = 1;
    $("mark").style.transform = `rotate(${r.Threshold * 180}deg)`;
    countUp(p);
    $("verdict").textContent = r.Result;
    $("detail").textContent = `High risk starts at ${(r.Threshold * 100).toFixed(1)}% (the line on the gauge).`;
    if (innerWidth <= 1100) aside.scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    aside.style.removeProperty("--tone");
    $("arc").style.strokeDasharray = "0 100";
    $("mark").style.opacity = 0;
    $("pct").textContent = "–";
    $("verdict").textContent = "Check failed";
    $("detail").textContent = err.message + ". Look at the server logs, then try again.";
  } finally {
    btn.disabled = false;
    btn.textContent = "Check risk";
  }
});
