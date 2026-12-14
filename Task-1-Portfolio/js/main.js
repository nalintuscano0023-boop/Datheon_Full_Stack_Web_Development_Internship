/**
 * Main Portfolio Script
 * ---------------------
 * Handles theme switching (dark by default), mobile navigation,
 * dynamic rendering from PORTFOLIO_CONFIG, project detail modals,
 * and active section scroll spy.
 */

(function () {
  "use strict";

  const config = typeof PORTFOLIO_CONFIG !== "undefined" ? PORTFOLIO_CONFIG : null;
  if (!config) return;

  // DOM References
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle");
  const menuToggleBtn = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const statusToast = document.getElementById("status-toast");

  const modalBackdrop = document.getElementById("project-modal");
  const modalCloseBtn = document.getElementById("modal-close");
  const modalTitle = document.getElementById("modal-title");
  const modalDescription = document.getElementById("modal-description");
  const modalTech = document.getElementById("modal-tech");
  const modalLinks = document.getElementById("modal-links");

  let lastFocusedElement = null;
  let toastTimer = null;

  /* ========================================================================
     1. Utility Helpers
     ======================================================================== */
  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === "string") el.textContent = text;
    return el;
  }

  function createSvgIcon(paths, viewBox = "0 0 24 24") {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("icon");

    paths.forEach((d) => {
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });

    return svg;
  }

  function showToast(message) {
    if (!statusToast) return;
    statusToast.textContent = message;
    statusToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      statusToast.hidden = true;
    }, 3400);
  }

  function createGitHubLink(url, sizeClass = "btn-sm") {
    const link = createEl("a", `btn btn-primary ${sizeClass}`, "View GitHub Repository");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  /* ========================================================================
     2. Theme Toggle (Dark Default / Light)
     ======================================================================== */
  function updateThemeButton(theme) {
    if (!themeToggleBtn) return;
    const isDark = theme === "dark";
    themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    themeToggleBtn.setAttribute(
      "aria-label",
      isDark ? "Switch to light theme" : "Switch to dark theme"
    );
  }

  function initTheme() {
    const currentTheme = htmlEl.getAttribute("data-theme") || "dark";
    htmlEl.setAttribute("data-theme", currentTheme);
    updateThemeButton(currentTheme);

    if (!themeToggleBtn) return;
    themeToggleBtn.addEventListener("click", () => {
      const current = htmlEl.getAttribute("data-theme") || "dark";
      const next = current === "dark" ? "light" : "dark";
      htmlEl.setAttribute("data-theme", next);
      updateThemeButton(next);
      try {
        localStorage.setItem("portfolio-theme", next);
      } catch {
        // Ignore storage errors in restricted browsing modes
      }
    });
  }

  /* ========================================================================
     3. Mobile Hamburger Menu
     ======================================================================== */
  function setMobileMenuOpen(isOpen) {
    if (!menuToggleBtn || !mobileNav) return;
    menuToggleBtn.setAttribute("aria-expanded", String(isOpen));
    menuToggleBtn.setAttribute(
      "aria-label",
      isOpen ? "Close navigation menu" : "Open navigation menu"
    );
    mobileNav.hidden = !isOpen;
  }

  function initMobileMenu() {
    if (!menuToggleBtn || !mobileNav) return;

    menuToggleBtn.addEventListener("click", () => {
      const isCurrentlyOpen = menuToggleBtn.getAttribute("aria-expanded") === "true";
      setMobileMenuOpen(!isCurrentlyOpen);
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMobileMenuOpen(false));
    });

    document.addEventListener("click", (event) => {
      const isOpen = menuToggleBtn.getAttribute("aria-expanded") === "true";
      if (!isOpen) return;
      if (!event.target.closest(".site-header")) {
        setMobileMenuOpen(false);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false);
      }
    });
  }

  /* ========================================================================
     4. Dynamic Content Rendering
     ======================================================================== */
  function renderProfileSections() {
    const heroIntro = document.getElementById("hero-intro");
    if (heroIntro && config.profile.heroIntro) {
      heroIntro.textContent = config.profile.heroIntro;
    }

    const heroPhotoWrap = document.getElementById("hero-photo-wrap");
    const photoUrl =
      config.profile && typeof config.profile.photoUrl === "string"
        ? config.profile.photoUrl.trim()
        : "";
    if (heroPhotoWrap) {
      heroPhotoWrap.replaceChildren();
      if (photoUrl) {
        const img = createEl("img", "hero-photo");
        img.src = photoUrl;
        img.alt = `${config.profile.name || "Developer"} portrait`;
        img.loading = "eager";
        heroPhotoWrap.appendChild(img);
        heroPhotoWrap.hidden = false;
      } else {
        heroPhotoWrap.hidden = true;
      }
    }

    const aboutContent = document.getElementById("about-content");
    if (aboutContent && Array.isArray(config.profile.aboutSummary)) {
      aboutContent.replaceChildren();
      config.profile.aboutSummary.forEach((paragraph) => {
        aboutContent.appendChild(createEl("p", "", paragraph));
      });
    }
  }

  function renderSkills() {
    const skillsGrid = document.getElementById("skills-grid");
    if (!skillsGrid || !Array.isArray(config.skills)) return;

    skillsGrid.replaceChildren();
    config.skills.forEach((skill) => {
      skillsGrid.appendChild(createEl("li", "skill-badge", skill));
    });
  }

  function renderProjects() {
    const projectsGrid = document.getElementById("projects-grid");
    if (!projectsGrid || !Array.isArray(config.projects)) return;

    projectsGrid.replaceChildren();

    config.projects.forEach((project) => {
      const card = createEl("article", "project-card");

      // Interactive card body opens the project detail modal (keeps only one button per card)
      const body = createEl("div", "project-body");
      body.setAttribute("role", "button");
      body.setAttribute("tabindex", "0");
      body.setAttribute("aria-label", `View details for ${project.title}`);

      body.appendChild(createEl("h3", "project-title", project.title));
      body.appendChild(createEl("p", "project-desc", project.description));

      const techList = createEl("ul", "tag-list");
      (project.technologies || []).forEach((tech) => {
        techList.appendChild(createEl("li", "tag", tech));
      });
      body.appendChild(techList);
      body.appendChild(createEl("p", "project-hint", "Click to view project details"));

      body.addEventListener("click", () => openProjectModal(project, body));
      body.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openProjectModal(project, body);
        }
      });

      const actions = createEl("div", "project-actions");
      actions.appendChild(createGitHubLink(project.githubUrl, "btn-sm"));

      card.appendChild(body);
      card.appendChild(actions);
      projectsGrid.appendChild(card);
    });
  }

  function createResumeDownloadControl(variantClass) {
    const resumeUrl =
      config.resume && typeof config.resume.url === "string" ? config.resume.url.trim() : "";

    const downloadIcon = createSvgIcon([
      "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
      "M7 10l5 5 5-5",
      "M12 15V3",
    ]);

    if (resumeUrl) {
      const link = createEl("a", `btn ${variantClass}`);
      link.href = resumeUrl;
      link.setAttribute("download", config.resume.fileName || "Nalin_Tuscano_Resume.pdf");
      link.appendChild(downloadIcon);
      link.appendChild(createEl("span", "", "Download Resume"));
      return link;
    }

    const btn = createEl("button", `btn ${variantClass}`);
    btn.type = "button";
    btn.appendChild(downloadIcon);
    btn.appendChild(createEl("span", "", "Download Resume"));
    btn.addEventListener("click", () => {
      showToast("Resume file not configured yet. Set resume.url in js/config.js.");
    });
    return btn;
  }

  function renderResume() {
    const heroResumeAction = document.getElementById("hero-resume-action");
    const resumeAction = document.getElementById("resume-action");
    const resumeStatusText = document.getElementById("resume-status-text");

    if (heroResumeAction) {
      heroResumeAction.replaceChildren();
      heroResumeAction.appendChild(createResumeDownloadControl("btn-secondary"));
    }

    if (!resumeAction) return;
    resumeAction.replaceChildren();
    resumeAction.appendChild(createResumeDownloadControl("btn-primary"));

    const resumeUrl =
      config.resume && typeof config.resume.url === "string" ? config.resume.url.trim() : "";
    if (!resumeUrl && resumeStatusText && resumeStatusText.parentElement) {
      const existingNote = resumeStatusText.parentElement.querySelector(".resume-note");
      if (!existingNote) {
        resumeStatusText.parentElement.appendChild(
          createEl(
            "p",
            "resume-note",
            "Resume path is configurable in js/config.js (resume.url)."
          )
        );
      }
    }
  }

  function renderContact() {
    const contactGrid = document.getElementById("contact-grid");
    if (!contactGrid || !config.contact) return;

    contactGrid.replaceChildren();

    const items = [
      {
        label: "Email",
        value: config.contact.email,
        href: `mailto:${config.contact.email}`,
        external: false,
        iconPaths: [
          "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z",
          "M22 6l-10 7L2 6",
        ],
      },
      {
        label: "GitHub",
        value: config.contact.github,
        href: config.contact.github,
        external: true,
        iconPaths: [
          "M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22",
        ],
      },
      {
        label: "LinkedIn",
        value: config.contact.linkedin,
        href: config.contact.linkedin,
        external: true,
        iconPaths: [
          "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z",
          "M2 9h4v12H2z",
          "M4 2a2 2 0 1 0 0 4 2 2 0 1 0 0-4z",
        ],
      },
    ];

    items.forEach((item) => {
      const card = createEl("a", "contact-card");
      card.href = item.href;
      if (item.external) {
        card.target = "_blank";
        card.rel = "noopener noreferrer";
      }

      const meta = createEl("div", "contact-meta");
      const iconWrap = createEl("span", "contact-icon-wrap");
      iconWrap.appendChild(createSvgIcon(item.iconPaths));

      const textGroup = createEl("div");
      textGroup.appendChild(createEl("p", "contact-label", item.label));
      textGroup.appendChild(createEl("p", "contact-value", item.value));

      meta.appendChild(iconWrap);
      meta.appendChild(textGroup);

      const arrow = createEl("span", "contact-arrow");
      arrow.appendChild(createSvgIcon(["M7 17L17 7", "M7 7h10v10"]));

      card.appendChild(meta);
      card.appendChild(arrow);
      contactGrid.appendChild(card);
    });
  }

  /* ========================================================================
     5. Project Modal Popup
     ======================================================================== */
  function openProjectModal(project, triggerEl) {
    if (!modalBackdrop) return;
    lastFocusedElement = triggerEl || document.activeElement;

    modalTitle.textContent = project.title;
    modalDescription.textContent = project.description;

    modalTech.replaceChildren();
    (project.technologies || []).forEach((tech) => {
      modalTech.appendChild(createEl("li", "tag", tech));
    });

    modalLinks.replaceChildren();
    modalLinks.appendChild(createGitHubLink(project.githubUrl, ""));

    modalBackdrop.hidden = false;
    document.body.classList.add("modal-open");
    if (modalCloseBtn) modalCloseBtn.focus();
  }

  function closeProjectModal() {
    if (!modalBackdrop || modalBackdrop.hidden) return;
    modalBackdrop.hidden = true;
    document.body.classList.remove("modal-open");

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  function initModal() {
    if (!modalBackdrop) return;

    if (modalCloseBtn) {
      modalCloseBtn.addEventListener("click", closeProjectModal);
    }

    modalBackdrop.addEventListener("click", (event) => {
      if (event.target === modalBackdrop) {
        closeProjectModal();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!modalBackdrop.hidden) {
          closeProjectModal();
          return;
        }
        if (menuToggleBtn && menuToggleBtn.getAttribute("aria-expanded") === "true") {
          setMobileMenuOpen(false);
          menuToggleBtn.focus();
        }
      }

      if (event.key === "Tab" && !modalBackdrop.hidden) {
        const focusable = modalBackdrop.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ========================================================================
     6. Active Navigation Highlight on Scroll & Footer Year
     ======================================================================== */
  function initScrollSpy() {
    const sections = document.querySelectorAll("main section[id]");
    const navLinks = document.querySelectorAll(".nav-link, .mobile-nav-link");
    if (!sections.length || !navLinks.length || !("IntersectionObserver" in window)) return;

    const setActiveLink = (id) => {
      navLinks.forEach((link) => {
        const matches = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("is-active", matches);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveLink(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-35% 0px -55% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));
  }

  function setFooterYear() {
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* ========================================================================
     7. Initialize Application
     ======================================================================== */
  initTheme();
  initMobileMenu();
  renderProfileSections();
  renderSkills();
  renderProjects();
  renderResume();
  renderContact();
  initModal();
  initScrollSpy();
  setFooterYear();
})();
