(function () {
  "use strict";

  var typedElement = document.getElementById("typedText");
  var words = ["Web Developer", "Creative Thinker", "Problem Solver"];
  var wordIndex = 0;
  var charIndex = 0;
  var isDeleting = false;
  var typingSpeed = 80;

  function typeEffect() {
    var currentWord = words[wordIndex];

    if (isDeleting) {
      typedElement.textContent = currentWord.substring(0, charIndex - 1);
      charIndex--;
      typingSpeed = 40;
    } else {
      typedElement.textContent = currentWord.substring(0, charIndex + 1);
      charIndex++;
      typingSpeed = 80;
    }

    if (!isDeleting && charIndex === currentWord.length) {
      typingSpeed = 2000;
      isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      typingSpeed = 300;
    }

    setTimeout(typeEffect, typingSpeed);
  }

  typeEffect();

  // ─── THEME TOGGLE ───
  var themeToggle = document.getElementById("themeToggle");
  var html = document.documentElement;

  function getPreferredTheme() {
    var stored = localStorage.getItem("theme");
    if (stored) return stored;
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }

  function setTheme(theme) {
    html.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }

  setTheme(getPreferredTheme());

  themeToggle.addEventListener("click", function () {
    var current = html.getAttribute("data-theme");
    setTheme(current === "dark" ? "light" : "dark");
  });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
    if (!localStorage.getItem("theme")) {
      setTheme(e.matches ? "dark" : "light");
    }
  });

  // ─── SCROLL PROGRESS BAR ───
  var scrollProgress = document.getElementById("scrollProgress");

  function updateScrollProgress() {
    var scrollTop = window.scrollY;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    scrollProgress.style.width = progress + "%";
  }

  // ─── NAV BLUR ON SCROLL ───
  var header = document.getElementById("header");

  function updateNavState() {
    if (window.scrollY > 50) {
      header.classList.add("header--scrolled");
    } else {
      header.classList.remove("header--scrolled");
    }
  }

  // ─── ACTIVE NAV TRACKING ───
  var navLinks = document.querySelectorAll(".nav__link");
  var sections = document.querySelectorAll("section[id]");

  var navObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = entry.target.getAttribute("id");
          navLinks.forEach(function (link) {
            link.classList.remove("nav__link--active");
            if (link.getAttribute("data-section") === id) {
              link.classList.add("nav__link--active");
            }
          });
        }
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );

  sections.forEach(function (section) {
    navObserver.observe(section);
  });

  // ─── SCROLL ANIMATIONS ───
  var animatedElements = document.querySelectorAll(".animate-on-scroll");

  var scrollObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var delay = parseInt(entry.target.getAttribute("data-delay") || "0", 10);
          setTimeout(function () {
            entry.target.classList.add("visible");
          }, delay);
          scrollObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
  );

  animatedElements.forEach(function (el) {
    scrollObserver.observe(el);
  });

  // ─── SMOOTH SCROLL ───
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      var href = this.getAttribute("href");
      if (href === "#") return;
      e.preventDefault();
      var target = document.querySelector(href);
      if (target) {
        var offsetTop = target.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top: offsetTop, behavior: "smooth" });
        closeMenu();
      }
    });
  });

  // ─── MOBILE MENU ───
  var hamburger = document.getElementById("hamburger");
  var navList = document.getElementById("navList");

  function closeMenu() {
    hamburger.classList.remove("hamburger--open");
    navList.classList.remove("nav__list--open");
    hamburger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  hamburger.addEventListener("click", function () {
    var isOpen = navList.classList.toggle("nav__list--open");
    hamburger.classList.toggle("hamburger--open");
    hamburger.setAttribute("aria-expanded", isOpen ? "true" : "false");
    document.body.style.overflow = isOpen ? "hidden" : "";
  });

  navList.addEventListener("click", function (e) {
    if (e.target.classList.contains("nav__link")) {
      closeMenu();
    }
  });

  // ─── SCROLL + PROGRESS COMBINED ───
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (!ticking) {
      window.requestAnimationFrame(function () {
        updateScrollProgress();
        updateNavState();
        ticking = false;
      });
      ticking = true;
    }
  });

  // ─── CONTACT FORM ───
  var form = document.getElementById("contactForm");
  var submitBtn = document.getElementById("submitBtn");

  function showError(fieldId, errorId, message) {
    var field = document.getElementById(fieldId);
    var error = document.getElementById(errorId);
    field.classList.add("form-input--error");
    error.textContent = message;
    error.classList.add("form-error--visible");
  }

  function clearError(fieldId, errorId) {
    var field = document.getElementById(fieldId);
    var error = document.getElementById(errorId);
    field.classList.remove("form-input--error");
    error.textContent = "";
    error.classList.remove("form-error--visible");
  }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  ["name", "email", "subject", "message"].forEach(function (field) {
    var input = document.getElementById(field);
    input.addEventListener("input", function () {
      clearError(field, field + "Error");
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var isValid = true;

    var name = document.getElementById("name").value.trim();
    var email = document.getElementById("email").value.trim();
    var subject = document.getElementById("subject").value;
    var message = document.getElementById("message").value.trim();

    clearError("name", "nameError");
    clearError("email", "emailError");
    clearError("subject", "subjectError");
    clearError("message", "messageError");

    if (!name) {
      showError("name", "nameError", "Please enter your name.");
      isValid = false;
    } else if (name.length < 2) {
      showError("name", "nameError", "Name must be at least 2 characters.");
      isValid = false;
    }

    if (!email) {
      showError("email", "emailError", "Please enter your email address.");
      isValid = false;
    } else if (!validateEmail(email)) {
      showError("email", "emailError", "Please enter a valid email address.");
      isValid = false;
    }

    if (!subject) {
      showError("subject", "subjectError", "Please select a subject.");
      isValid = false;
    }

    if (!message) {
      showError("message", "messageError", "Please enter your message.");
      isValid = false;
    } else if (message.length < 10) {
      showError("message", "messageError", "Message must be at least 10 characters.");
      isValid = false;
    }

    if (!isValid) return;

    submitBtn.classList.add("btn--loading");
    submitBtn.disabled = true;

    setTimeout(function () {
      submitBtn.classList.remove("btn--loading");
      submitBtn.disabled = false;
      form.reset();
    }, 2000);
  });
})();
