
(() => {
  "use strict";

  // =========================================================
  // 1. HELPERS
  // =========================================================

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const J = url =>
    fetch(url)
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .catch(error => {
        console.warn(`Could not load ${url}:`, error);
        return null;
      });

  const esc = value =>
    String(value ?? "").replace(/[&<>"]/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;"
    }[char]));

  const EXT = ["png", "jpg", "jpeg", "webp", "svg"];

  // Automatically finds:
  // assets/images/<folder>/<id>.<extension>

  const findImg = (folder, id) =>
    new Promise(resolve => {
      let index = 0;

      function tryNext() {
        if (index >= EXT.length) {
          resolve(null);
          return;
        }

        const url =
          `assets/images/${folder}/${id}.${EXT[index++]}`;

        const image = new Image();

        image.onload = () => resolve(url);
        image.onerror = tryNext;
        image.src = url;
      }

      tryNext();
    });


  // =========================================================
  // 2. REVEAL ANIMATIONS
  // =========================================================

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12
  });


  // =========================================================
  // 3. SKILLS AND PROJECT SEARCH FILTERS
  // =========================================================

  function initializePortfolioFilters() {

    function setupFilter(config) {
      const container = document.getElementById(config.container);
      const searchInput = document.getElementById(config.search);
      const categorySelect = document.getElementById(config.category);
      const emptyMessage = document.getElementById(config.empty);

      if (!container || !searchInput || !categorySelect) return;

      function getCards() {
        return Array.from(container.children).filter(
          element => element.nodeType === 1
        );
      }

      function populateCategories() {
        const categories = [
          ...new Set(
            getCards()
              .map(card => card.dataset.category?.trim())
              .filter(Boolean)
          )
        ].sort((a, b) => a.localeCompare(b));

        categorySelect.innerHTML =
          '<option value="all">All Categories</option>';

        categories.forEach(category => {
          const option = document.createElement("option");
          option.value = category.toLowerCase();
          option.textContent = category;
          categorySelect.appendChild(option);
        });
      }

      function applyFilters() {
        const query = searchInput.value.trim().toLowerCase();
        const selectedCategory = categorySelect.value.toLowerCase();

        let visibleCount = 0;

        getCards().forEach(card => {
          const searchableText = card.textContent.toLowerCase();

          const cardCategory =
            (card.dataset.category || "").toLowerCase();

          const matchesSearch = searchableText.includes(query);

          const matchesCategory =
            selectedCategory === "all" ||
            cardCategory === selectedCategory;

          const visible = matchesSearch && matchesCategory;

          card.hidden = !visible;

          if (visible) visibleCount++;
        });

        if (emptyMessage) {
          emptyMessage.hidden = visibleCount !== 0;
        }
      }

      searchInput.addEventListener("input", applyFilters);
      categorySelect.addEventListener("change", applyFilters);

      populateCategories();
      applyFilters();

      // Update category options when the JSON renderer creates cards.
      const observer = new MutationObserver(() => {
        const previousValue = categorySelect.value;

        populateCategories();

        if (
          [...categorySelect.options].some(
            option => option.value === previousValue
          )
        ) {
          categorySelect.value = previousValue;
        }

        applyFilters();
      });

      observer.observe(container, {
        childList: true
      });
    }

    setupFilter({
      container: "skillGrid",
      search: "skillSearch",
      category: "skillCategory",
      empty: "skillEmpty"
    });

    setupFilter({
      container: "projList",
      search: "projectSearch",
      category: "projectCategory",
      empty: "projectEmpty"
    });
  }


  // =========================================================
  // 4. LOAD PORTFOLIO DATA
  // =========================================================

  async function loadPortfolioData() {

    const [projects, certificates, experience, skills] =
      await Promise.all([
        J("src/data/projects.json"),
        J("src/data/certifications.json"),
        J("src/data/experience.json"),
        J("src/data/skills.json")
      ]);


    // -------------------------------------------------------
    // SKILLS
    // -------------------------------------------------------

    if (skills && $("#skillGrid")) {

      $("#skillGrid").innerHTML =
        Object.entries(skills).map(([category, items]) => `
          <div class="sk rv" data-category="${esc(category)}">
            <h3>${esc(category)}</h3>

            <div class="chips">
              ${items.map((skill, index) => `
                <span style="--i:${index}">
                  ${esc(skill)}
                </span>
              `).join("")}
            </div>
          </div>
        `).join("");

      const technologies = [
        ...new Set(Object.values(skills).flat())
      ];

      if ($("#mq")) {
        $("#mq").innerHTML =
          [...technologies, ...technologies]
            .map(technology =>
              `<span>${esc(technology)}</span>`
            ).join("");
      }
    }


    // -------------------------------------------------------
    // EXPERIENCE — INTERACTIVE INTERNSHIP DOSSIER CONSOLE
    // -------------------------------------------------------

    if (Array.isArray(experience) && experience.length && $("#expList")) {
      const expContainer = $("#expList");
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

      function renderExpStage(index) {
        activeIdx = (index + experience.length) % experience.length;
        const item = experience[activeIdx];
        const num = String(activeIdx + 1).padStart(2, "0");

        rail.querySelectorAll(".exp-tab").forEach((btn, i) => {
          const isAct = i === activeIdx;
          btn.classList.toggle("is-active", isAct);
          btn.setAttribute("aria-selected", String(isAct));
        });

        stage.innerHTML = `
          <div>
            <div class="exp-stage-meta">
              <span class="exp-badge"><i></i> Dossier ${num} · Internship</span>
              <span class="exp-period-pill">${esc(item.period)}</span>
            </div>
            <div class="exp-stage-grid">
              <div>
                <h3 class="exp-stage-title">${esc(item.role)}</h3>
                <p class="exp-stage-company">${esc(item.company)}</p>
                <ul class="exp-stage-points">
                  ${(item.points || []).map(p => `<li>${esc(p)}</li>`).join("")}
                </ul>
              </div>
              <div class="exp-cert-slot"></div>
            </div>
          </div>
          <div class="exp-stage-footer">
            <span class="exp-counter">${num} / ${String(experience.length).padStart(2, "0")}</span>
            <div class="exp-nav-btns">
              <button type="button" class="exp-nav-btn" data-dir="-1">← Prev</button>
              <button type="button" class="exp-nav-btn" data-dir="1">Next →</button>
            </div>
          </div>
        `;

        const slot = stage.querySelector(".exp-cert-slot");
        const grid = stage.querySelector(".exp-stage-grid");

        if (item.id && slot) {
          findImg("internships", item.id).then(url => {
            if (!slot.isConnected) return;
            if (url) {
              slot.innerHTML = `
                <div class="exp-cert-frame tl" title="Click to enlarge certificate">
                  <img src="${url}" alt="${esc(item.company)} internship certificate" loading="lazy">
                  <div class="exp-cert-caption">
                    <span>Certificate</span>
                    <span>Zoom ↗</span>
                  </div>
                </div>
              `;
            } else {
              grid?.classList.add("no-media");
              slot.remove();
            }
          });
        } else {
          grid?.classList.add("no-media");
          slot?.remove();
        }

        stage.querySelectorAll(".exp-nav-btn").forEach(btn => {
          btn.addEventListener("click", () => {
            renderExpStage(activeIdx + Number(btn.dataset.dir));
          });
        });
      }

      experience.forEach((item, i) => {
        const num = String(i + 1).padStart(2, "0");
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = "exp-tab";
        tab.setAttribute("role", "tab");
        tab.innerHTML = `
          <div class="exp-tab-top">
            <span>${num}</span>
            <span>${esc(item.period)}</span>
          </div>
          <div class="exp-tab-role">${esc(item.role)}</div>
          <div class="exp-tab-co">${esc(item.company)}</div>
        `;
        tab.addEventListener("click", () => renderExpStage(i));
        rail.appendChild(tab);
      });

      consoleWrap.appendChild(rail);
      consoleWrap.appendChild(stage);
      expContainer.replaceChildren(consoleWrap);
      renderExpStage(0);
    }


    // -------------------------------------------------------
    // PROJECTS
    // -------------------------------------------------------

    if (projects && $("#projList")) {

      $("#projList").innerHTML =
        projects.map(project => `
          <article
            class="card rv"
            data-category="${esc(project.category || "Other")}">

            <div
              class="img"
              data-f="projects"
              data-id="${esc(project.id)}"
              data-a="${esc(project.title)}">

              ${esc(String(project.title).slice(0, 2))}

            </div>

            <div class="body">

              <h3>${esc(project.title)}</h3>

              <p>${esc(project.desc)}</p>

              <div class="chips">
                ${(project.tech || []).map(technology => `
                  <span>${esc(technology)}</span>
                `).join("")}
              </div>

              <div class="row">

                ${project.github ? `
                  <a
                    class="btn"
                    href="${esc(project.github)}"
                    target="_blank"
                    rel="noopener">
                    GitHub
                  </a>
                ` : ""}

                ${project.demo ? `
                  <a
                    class="btn primary"
                    href="${esc(project.demo)}"
                    target="_blank"
                    rel="noopener">
                    Demo
                  </a>
                ` : ""}

              </div>

            </div>
          </article>
        `).join("");
    }


    // -------------------------------------------------------
    // CERTIFICATES — FOREST COLLECTION
    // -------------------------------------------------------

    const categoryGrid = $("#certCategories");
    const certificateGrid = $("#certList");
    const collectionView = $("#certCollectionView");
    const collectionTitle = $("#certCollectionTitle");
    const collectionDescription = $("#certCollectionDescription");
    const collectionCount = $("#certCollectionCount");
    const backButton = $("#certBack");

    const certificateCategories = {
      cloud: {
        title: "Cloud & Platforms",
        description: "Cloud foundations, infrastructure and platform learning.",
        icon: "☁",
        tone: "cloud"
      },
      ai: {
        title: "AI & Emerging Technology",
        description: "Artificial intelligence, generative AI, prompting and agentic systems.",
        icon: "✧",
        tone: "ai"
      },
      data: {
        title: "Data Science & Analytics",
        description: "Data engineering, analysis, science and visualization.",
        icon: "⌁",
        tone: "data"
      },
      software: {
        title: "Software & Development",
        description: "Programming, full-stack development, engineering and testing.",
        icon: "⌘",
        tone: "software"
      },
      simulation: {
        title: "Industry Job Simulations",
        description: "Practical, role-based simulations from industry organizations.",
        icon: "◈",
        tone: "simulation"
      },
      professional: {
        title: "Professional Learning",
        description: "Additional learning and skills development.",
        icon: "✦",
        tone: "professional"
      }
    };


    // Load certificate images.
    async function loadCertificateImages(root = certificateGrid) {
      if (!root) return;

      const elements = $$(".cert-image", root);

      for (const element of elements) {
        if (element.dataset.imageLoading === "true") continue;

        element.dataset.imageLoading = "true";

        const id = element.dataset.id;
        const title = element.dataset.a || "Certificate";

        if (!id) continue;

        const url = await findImg("certificates", id);

        if (!element.isConnected) continue;

        if (!url) {
          element.classList.add("cert-image-missing");
          element.setAttribute(
            "aria-label",
            `${title} image is unavailable`
          );

          element.replaceChildren();

          const placeholder = document.createElement("span");
          placeholder.className = "cert-placeholder";
          placeholder.textContent = "Image unavailable";

          element.append(placeholder);
          continue;
        }

        const img = document.createElement("img");

        img.src = url;
        img.alt = title;
        img.loading = "lazy";
        img.decoding = "async";

        img.onerror = () => {
          if (!element.isConnected) return;

          element.classList.add("cert-image-missing");
          element.replaceChildren();

          const placeholder = document.createElement("span");
          placeholder.className = "cert-placeholder";
          placeholder.textContent = "Image unavailable";

          element.append(placeholder);
        };

        element.replaceChildren(img);
        element.classList.add("cert-image-loaded");
      }
    }


    function showCertificateCategory(categoryKey) {
      const category = certificateCategories[categoryKey];

      if (!category || !Array.isArray(certificates)) return;

      const items = certificates.filter(item =>
        (item.category || "professional") === categoryKey
      );

      if (!items.length) return;

      if (categoryGrid) categoryGrid.hidden = true;
      if (collectionView) collectionView.hidden = false;

      if (collectionTitle) {
        collectionTitle.textContent = category.title;
      }

      if (collectionDescription) {
        collectionDescription.textContent = category.description;
      }

      if (collectionCount) {
        collectionCount.textContent =
          `${items.length} ${items.length === 1 ? "certificate" : "certificates"}`;
      }

      if (!certificateGrid) return;

      certificateGrid.innerHTML = items.map(certificate => `
        <article class="card cert-card rv">
          <div
            class="img cert cert-image"
            data-f="certificates"
            data-id="${esc(certificate.id)}"
            data-a="${esc(certificate.title)}"
            role="button"
            tabindex="0"
            aria-label="Enlarge ${esc(certificate.title)}">

            <span class="cert-placeholder">✦</span>

          </div>

          <div class="body">
            <span class="cert-issuer">
              ${esc(certificate.issuer || "Certificate")}
            </span>

            <h3>${esc(certificate.title)}</h3>

            <p class="cert-view-hint">
              Select the certificate image to view it larger
            </p>
          </div>
        </article>
      `).join("");

      loadCertificateImages();

      $$(".rv", certificateGrid).forEach(element => {
        revealObserver.observe(element);
      });
    }


    if (
      Array.isArray(certificates) &&
      categoryGrid &&
      collectionView &&
      certificateGrid
    ) {

      const availableCategories = Object.keys(certificateCategories)
        .map(key => ({
          key,
          ...certificateCategories[key],
          items: certificates.filter(
            item => (item.category || "professional") === key
          )
        }))
        .filter(category => category.items.length > 0);

      categoryGrid.innerHTML = availableCategories.map(category => `
        <button
          class="cert-category-card ${category.tone}"
          type="button"
          data-category="${category.key}">

          <span class="cert-category-icon" aria-hidden="true">
            ${category.icon}
          </span>

          <span class="cert-category-copy">
            <strong>${esc(category.title)}</strong>
            <span>${esc(category.description)}</span>
          </span>

          <span class="cert-category-count">
            ${category.items.length}
            ${category.items.length === 1 ? "certificate" : "certificates"}
          </span>

          <span class="cert-category-arrow" aria-hidden="true">↗</span>

        </button>
      `).join("");

      categoryGrid.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");

        if (button) {
          showCertificateCategory(button.dataset.category);
        }
      });

      backButton?.addEventListener("click", () => {
        collectionView.hidden = true;
        categoryGrid.hidden = false;
        certificateGrid.innerHTML = "";

        categoryGrid.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      });

      categoryGrid.hidden = false;
      collectionView.hidden = true;

    } else if (categoryGrid) {

      categoryGrid.innerHTML =
        '<p class="mut">Certificates are temporarily unavailable.</p>';
    }


    // -------------------------------------------------------
    // PROJECT AND CERTIFICATE IMAGES
    // -------------------------------------------------------

    $$(".card .img[data-f='projects']").forEach(async element => {

      const url = await findImg(
        element.dataset.f,
        element.dataset.id
      );

      if (!url || !element.isConnected) return;

      const img = document.createElement("img");

      img.src = url;
      img.alt = element.dataset.a || "Portfolio image";
      img.loading = "lazy";

      element.replaceChildren(img);
    });


    // -------------------------------------------------------
    // STATISTICS
    // -------------------------------------------------------

    const stats = [
      ["Projects", projects?.length || 0],
      ["Certificates", certificates?.length || 0],
      ["Internships", experience?.length || 0],
      [
        "Technologies",
        skills
          ? new Set(Object.values(skills).flat()).size
          : 0
      ]
    ];

    if ($("#statList")) {
      $("#statList").innerHTML =
        stats.map(([label, number]) => `
          <div class="stat rv">
            <b data-n="${number}">0</b>
            ${esc(label)}
          </div>
        `).join("");
    }


    // Observe newly generated reveal elements.
    $$(".rv").forEach(element => {
      revealObserver.observe(element);
    });


    // -------------------------------------------------------
    // ANIMATED STAT COUNTERS
    // -------------------------------------------------------

    const counterObserver = new IntersectionObserver(entries => {

      entries.forEach(entry => {

        if (!entry.isIntersecting) return;

        const numberElement = $("b", entry.target);

        if (!numberElement) return;

        const target = Number(numberElement.dataset.n) || 0;
        const startTime = performance.now();
        const duration = 1200;

        function animateCounter(currentTime) {

          const progress = Math.min(
            (currentTime - startTime) / duration,
            1
          );

          numberElement.textContent =
            Math.round(target * progress);

          if (progress < 1) {
            requestAnimationFrame(animateCounter);
          }
        }

        requestAnimationFrame(animateCounter);
        counterObserver.unobserve(entry.target);
      });

    }, {
      threshold: 0.6
    });

    $$(".stat").forEach(element => {
      counterObserver.observe(element);
    });

  }


  // =========================================================
  // 5. HERO TYPING EFFECT
  // =========================================================

  function initializeTyping() {

    const words = [
      "full-stack web apps",
      "REST APIs and backends",
      "cloud-ready software",
      "AI agents and RAG systems"
    ];

    const typedElement = $("#typed");

    if (!typedElement) return;

    let wordIndex = 0;
    let characterIndex = 0;
    let deleting = false;

    function type() {

      const currentWord = words[wordIndex];

      characterIndex += deleting ? -1 : 1;

      typedElement.textContent =
        currentWord.slice(0, characterIndex);

      let delay = deleting ? 35 : 70;

      if (!deleting && characterIndex === currentWord.length) {

        deleting = true;
        delay = 1400;

      } else if (deleting && characterIndex === 0) {

        deleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        delay = 300;
      }

      setTimeout(type, delay);
    }

    type();
  }


  // =========================================================
  // 6. FLOATING TECHNOLOGY CHIPS
  // =========================================================

  function initializeFloaters() {

    const container = $("#floaters");

    if (!container) return;

    const technologies = [
      "React",
      "Java",
      "Django",
      "AWS",
      "Python",
      "Gemini"
    ];

    technologies.forEach((technology, index) => {

      const chip = document.createElement("span");

      chip.className = "fl";
      chip.textContent = technology;

      chip.style.cssText = `
        --t:${12 + index * 13}%;
        --r:${(index % 3) * 9 + 2}%;
        animation-delay:${-index}s;
      `;

      container.append(chip);
    });
  }


  // =========================================================
  // 7. FIRELY BACKGROUND
  // =========================================================

  function initializeFireflies() {

    if ($("#fireflyField")) return;

    const field = document.createElement("div");

    field.id = "fireflyField";
    field.setAttribute("aria-hidden", "true");

    // The firefly field is decorative and must not block content.
    field.style.position = "fixed";
    field.style.inset = "0";
    field.style.pointerEvents = "none";
    field.style.zIndex = "0";

    document.body.append(field);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const count = reducedMotion ? 10 : 34;

    for (let i = 0; i < count; i++) {

      const fly = document.createElement("span");

      fly.className = "firefly";

      fly.style.setProperty(
        "--x",
        `${(Math.random() * 96 + 2).toFixed(2)}%`
      );

      fly.style.setProperty(
        "--y",
        `${(Math.random() * 96 + 2).toFixed(2)}%`
      );

      fly.style.setProperty(
        "--size",
        `${(Math.random() * 3.5 + 2).toFixed(1)}px`
      );

      fly.style.setProperty(
        "--dx",
        `${(Math.random() * 130 - 65).toFixed(0)}px`
      );

      fly.style.setProperty(
        "--dy",
        `${(Math.random() * 150 - 75).toFixed(0)}px`
      );

      fly.style.setProperty(
        "--duration",
        `${(Math.random() * 9 + 8).toFixed(1)}s`
      );

      fly.style.setProperty(
        "--delay",
        `${(-Math.random() * 18).toFixed(1)}s`
      );

      field.append(fly);
    }
  }


  // =========================================================
  // 8. CAREER JOURNEY — RESPONSIVE TIMELINE
  // =========================================================

  function initializeJourney() {

    const scene = $(".growth-scene");

    const cards = [
      ...(scene?.querySelectorAll(".journey-card") || [])
    ];

    if (!scene || !cards.length) {
      console.warn("Career timeline: no journey cards found.");
      return;
    }

    /*
      IMPORTANT:
      The old S-curve JavaScript positioned cards using left/top.
      The new timeline must use normal CSS Grid/Flexbox positioning.
    */

    cards.forEach(card => {

      // Remove old inline S-curve positioning.
      card.style.removeProperty("left");
      card.style.removeProperty("top");
      card.style.removeProperty("right");
      card.style.removeProperty("bottom");

      // Keep cards in the normal document layout.
      card.style.position = "relative";
      card.style.zIndex = "1";

      // Remove old collapsed/reveal state.
      card.classList.remove("in");

      // Ensure all timeline cards are visible immediately.
      card.classList.add("visible");

      card.style.opacity = "1";
      card.style.visibility = "visible";

    });

    let ticking = false;

    function updateJourney() {

      ticking = false;

      const triggerLine = window.innerHeight * 0.82;

      let currentActiveCard = -1;

      cards.forEach((card, index) => {

        const rect = card.getBoundingClientRect();

        // Cards remain visible; this only controls active highlighting.
        const visible = rect.top < triggerLine;

        if (visible) {
          currentActiveCard = index;
        }

      });

      cards.forEach((card, index) => {

        card.classList.add("visible");

        card.classList.toggle(
          "active",
          index === currentActiveCard
        );

      });
    }

    function requestUpdate() {

      if (ticking) return;

      ticking = true;

      requestAnimationFrame(updateJourney);
    }

    window.addEventListener("scroll", requestUpdate, {
      passive: true
    });

    window.addEventListener("resize", requestUpdate);

    requestUpdate();
  }


  // =========================================================
  // 9. IMAGE LIGHTBOX
  // =========================================================

  function initializeLightbox() {

    function openLightbox(image) {

      if (!image) return;

      $(".lb")?.remove();

      const overlay = document.createElement("div");

      overlay.className = "lb";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute(
        "aria-label",
        "Certificate image preview"
      );

      const enlargedImage = document.createElement("img");

      enlargedImage.src = image.src;
      enlargedImage.alt = image.alt;

      overlay.append(enlargedImage);

      overlay.addEventListener("click", () => {
        overlay.remove();
      });

      document.body.append(overlay);
    }


    document.addEventListener("click", event => {

      const image = event.target.closest(
        ".card .img img, .tl img"
      );

      if (image) {
        openLightbox(image);
        return;
      }

      const certificateTrigger = event.target.closest(
        ".cert-image[role='button']"
      );

      if (certificateTrigger) {
        openLightbox($("img", certificateTrigger));
      }

    });


    document.addEventListener("keydown", event => {

      if (event.key === "Escape") {
        $(".lb")?.remove();
      }

      if (event.key === "Enter" || event.key === " ") {

        const trigger = event.target.closest?.(
          ".cert-image[role='button']"
        );

        if (!trigger) return;

        event.preventDefault();

        openLightbox($("img", trigger));
      }

    });
  }


  // =========================================================
  // 10. MOBILE NAVIGATION
  // =========================================================

  function initializeMobileMenu() {

    const menuButton = $("#menu");
    const links = $("#links");

    if (!menuButton || !links) return;

    menuButton.addEventListener("click", () => {

      const isOpen = links.classList.toggle("open");

      menuButton.setAttribute(
        "aria-expanded",
        String(isOpen)
      );

    });


    links.addEventListener("click", event => {

      if (event.target.closest("a")) {

        links.classList.remove("open");

        menuButton.setAttribute(
          "aria-expanded",
          "false"
        );

      }

    });
  }


  // =========================================================
  // 11. CURSOR GLOW AND CARD SPOTLIGHT
  // =========================================================

  function initializeCursorEffects() {

    if (!window.matchMedia("(hover:hover)").matches) return;

    document.addEventListener("pointermove", event => {

      const glow = $("#glow");

      if (glow) {
        glow.style.transform =
          `translate(${event.clientX}px, ${event.clientY}px)`;
      }

      const card = event.target.closest(
        ".box, .card, .sk"
      );

      if (!card) return;

      const rect = card.getBoundingClientRect();

      card.style.setProperty(
        "--mx",
        `${event.clientX - rect.left}px`
      );

      card.style.setProperty(
        "--my",
        `${event.clientY - rect.top}px`
      );

    });
  }


  // =========================================================
  // 12. GITHUB PROFILE AND REPOSITORIES
  // =========================================================

  async function initializeGitHub() {

    const username = "LeelaPrasath008";

    const profile = await J(
      `https://api.github.com/users/${username}`
    );

    const repositories = await J(
      `https://api.github.com/users/${username}/repos?sort=updated&per_page=100`
    );


    if (!profile || profile.message) {

      if ($("#ghMeta")) {
        $("#ghMeta").textContent =
          "GitHub data is unavailable right now. Visit the profile directly.";
      }

      return;
    }


    if ($("#ghAvatar")) {
      $("#ghAvatar").src = profile.avatar_url;
      $("#ghAvatar").hidden = false;
    }


    if ($("#ghName")) {
      $("#ghName").textContent =
        profile.name || `@${username}`;
    }


    if ($("#ghMeta")) {
      $("#ghMeta").textContent =
        `${profile.public_repos} public repositories · ${profile.followers} followers`;
    }


    if (Array.isArray(repositories)) {

      const languages = {};

      repositories.forEach(repository => {

        if (repository.language) {
          languages[repository.language] =
            (languages[repository.language] || 0) + 1;
        }

      });


      if ($("#ghLangs")) {

        $("#ghLangs").innerHTML =
          Object.entries(languages)
            .sort((a, b) => b[1] - a[1])
            .map(([language, count]) => `
              <span>
                ${esc(language)} (${count})
              </span>
            `).join("");
      }


      if ($("#ghRepos")) {

        $("#ghRepos").innerHTML =
          repositories
            .filter(repository => !repository.fork)
            .slice(0, 6)
            .map(repository => `
              <a
                class="card"
                href="${esc(repository.html_url)}"
                target="_blank"
                rel="noopener">

                <h3>${esc(repository.name)}</h3>

                <p>
                  ${esc(repository.description || "")}
                </p>

                <small class="mut">
                  ${esc(repository.language || "")}
                </small>

              </a>
            `).join("");
      }

    }
  }


  // =========================================================
  // 13. CONTACT FORM
  // =========================================================

  function initializeContactForm() {

    const form = $("#form");

    if (!form) return;

    form.addEventListener("submit", event => {

      event.preventDefault();

      const name = form.elements.n?.value || "";
      const email = form.elements.e?.value || "";
      const message = form.elements.m?.value || "";

      const subject =
        `Portfolio message from ${name}`;

      const body =
        `${message}\n\n${name} (${email})`;

      const mailto =
        `mailto:rubendhiran2014@gmail.com` +
        `?subject=${encodeURIComponent(subject)}` +
        `&body=${encodeURIComponent(body)}`;

      window.location.href = mailto;

      if ($("#formMsg")) {
        $("#formMsg").textContent =
          "Opening your email app to send the message.";
      }

    });
  }


  // =========================================================
  // 14. FOOTER YEAR
  // =========================================================

  function initializeYear() {

    const year = $("#yr");

    if (year) {
      year.textContent = new Date().getFullYear();
    }
  }


  // =========================================================
  // 15. PAGE SCROLL PROGRESS BAR
  // =========================================================

  function initializeScrollProgress() {

    const progressBar = $("#bar");

    if (!progressBar) return;

    function updateProgress() {

      const page = document.documentElement;

      const scrollableHeight =
        page.scrollHeight - page.clientHeight;

      const progress = scrollableHeight > 0
        ? (page.scrollTop / scrollableHeight) * 100
        : 0;

      progressBar.style.width = `${progress}%`;
    }


    window.addEventListener("scroll", updateProgress, {
      passive: true
    });

    window.addEventListener("resize", updateProgress);

    updateProgress();
  }


  // =========================================================
  // 16. INITIALIZE EVERYTHING
  // =========================================================

  async function initializePortfolio() {

    // Initialize filters before JSON cards are rendered.
    initializePortfolioFilters();

    initializeTyping();
    initializeFloaters();
    initializeLightbox();
    initializeMobileMenu();
    initializeCursorEffects();
    initializeFireflies();
    initializeJourney();
    initializeContactForm();
    initializeYear();
    initializeScrollProgress();

    await loadPortfolioData();

    initializeGitHub();
  }


  // Wait until HTML is ready.

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      initializePortfolio,
      { once: true }
    );

  } else {

    initializePortfolio();

  }

})();
