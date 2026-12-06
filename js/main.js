
(() => {
  "use strict";

  // =========================================================
  // 1. HELPERS
  // =========================================================

  const $ = (selector, root = document) => root.querySelector(selector);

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
  // 3. LOAD PORTFOLIO DATA
  // =========================================================

  async function loadPortfolioData() {

    const [projects, certificates, experience, skills] =
      await Promise.all([
        J("data/projects.json"),
        J("data/certifications.json"),
        J("data/experience.json"),
        J("data/skills.json")
      ]);


    // -------------------------------------------------------
    // SKILLS
    // -------------------------------------------------------

    if (skills && $("#skillGrid")) {

      $("#skillGrid").innerHTML =
        Object.entries(skills).map(([category, items]) => `
          <div class="sk rv">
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
          <article class="card rv">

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
    // CERTIFICATES
    // -------------------------------------------------------

    if (certificates && $("#certList")) {

      $("#certList").innerHTML =
        certificates.map(certificate => `
          <article class="card rv">

            <div
              class="img cert"
              data-f="certificates"
              data-id="${esc(certificate.id)}"
              data-a="${esc(certificate.title)}">

              ★

            </div>

            <div class="body">

              <h3>${esc(certificate.title)}</h3>

              <p>${esc(certificate.issuer || "")}</p>

            </div>

          </article>
        `).join("");
    }


    // -------------------------------------------------------
    // PROJECT AND CERTIFICATE IMAGES
    // -------------------------------------------------------

    $$(".card .img").forEach(async element => {

      const url = await findImg(
        element.dataset.f,
        element.dataset.id
      );

      if (!url) return;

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


    // Observe all newly generated reveal elements.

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
  // 4. HERO TYPING EFFECT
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
  // 5. FLOATING TECHNOLOGY CHIPS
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
  // 6. CAREER JOURNEY - GROWING VINE
  // =========================================================

  function initializeJourney() {

    const scene = $(".growth-scene");
    const stem = $("#plantStem");

    if (!scene || !stem) return;

    const timeline = $(".journey-timeline", scene);

    const cards = timeline
      ? $$(".journey-card", timeline)
      : [];

    const leaves = $$(".plant-leaf", stem);
    const branches = $$(".plant-branch", stem);

    if (!cards.length) return;


    // IMPORTANT:
    // Cards are arranged in reverse visual order through CSS:
    // Current -> Projects -> Experience -> Learning -> College -> School
    //
    // The DOM order remains:
    // School -> College -> Learning -> Experience -> Projects -> Current
    //
    // We map each leaf to a card by visual stage.


    // Use a scroll progress value to grow the vine.

    let ticking = false;

    function updateJourney() {

      ticking = false;

      const rect = scene.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      // Progress starts when the journey scene enters the viewport
      // and finishes as the visitor scrolls through it.

      const totalDistance = rect.height + viewportHeight;

      const travelled = viewportHeight - rect.top;

      const progress = Math.max(
        0,
        Math.min(1, travelled / totalDistance)
      );


      // Grow the stem from its bottom.

      stem.style.setProperty(
        "--growth",
        progress.toFixed(3)
      );


      // Reveal cards in their visual order.
      // Because CSS uses column-reverse, the last DOM card
      // is the first visible card.

      const visualCards = [...cards].reverse();

      visualCards.forEach((card, index) => {

        const threshold = (index + 1) / visualCards.length;

        if (progress >= threshold * 0.75) {
          card.classList.add("visible");
        }

      });


      // Unfold leaves one by one.

      leaves.forEach((leaf, index) => {

        const threshold = (index + 1) / leaves.length;

        if (progress >= threshold * 0.7) {

          leaf.classList.add("visible");

          const branch = leaf.closest(".plant-branch");

          if (branch) {
            branch.classList.add("visible");
          }
        }

      });


      // Reveal the top leaves when the vine approaches completion.

      if (progress > 0.9) {
        $(".plant-top", stem)?.classList.add("visible");
      }

    }


    function requestJourneyUpdate() {

      if (ticking) return;

      ticking = true;

      requestAnimationFrame(updateJourney);
    }


    // Initial state.

    stem.style.setProperty("--growth", "0");

    cards.forEach(card => card.classList.remove("visible"));
    leaves.forEach(leaf => leaf.classList.remove("visible"));
    branches.forEach(branch => branch.classList.remove("visible"));


    window.addEventListener("scroll", requestJourneyUpdate, {
      passive: true
    });

    window.addEventListener("resize", requestJourneyUpdate);

    requestJourneyUpdate();

  }


  // =========================================================
  // 7. IMAGE LIGHTBOX
  // =========================================================

  function initializeLightbox() {

    document.addEventListener("click", event => {

      const image = event.target.closest(
        ".card .img img, .tl img"
      );

      if (!image) return;

      const overlay = document.createElement("div");

      overlay.className = "lb";

      const enlargedImage = document.createElement("img");

      enlargedImage.src = image.src;
      enlargedImage.alt = image.alt;

      overlay.append(enlargedImage);

      overlay.addEventListener("click", () => {
        overlay.remove();
      });

      document.body.append(overlay);

    });


    document.addEventListener("keydown", event => {

      if (event.key === "Escape") {
        $(".lb")?.remove();
      }

    });
  }


  // =========================================================
  // 8. MOBILE NAVIGATION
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
  // 9. CURSOR GLOW AND CARD SPOTLIGHT
  // =========================================================

  function initializeCursorEffects() {

    if (!window.matchMedia("(hover:hover)").matches) return;

    document.addEventListener("pointermove", event => {

      const glow = $("#glow");

      if (glow) {

        glow.style.transform =
          `translate(${event.clientX}px, ${event.clientY}px)`;
      }


      const card = event.target.closest(".box, .card, .sk");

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
  // 10. GITHUB PROFILE AND REPOSITORIES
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
  // 11. CONTACT FORM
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
  // 12. FOOTER YEAR
  // =========================================================

  function initializeYear() {

    const year = $("#yr");

    if (year) {
      year.textContent = new Date().getFullYear();
    }

  }


  // =========================================================
  // 13. PAGE SCROLL PROGRESS BAR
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
  // 14. INITIALIZE EVERYTHING
  // =========================================================

  async function initializePortfolio() {

    initializeTyping();

    initializeFloaters();

    initializeLightbox();

    initializeMobileMenu();

    initializeCursorEffects();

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
