/* ==========================================================================
   CREATIVE UI & MOBILE CAREER PATH ACCORDION + FILTER CONTROLLER
   ========================================================================== */
(() => {
  "use strict";

  function enhanceCareerPath() {
    const journeySection = document.getElementById("journey");
    const timeline = document.getElementById("journeyTimeline");
    if (!journeySection || !timeline) return;

    const cards = Array.from(timeline.querySelectorAll(".journey-card"));
    if (!cards.length) return;

    // 1. Classify each card by stage type & wrap collapsible body for mobile
    cards.forEach((card, index) => {
      const title = (card.querySelector("h3")?.textContent || "").toLowerCase();
      let kind = "internship";
      if (title.includes("education") || title.includes("school") || title.includes("undergraduate")) {
        kind = "education";
      } else if (title.includes("training") || title.includes("agentic")) {
        kind = "training";
      }
      card.dataset.kind = kind;

      // Wrap description, tags, and detail into .journey-card-body so mobile can cleanly expand/collapse
      if (!card.querySelector(".journey-card-body")) {
        const body = document.createElement("div");
        body.className = "journey-card-body";

        const movable = [];
        card.querySelectorAll(":scope > p, :scope > .journey-tags, :scope > .journey-detail").forEach(el => {
          movable.push(el);
        });

        movable.forEach(el => body.appendChild(el));
        card.appendChild(body);

        // Add mobile toggle button
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "journey-mobile-toggle";
        toggleBtn.setAttribute("aria-expanded", index === 0 ? "true" : "false");
        toggleBtn.innerHTML = `<span class="lbl-txt">${index === 0 ? "Hide details" : "View details"}</span> <span class="chev">▾</span>`;

        if (index === 0) {
          card.classList.add("is-expanded");
        }

        toggleBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const expanded = card.classList.toggle("is-expanded");
          toggleBtn.setAttribute("aria-expanded", String(expanded));
          const lbl = toggleBtn.querySelector(".lbl-txt");
          if (lbl) lbl.textContent = expanded ? "Hide details" : "View details";
        });

        card.appendChild(toggleBtn);
      }
    });

    // 2. Inject Filter Pills into .journey-heading
    const heading = journeySection.querySelector(".journey-heading");
    if (heading && !heading.querySelector(".journey-filter-bar")) {
      const filterBar = document.createElement("div");
      filterBar.className = "journey-filter-bar";
      filterBar.setAttribute("role", "tablist");
      filterBar.setAttribute("aria-label", "Filter career milestones");

      const filters = [
        { id: "all", label: "All Milestones" },
        { id: "education", label: "Education" },
        { id: "internship", label: "Internships" },
        { id: "training", label: "AI Training" }
      ];

      filters.forEach((f, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "journey-filter-btn" + (idx === 0 ? " is-active" : "");
        btn.dataset.filter = f.id;
        btn.textContent = f.label;

        btn.addEventListener("click", () => {
          filterBar.querySelectorAll(".journey-filter-btn").forEach(b => b.classList.remove("is-active"));
          btn.classList.add("is-active");

          let firstVisible = true;
          cards.forEach(card => {
            const match = f.id === "all" || card.dataset.kind === f.id;
            card.classList.toggle("is-hidden-filter", !match);
            if (match && firstVisible) {
              card.classList.add("is-expanded");
              const t = card.querySelector(".journey-mobile-toggle");
              if (t) {
                t.setAttribute("aria-expanded", "true");
                const lbl = t.querySelector(".lbl-txt");
                if (lbl) lbl.textContent = "Hide details";
              }
              firstVisible = false;
            }
          });
        });

        filterBar.appendChild(btn);
      });

      heading.appendChild(filterBar);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", enhanceCareerPath);
  } else {
    enhanceCareerPath();
  }
})();
