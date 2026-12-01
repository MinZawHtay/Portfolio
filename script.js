(() => {
  "use strict";

  const root = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const menuToggle = document.getElementById("menu-icon");
  const navbar = document.querySelector(".navbar");
  const header = document.querySelector(".header");

  // Theme: preserve the visitor's preference between visits.
  const savedTheme = (() => {
    try { return localStorage.getItem("portfolio-theme"); } catch (_) { return null; }
  })();
  const preferredTheme = savedTheme || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  root.dataset.theme = preferredTheme;

  function updateThemeButton() {
    const light = root.dataset.theme === "light";
    themeToggle.innerHTML = light ? '<i class="bx bx-moon"></i>' : '<i class="bx bx-sun"></i>';
    themeToggle.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
    themeToggle.title = light ? "Switch to dark mode" : "Switch to light mode";
  }
  updateThemeButton();
  themeToggle.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("portfolio-theme", root.dataset.theme); } catch (_) {}
    updateThemeButton();
  });

  // Mobile navigation.
  function closeMenu() {
    navbar.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    menuToggle.innerHTML = '<i class="bx bx-menu"></i>';
  }
  menuToggle.addEventListener("click", () => {
    const open = navbar.classList.toggle("active");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    menuToggle.innerHTML = open ? '<i class="bx bx-x"></i>' : '<i class="bx bx-menu"></i>';
  });
  navbar.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));

  // Sticky header and active section navigation.
  const sections = [...document.querySelectorAll("main section[id]")];
  const navLinks = [...navbar.querySelectorAll("a")];
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id));
    });
  }, { rootMargin: "-30% 0px -60% 0px", threshold: 0 });
  sections.forEach(section => sectionObserver.observe(section));
  window.addEventListener("scroll", () => header.classList.toggle("sticky", window.scrollY > 40), { passive: true });

  // Typing animation cycles through relevant professional roles.
  const typing = document.querySelector(".typing-text");
  const roles = ["Team Leader Odoo Developer", "Odoo ERP Specialist", "Python Developer"];
  let roleIndex = 0, charIndex = roles[0].length, deleting = false;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    window.setTimeout(function typeRole() {
      const current = roles[roleIndex];
      typing.textContent = current.slice(0, charIndex);
      if (!deleting && charIndex === current.length) {
        deleting = true;
        window.setTimeout(typeRole, 1700);
        return;
      }
      if (deleting && charIndex === 0) {
        deleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
      }
      charIndex += deleting ? -1 : 1;
      window.setTimeout(typeRole, deleting ? 45 : 85);
    }, 1400);
  }

  // Project category filters.
  const filterButtons = document.querySelectorAll(".filter-btn");
  const projectCards = document.querySelectorAll(".project-card");
  filterButtons.forEach(button => button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    filterButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    projectCards.forEach(card => {
      const categories = card.dataset.category.split(/\s+/);
      card.hidden = filter !== "all" && !categories.includes(filter);
    });
  }));
  filterButtons.forEach(button => button.setAttribute("aria-pressed", String(button.classList.contains("active"))));

  // Reveal sections as they enter the viewport.
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".timeline-card,.education-content,.project-card,.skills-content,.about-highlights").forEach(item => {
      item.classList.add("reveal");
      revealObserver.observe(item);
    });
  }

  // Live public repository showcase. GitHub's unauthenticated API is read-only here.
  const githubGrid = document.getElementById("github-grid");
  const repoCount = document.getElementById("github-repo-count");
  const githubNote = document.getElementById("github-note");
  async function loadGithubProjects() {
    try {
      const response = await fetch("https://api.github.com/users/MinZawHtay/repos?sort=updated&per_page=100", {
        headers: { "Accept": "application/vnd.github+json" }
      });
      if (!response.ok) throw new Error("GitHub API returned " + response.status);
      const repositories = await response.json();
      const publicRepos = repositories.filter(repo => !repo.fork && !repo.private);
      repoCount.textContent = String(publicRepos.length);
      const featured = publicRepos.slice(0, 6);
      if (!featured.length) {
        githubGrid.innerHTML = '<p class="loading-message">No public repositories are available to display yet.</p>';
        return;
      }
      githubGrid.innerHTML = featured.map(repo => {
        const description = repo.description || "Open this repository to explore the source code and project details.";
        const language = repo.language || "Source code";
        return '<article class="github-card">' +
          '<h3>' + escapeHtml(repo.name) + '</h3>' +
          '<p>' + escapeHtml(description) + '</p>' +
          '<div class="github-card-meta"><span><i class="bx bx-code-alt"></i> ' + escapeHtml(language) + '</span><span><i class="bx bx-star"></i> ' + repo.stargazers_count + '</span></div>' +
          '<p><a href="' + safeUrl(repo.html_url) + '" target="_blank" rel="noopener noreferrer">View repository <i class="bx bx-link-external"></i></a></p>' +
          '</article>';
      }).join("");
    } catch (error) {
      githubGrid.innerHTML = '<p class="loading-message">GitHub repositories could not be loaded right now. You can still browse the <a href="https://github.com/MinZawHtay" target="_blank" rel="noopener noreferrer">GitHub profile</a>.</p>';
      githubNote.textContent = "Repository cards require access to the GitHub public API.";
    }
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }
  function safeUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && url.hostname === "github.com" ? url.href : "https://github.com/MinZawHtay";
    } catch (_) { return "https://github.com/MinZawHtay"; }
  }
  loadGithubProjects();

  // Contact form validation and EmailJS delivery.
  const form = document.getElementById("contact-form");
  const status = document.getElementById("form-status");
  const sendButton = document.getElementById("send-btn");
  const fields = [...form.querySelectorAll("input[required], textarea[required]")];
  function validateField(field) {
    const wrapper = field.closest(".input-field,.textarea-field");
    const error = wrapper.querySelector(".field-error");
    let message = "";
    if (!field.value.trim()) message = "This field is required.";
    else if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim())) message = "Please enter a valid email address.";
    else if (field.minLength > 0 && field.value.trim().length < field.minLength) message = "Please enter at least " + field.minLength + " characters.";
    error.textContent = message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
    return !message;
  }
  fields.forEach(field => {
    field.addEventListener("blur", () => validateField(field));
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") validateField(field);
    });
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const valid = fields.map(validateField).every(Boolean);
    if (!valid) {
      status.textContent = "Please check the highlighted fields.";
      return;
    }
    if (!window.emailjs) {
      status.textContent = "The contact service is unavailable. Please contact me through LinkedIn or GitHub.";
      return;
    }
    sendButton.disabled = true;
    sendButton.textContent = "Sending…";
    status.textContent = "Sending your message…";
    const params = {
      subject: form.subject.value.trim(),
      full_name: form.name.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      message: form.message.value.trim()
    };
    try {
      await emailjs.send("service_igcryoe", "template_ifvgx99", params);
      form.reset();
      fields.forEach(field => field.setAttribute("aria-invalid", "false"));
      status.textContent = "Thank you! Your message has been sent successfully.";
      if (window.Swal) Swal.fire({ title: "Message sent", text: "Thank you for reaching out. I'll get back to you soon.", icon: "success" });
    } catch (error) {
      status.textContent = "Sorry, your message could not be sent. Please try again or contact me through LinkedIn.";
      if (window.Swal) Swal.fire({ title: "Unable to send", text: "Please try again later or contact me through LinkedIn.", icon: "error" });
    } finally {
      sendButton.disabled = false;
      sendButton.textContent = "Send Message";
    }
  });

  document.getElementById("current-year").textContent = String(new Date().getFullYear());
})();
