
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

    function setupSkillTreeFilter() {
      const grid = document.getElementById("skillGrid");
      const searchInput = document.getElementById("skillSearch");
      const categorySelect = document.getElementById("skillCategory");
      const emptyMessage = document.getElementById("skillEmpty");

      if (!grid || !searchInput || !categorySelect) return;

      function getBranches() {
        return Array.from(grid.querySelectorAll(".sk-branch"));
      }

      function populateCategories() {
        const categories = [
          ...new Set(
            getBranches()
              .map(b => b.dataset.category?.trim())
              .filter(Boolean)
          )
        ].sort((a, b) => a.localeCompare(b));

        const prev = categorySelect.value;
        categorySelect.innerHTML = '<option value="all">All Categories</option>';
        categories.forEach(cat => {
          const opt = document.createElement("option");
          opt.value = cat.toLowerCase();
          opt.textContent = cat;
          categorySelect.appendChild(opt);
        });
        if ([...categorySelect.options].some(o => o.value === prev)) {
          categorySelect.value = prev;
        }
      }

      function applySkillFilter() {
        const query = searchInput.value.trim().toLowerCase();
        const selectedCategory = categorySelect.value.toLowerCase();
        const stage = grid.querySelector(".skill-tree-stage");
        const isFiltering = query.length > 0 || selectedCategory !== "all";

        if (stage) {
          stage.classList.toggle("is-filtering", isFiltering);
        }

        let totalVisibleSkills = 0;

        getBranches().forEach(branch => {
          const branchCat = (branch.dataset.category || "").toLowerCase();
          const catMatches = selectedCategory === "all" || branchCat === selectedCategory;
          const catTitleMatches = query && branchCat.includes(query);
          const leaves = Array.from(branch.querySelectorAll(".sk-leaf"));

          let branchVisibleCount = 0;

          leaves.forEach(leaf => {
            const skillText = (leaf.dataset.skill || leaf.textContent || "").toLowerCase();
            const showLeaf = catMatches && (!query || skillText.includes(query) || catTitleMatches);
            leaf.hidden = !showLeaf;
            if (showLeaf) {
              branchVisibleCount++;
              totalVisibleSkills++;
            }
          });

          branch.hidden = branchVisibleCount === 0;
        });

        if (emptyMessage) {
          emptyMessage.hidden = totalVisibleSkills !== 0;
        }
      }

      searchInput.addEventListener("input", applySkillFilter);
      categorySelect.addEventListener("change", applySkillFilter);

      const observer = new MutationObserver(() => {
        populateCategories();
        applySkillFilter();
      });
      observer.observe(grid, { childList: true, subtree: false });

      populateCategories();
      applySkillFilter();
    }

    setupSkillTreeFilter();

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
    // SKILLS — EXACT MAGICAL TECHNICAL MASTERY TREE
    // -------------------------------------------------------

    if (skills && $("#skillGrid")) {
      const slotMap = {
        "AI & Data Science": { zone: "crown", accent: "#f5d076" },
        "Programming Languages": { zone: "upper-left", accent: "#e8c067" },
        "Cloud & Tools": { zone: "upper-right", accent: "#5eead4" },
        "Web Development": { zone: "lower-left", accent: "#fbbf24" },
        "Databases": { zone: "lower-right", accent: "#38bdf8" },
        "Core Concepts": { zone: "roots", accent: "#d4b46a" }
      };

      const fallbackZones = ["crown", "upper-left", "upper-right", "lower-left", "lower-right", "roots"];
      const entries = Object.entries(skills);

      const branchesHtml = entries.map(([category, items], idx) => {
        const meta = slotMap[category] || { zone: fallbackZones[idx % fallbackZones.length], accent: "#4ade80" };
        return `
          <div class="sk-branch sk rv" data-category="${esc(category)}" data-zone="${meta.zone}" style="--branch-accent:${meta.accent}">
            <h3 class="sk-branch-title">${esc(category)}</h3>
            <div class="chips sk-branch-chips">
              ${items.map((skill, index) => `
                <span class="sk-leaf" data-skill="${esc(skill.toLowerCase())}" style="--i:${index}">
                  ${esc(skill)}
                </span>
              `).join("")}
            </div>
          </div>
        `;
      }).join("");

      $("#skillGrid").innerHTML = `
        <div class="skill-tree-stage" id="skillTreeStage">
          <div class="skill-tree-bg" aria-hidden="true">
            <img src="assets/images/skills-tree.png" alt="" loading="lazy">
          </div>

          <div class="skill-tree-crown" aria-hidden="true">
            <div class="tree-banner">TECHNICAL MASTERY</div>
          </div>

          <div class="skill-tree-branches" id="skillTreeBranches">
            ${branchesHtml}
          </div>
        </div>
      `;
      initializeHangingSkills();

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
    // EXPERIENCE
    // -------------------------------------------------------

    if (experience && $("#expList")) {

      $("#expList").innerHTML =
        experience.map((item, index) => `
          <article class="tl rv">

            <div class="n">
              ${String(index + 1).padStart(2, "0")}
            </div>

            <div>
              <h3>${esc(item.role)}</h3>

              <p class="co">
                ${esc(item.company)}
              </p>

              <ul>
                ${(item.points || []).map(point => `
                  <li>${esc(point)}</li>
                `).join("")}
              </ul>

              <span
                class="im"
                data-id="${esc(item.id)}">
              </span>
            </div>

            <small>
              ${esc(item.period)}
            </small>

          </article>
        `).join("");

      $$(".im").forEach(element => {

        findImg("internships", element.dataset.id)
          .then(url => {

            if (url) {
              const img = document.createElement("img");

              img.src = url;
              img.alt = element.dataset.id;
              img.loading = "lazy";

              element.replaceWith(img);
            } else {
              element.remove();
            }

          });

      });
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


  // Interactive Forest Roadmap Pin Tap/Click Support (Desktop + Mobile Modal)
  (function initializeRoadmapPins() {
    const pins = document.querySelectorAll(".road-pin");
    if (!pins.length) return;

    let backdrop = document.querySelector(".roadmap-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.className = "roadmap-backdrop";
      backdrop.setAttribute("aria-hidden", "true");
      document.body.appendChild(backdrop);
    }

    let modal = document.getElementById("roadmapMobileModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "roadmapMobileModal";
      modal.className = "roadmap-mobile-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.innerHTML = '<button type="button" class="roadmap-modal-close" aria-label="Close details">&times;</button><div class="roadmap-modal-body"></div>';
      document.body.appendChild(modal);
    }

    const modalBody = modal.querySelector(".roadmap-modal-body");
    const closeBtn = modal.querySelector(".roadmap-modal-close");

    function closeAllPins() {
      pins.forEach(p => p.classList.remove("is-open"));
      backdrop.classList.remove("is-visible");
      modal.classList.remove("is-visible");
    }

    pins.forEach(pin => {
      pin.addEventListener("click", (e) => {
        if (e.target.closest(".pin-popover")) {
          e.stopPropagation();
          return;
        }
        e.stopPropagation();

        if (window.innerWidth <= 820) {
          const popover = pin.querySelector(".pin-popover");
          if (!popover || !modalBody) return;
          const accent = getComputedStyle(pin).getPropertyValue("--pin-color").trim() || "#f5d061";
          modal.style.setProperty("--modal-accent", accent);
          modalBody.innerHTML = popover.innerHTML;
          pins.forEach(p => p.classList.remove("is-open"));
          pin.classList.add("is-open");
          backdrop.classList.add("is-visible");
          modal.classList.add("is-visible");
        } else {
          const wasOpen = pin.classList.contains("is-open");
          closeAllPins();
          if (!wasOpen) pin.classList.add("is-open");
        }
      });
    });

    closeBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      closeAllPins();
    });
    modal.addEventListener("click", (e) => e.stopPropagation());
    backdrop.addEventListener("click", closeAllPins);
    document.addEventListener("click", closeAllPins);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllPins();
    });
  })();


  // Interactive Draggable Hanging Skills (Mouse + Touch / Finger)
  function initializeHangingSkills() {
    const leaves = document.querySelectorAll("#skills .sk-leaf");
    if (!leaves.length) return;

    leaves.forEach((leaf, idx) => {
      if (leaf.dataset.dragBound === "true") return;
      leaf.dataset.dragBound = "true";

      // Natural varied sway timing per hanging skill
      const dur = (3.1 + (idx % 5) * 0.45).toFixed(2);
      const delay = (-(idx * 0.37) % 3.5).toFixed(2);
      leaf.style.setProperty("--sway-dur", `${dur}s`);
      leaf.style.setProperty("--sway-delay", `${delay}s`);

      let startX = 0;
      let startY = 0;
      let dragging = false;
      let returnTimer = null;

      leaf.addEventListener("pointerdown", (e) => {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        clearTimeout(returnTimer);

        dragging = true;
        startX = e.clientX;
        startY = e.clientY;

        leaf.classList.remove("is-returning");
        leaf.classList.add("is-dragging");
        leaf.style.transform = "translate3d(0px, 0px, 0) scale(1.08)";

        try {
          leaf.setPointerCapture(e.pointerId);
        } catch (_) {}
      });

      leaf.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        const tilt = Math.max(-22, Math.min(22, dx * 0.16));
        leaf.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${tilt.toFixed(1)}deg) scale(1.08)`;
      });

      function releaseLeaf(e) {
        if (!dragging) return;
        dragging = false;

        try {
          if (e && e.pointerId !== undefined) leaf.releasePointerCapture(e.pointerId);
        } catch (_) {}

        leaf.classList.remove("is-dragging");
        leaf.classList.add("is-returning");
        leaf.style.transform = "translate3d(0px, 0px, 0) rotate(0deg) scale(1)";

        returnTimer = setTimeout(() => {
          leaf.classList.remove("is-returning");
          leaf.style.removeProperty("transform");
        }, 680);
      }

      leaf.addEventListener("pointerup", releaseLeaf);
      leaf.addEventListener("pointercancel", releaseLeaf);
    });
  }


  // Interactive Rope-Tied Hanging Hero Name (Mouse + Touch / Finger)
  (function initializeHangingHeroName() {
    const rig = document.getElementById("heroNameRig");
    if (!rig || rig.dataset.dragBound === "true") return;
    rig.dataset.dragBound = "true";

    let startX = 0;
    let startY = 0;
    let dragging = false;
    let returnTimer = null;

    rig.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();
      clearTimeout(returnTimer);

      dragging = true;
      startX = e.clientX;
      startY = e.clientY;

      rig.classList.remove("is-returning");
      rig.classList.add("is-dragging");

      try {
        rig.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    rig.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      // Soft resistance so it feels tethered by the two ropes
      const rawX = e.clientX - startX;
      const rawY = e.clientY - startY;
      const dx = Math.max(-75, Math.min(75, rawX * 0.55));
      const dy = Math.max(-28, Math.min(48, rawY * 0.45));
      const angle = Math.max(-14, Math.min(14, rawX * 0.09));

      rig.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg)`;
    });

    function releaseName(e) {
      if (!dragging) return;
      dragging = false;

      try {
        if (e && e.pointerId !== undefined) rig.releasePointerCapture(e.pointerId);
      } catch (_) {}

      rig.classList.remove("is-dragging");
      rig.classList.add("is-returning");
      rig.style.transform = "translate3d(0px, 0px, 0) rotate(0deg)";

      returnTimer = setTimeout(() => {
        rig.classList.remove("is-returning");
        rig.style.removeProperty("transform");
      }, 880);
    }

    rig.addEventListener("pointerup", releaseName);
    rig.addEventListener("pointercancel", releaseName);
  })();

})();
