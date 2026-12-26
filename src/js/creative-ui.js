/* ==========================================================================
   UNIQUE EXPERIENCE SECTION CONTROLLER (#experience ONLY)
   ========================================================================== */
(() => {
  "use strict";

  function enhanceExperienceSection() {
    const expList = document.getElementById("expList");
    if (!expList) return;

    function buildConsole() {
      const items = Array.from(expList.querySelectorAll(":scope > article.tl"));
      if (!items.length || expList.dataset.consoleBuilt === "true") return;

      const records = items.map((el, idx) => {
        const num = el.querySelector(".n")?.textContent?.trim() || String(idx + 1).padStart(2, "0");
        const role = el.querySelector("h3")?.textContent?.trim() || "Intern";
        const company = el.querySelector(".co")?.textContent?.trim() || "";
        const period = el.querySelector("small")?.textContent?.trim() || "";
        const points = Array.from(el.querySelectorAll("ul li")).map(li => li.textContent.trim());
        const imgEl = el.querySelector("img");
        const imSpan = el.querySelector(".im");
        const certId = imSpan?.dataset?.id || imgEl?.alt || "";
        const imgSrc = imgEl?.src || "";
        return { num, role, company, period, points, certId, imgSrc };
      });

      expList.dataset.consoleBuilt = "true";

      const consoleWrap = document.createElement("div");
      consoleWrap.className = "exp-console";

      const rail = document.createElement("div");
      rail.className = "exp-rail";
      rail.setAttribute("role", "tablist");
      rail.setAttribute("aria-label", "Internship roles");

      const stage = document.createElement("div");
      stage.className = "exp-stage";
      stage.setAttribute("role", "tabpanel");

      let activeIdx = 0;

      const EXT = ["jpg", "png", "jpeg", "webp"];
      function resolveCertImg(id, cb) {
        if (!id) return cb(null);
        let i = 0;
        function next() {
          if (i >= EXT.length) return cb(null);
          const url = `assets/images/internships/${id}.${EXT[i++]}`;
          const test = new Image();
          test.onload = () => cb(url);
          test.onerror = next;
          test.src = url;
        }
        next();
      }

      function renderStage(index) {
        activeIdx = (index + records.length) % records.length;
        const rec = records[activeIdx];

        rail.querySelectorAll(".exp-tab").forEach((btn, i) => {
          const isAct = i === activeIdx;
          btn.classList.toggle("is-active", isAct);
          btn.setAttribute("aria-selected", String(isAct));
        });

        stage.innerHTML = `
          <div>
            <div class="exp-stage-meta">
              <span class="exp-badge"><i></i> Dossier ${rec.num} · Internship</span>
              <span class="exp-period-pill">${rec.period}</span>
            </div>
            <div class="exp-stage-grid ${rec.imgSrc || rec.certId ? "" : "no-media"}">
              <div>
                <h3 class="exp-stage-title">${rec.role}</h3>
                <p class="exp-stage-company">${rec.company}</p>
                <ul class="exp-stage-points">
                  ${rec.points.map(p => `<li>${p}</li>`).join("")}
                </ul>
              </div>
              <div class="exp-cert-slot"></div>
            </div>
          </div>
          <div class="exp-stage-footer">
            <span class="exp-counter">${rec.num} / ${String(records.length).padStart(2, "0")}</span>
            <div class="exp-nav-btns">
              <button type="button" class="exp-nav-btn" data-dir="-1">← Prev</button>
              <button type="button" class="exp-nav-btn" data-dir="1">Next →</button>
            </div>
          </div>
        `;

        const slot = stage.querySelector(".exp-cert-slot");
        const grid = stage.querySelector(".exp-stage-grid");

        function mountImage(url) {
          if (!url || !slot) {
            grid?.classList.add("no-media");
            slot?.remove();
            return;
          }
          rec.imgSrc = url;
          slot.innerHTML = `
            <div class="exp-cert-frame tl" title="Click to enlarge certificate">
              <img src="${url}" alt="${rec.company} internship certificate" loading="lazy">
              <div class="exp-cert-caption">
                <span>Certificate</span>
                <span>Zoom ↗</span>
              </div>
            </div>
          `;
        }

        if (rec.imgSrc) {
          mountImage(rec.imgSrc);
        } else if (rec.certId) {
          resolveCertImg(rec.certId, mountImage);
        } else {
          grid?.classList.add("no-media");
          slot?.remove();
        }

        stage.querySelectorAll(".exp-nav-btn").forEach(btn => {
          btn.addEventListener("click", () => {
            renderStage(activeIdx + Number(btn.dataset.dir));
          });
        });
      }

      records.forEach((rec, i) => {
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = "exp-tab";
        tab.setAttribute("role", "tab");
        tab.innerHTML = `
          <div class="exp-tab-top">
            <span>${rec.num}</span>
            <span>${rec.period}</span>
          </div>
          <div class="exp-tab-role">${rec.role}</div>
          <div class="exp-tab-co">${rec.company}</div>
        `;
        tab.addEventListener("click", () => renderStage(i));
        rail.appendChild(tab);
      });

      consoleWrap.appendChild(rail);
      consoleWrap.appendChild(stage);
      expList.replaceChildren(consoleWrap);
      renderStage(0);
    }

    buildConsole();
    const obs = new MutationObserver(() => {
      if (expList.querySelector(":scope > article.tl")) {
        buildConsole();
        obs.disconnect();
      }
    });
    obs.observe(expList, { childList: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", enhanceExperienceSection);
  } else {
    enhanceExperienceSection();
  }
})();
