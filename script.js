(function () {
  const header = document.querySelector("[data-header]");
  const toggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav]");
  const navLinks = nav ? nav.querySelectorAll("a") : [];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const setHeaderState = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 18);
  };

  const closeMenu = () => {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", "false");
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
  };

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isOpen));
      nav.classList.toggle("is-open", !isOpen);
      document.body.classList.toggle("nav-open", !isOpen);
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  window.addEventListener("scroll", setHeaderState, { passive: true });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1080) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  const setupHeroGate = () => {
    const hero = document.querySelector(".hero");
    const gateStage = document.querySelector("[data-gate-stage]");
    if (!hero || !gateStage) return;

    const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max);
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

    const setGateOpen = (value) => {
      const open = clamp(value);
      const maxSlide = Math.min(gateStage.clientWidth * 0.48, 330);
      gateStage.style.setProperty("--gate-open", open.toFixed(3));
      gateStage.style.setProperty("--gate-slide", `${(open * -maxSlide).toFixed(1)}px`);
    };

    const updateByScroll = () => {
      const progress = window.scrollY / Math.max(hero.offsetHeight * 0.68, 1);
      setGateOpen(progress);
    };

    if (hasFinePointer) {
      hero.addEventListener(
        "pointermove",
        (event) => {
          const box = hero.getBoundingClientRect();
          setGateOpen((event.clientX - box.left) / box.width);
        },
        { passive: true }
      );

      hero.addEventListener("pointerleave", () => setGateOpen(0));
      setGateOpen(0);
      return;
    }

    window.addEventListener("scroll", updateByScroll, { passive: true });
    window.addEventListener("resize", updateByScroll);
    updateByScroll();
  };

  const setupCounter = () => {
    const counter = document.querySelector("[data-counter]");
    if (!counter) return;

    const target = Number(counter.dataset.target || "100");
    let hasAnimated = false;

    const animate = () => {
      if (hasAnimated) return;
      hasAnimated = true;

      if (reduceMotion) {
        counter.textContent = String(target);
        return;
      }

      const duration = 1200;
      const start = performance.now();

      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        counter.textContent = String(Math.round(target * eased));

        if (progress < 1) requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          animate();
          observer.disconnect();
        }
      },
      { threshold: 0.42 }
    );

    observer.observe(counter);
  };

  const setupGallery = () => {
    const gallery = document.querySelector("[data-gallery]");
    if (!gallery) return;

    const track = gallery.querySelector("[data-gallery-track]");
    const slides = [...gallery.querySelectorAll(".project-slide")];
    const thumbs = [...gallery.querySelectorAll("[data-gallery-thumb]")];
    const prev = gallery.querySelector("[data-gallery-prev]");
    const next = gallery.querySelector("[data-gallery-next]");
    let activeIndex = 0;
    let scrollTimer = null;

    const setActive = (index, shouldScroll = true) => {
      activeIndex = (index + slides.length) % slides.length;
      const isMobile = window.innerWidth <= 740;

      slides.forEach((slide, slideIndex) => {
        slide.classList.toggle("is-active", slideIndex === activeIndex);
      });

      thumbs.forEach((thumb, thumbIndex) => {
        thumb.classList.toggle("is-active", thumbIndex === activeIndex);
      });

      if (track && !isMobile) {
        track.style.transform = `translateX(-${activeIndex * 100}%)`;
      } else if (track) {
        track.style.transform = "";
      }

      if (shouldScroll && isMobile && slides[activeIndex]) {
        slides[activeIndex].scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "nearest",
          inline: "center"
        });
      }

      if (shouldScroll && thumbs[activeIndex]) {
        thumbs[activeIndex].scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "nearest",
          inline: "center"
        });
      }
    };

    prev?.addEventListener("click", () => setActive(activeIndex - 1));
    next?.addEventListener("click", () => setActive(activeIndex + 1));

    thumbs.forEach((thumb) => {
      thumb.addEventListener("click", () => {
        setActive(Number(thumb.dataset.galleryThumb || "0"));
      });
    });

    track?.addEventListener(
      "scroll",
      () => {
        if (window.innerWidth > 740) return;
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(() => {
          const trackBox = track.getBoundingClientRect();
          const center = trackBox.left + trackBox.width / 2;
          const nearest = slides.reduce(
            (best, slide, index) => {
              const box = slide.getBoundingClientRect();
              const distance = Math.abs(box.left + box.width / 2 - center);
              return distance < best.distance ? { index, distance } : best;
            },
            { index: activeIndex, distance: Infinity }
          );
          setActive(nearest.index, false);
        }, 80);
      },
      { passive: true }
    );

    window.addEventListener(
      "resize",
      () => setActive(activeIndex, false),
      { passive: true }
    );

    setActive(0, false);
  };

  const setupTestimonials = () => {
    const carousel = document.querySelector("[data-testimonials]");
    if (!carousel) return;

    const track = carousel.querySelector("[data-testimonial-track]");
    const prev = carousel.querySelector("[data-testimonial-prev]");
    const next = carousel.querySelector("[data-testimonial-next]");
    if (!track) return;
    let startedFromMiddle = false;
    let lastIsMobile = window.innerWidth <= 740;

    const scrollByCard = (steps) => {
      const card = track.querySelector(".testimonial-card");
      const gap = Number.parseFloat(window.getComputedStyle(track).gap || "0") || 0;
      const distance = (card?.getBoundingClientRect().width || 320) + gap;
      const rtlFactor = window.getComputedStyle(track).direction === "rtl" ? -1 : 1;

      track.scrollBy({
        left: steps * distance * rtlFactor,
        behavior: reduceMotion ? "auto" : "smooth"
      });
    };

    prev?.addEventListener("click", () => scrollByCard(-1));
    next?.addEventListener("click", () => scrollByCard(1));

    carousel.querySelectorAll(".testimonial-card").forEach((card) => {
      const stars = card.querySelector(".testimonial-stars");
      const rating = Math.min(Math.max(Number(card.dataset.rating || "5"), 1), 5);
      if (!stars) return;

      stars.setAttribute("aria-label", `דירוג ${rating} מתוך 5 כוכבים`);
      stars.innerHTML = Array.from({ length: 5 }, (_, index) => {
        const className = index < rating ? " class=\"is-filled\"" : "";
        return `<span${className} aria-hidden="true">★</span>`;
      }).join("");
    });

    const startFromMiddle = () => {
      if (startedFromMiddle) return;

      const maxScroll = track.scrollWidth - track.clientWidth;
      if (maxScroll <= 0) return;

      startedFromMiddle = true;
      const isMobile = window.innerWidth <= 740;
      const isRtl = window.getComputedStyle(track).direction === "rtl";
      if (isMobile) {
        track.querySelector(".testimonial-card")?.scrollIntoView({
          behavior: "auto",
          block: "nearest",
          inline: "center"
        });
        return;
      }

      track.scrollLeft = isRtl ? -maxScroll / 2 : maxScroll / 2;
    };

    window.requestAnimationFrame(startFromMiddle);
    window.setTimeout(startFromMiddle, 250);
    window.addEventListener(
      "resize",
      () => {
        const isMobile = window.innerWidth <= 740;
        if (isMobile && !lastIsMobile) {
          track.querySelector(".testimonial-card")?.scrollIntoView({
            behavior: "auto",
            block: "nearest",
            inline: "center"
          });
        }
        lastIsMobile = isMobile;
      },
      { passive: true }
    );

    track.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      scrollByCard(event.key === "ArrowLeft" ? 1 : -1);
    });
  };

  const setupLegalTools = () => {
    const storage = {
      get(key) {
        try {
          return window.localStorage.getItem(key);
        } catch (error) {
          return null;
        }
      },
      set(key, value) {
        try {
          window.localStorage.setItem(key, value);
        } catch (error) {
          return null;
        }
      },
      remove(key) {
        try {
          window.localStorage.removeItem(key);
        } catch (error) {
          return null;
        }
      }
    };

    const a11yKey = "ohayon:a11y";
    const cookieKey = "ohayon:cookie-consent";
    const a11yToggle = document.querySelector("[data-accessibility-toggle]");
    const a11yPanel = document.querySelector("[data-accessibility-panel]");
    const a11yClose = document.querySelector("[data-accessibility-close]");
    const legalModal = document.querySelector("[data-legal-modal]");
    const legalDialog = legalModal?.querySelector(".legal-dialog");
    const legalContents = legalModal ? [...legalModal.querySelectorAll("[data-legal-content]")] : [];
    const cookieBanner = document.querySelector("[data-cookie-banner]");
    const analyticsCheckbox = document.querySelector("[data-cookie-analytics]");
    let lastFocused = null;

    const normalizeA11y = (settings = {}) => {
      const normalized = { ...settings };

      if (normalized.font === true && !normalized.fontSize) {
        normalized.fontSize = "large";
      }

      if (!["large", "small", "normal"].includes(normalized.fontSize)) {
        normalized.fontSize = "normal";
      }

      delete normalized.font;
      return normalized;
    };

    const readA11y = () => {
      try {
        return normalizeA11y(JSON.parse(storage.get(a11yKey) || "{}"));
      } catch (error) {
        return normalizeA11y();
      }
    };

    const applyA11y = (settings) => {
      const normalized = normalizeA11y(settings);

      document.documentElement.classList.toggle("a11y-large-text", normalized.fontSize === "large");
      document.documentElement.classList.toggle("a11y-small-text", normalized.fontSize === "small");
      document.body.classList.toggle("a11y-high-contrast", Boolean(normalized.contrast));
      document.body.classList.toggle("a11y-underline-links", Boolean(normalized.links));
      document.body.classList.toggle("a11y-reduce-motion", Boolean(normalized.motion));

      document.querySelectorAll("[data-a11y-action]").forEach((button) => {
        const action = button.dataset.a11yAction;
        if (action === "reset") return;

        if (action === "font-up") {
          button.setAttribute("aria-pressed", String(normalized.fontSize === "large"));
          return;
        }

        if (action === "font-down") {
          button.setAttribute("aria-pressed", String(normalized.fontSize === "small"));
          return;
        }

        button.setAttribute("aria-pressed", String(Boolean(normalized[action])));
      });
    };

    const saveA11y = (settings) => {
      const normalized = normalizeA11y(settings);
      storage.set(a11yKey, JSON.stringify(normalized));
      applyA11y(normalized);
    };

    applyA11y(readA11y());

    a11yToggle?.addEventListener("click", () => {
      const isOpen = a11yToggle.getAttribute("aria-expanded") === "true";
      a11yToggle.setAttribute("aria-expanded", String(!isOpen));
      if (a11yPanel) a11yPanel.hidden = isOpen;
    });

    a11yClose?.addEventListener("click", () => {
      if (a11yPanel) a11yPanel.hidden = true;
      a11yToggle?.setAttribute("aria-expanded", "false");
      a11yToggle?.focus();
    });

    document.querySelectorAll("[data-a11y-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.a11yAction;
        if (action === "reset") {
          storage.remove(a11yKey);
          applyA11y(normalizeA11y());
          return;
        }

        const settings = readA11y();

        if (action === "font-up") {
          settings.fontSize = settings.fontSize === "large" ? "normal" : "large";
          saveA11y(settings);
          return;
        }

        if (action === "font-down") {
          settings.fontSize = settings.fontSize === "small" ? "normal" : "small";
          saveA11y(settings);
          return;
        }

        settings[action] = !settings[action];
        saveA11y(settings);
      });
    });

    const openLegal = (target = "terms") => {
      if (!legalModal || !legalDialog) return;
      lastFocused = document.activeElement;

      legalContents.forEach((content) => {
        content.hidden = content.dataset.legalContent !== target;
      });

      legalModal.hidden = false;
      document.body.classList.add("modal-open");
      legalDialog.focus();
    };

    const closeLegal = () => {
      if (!legalModal) return;
      legalModal.hidden = true;
      document.body.classList.remove("modal-open");

      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    };

    document.addEventListener("click", (event) => {
      const opener = event.target.closest("[data-legal-open]");
      if (!opener) return;
      event.preventDefault();
      openLegal(opener.dataset.legalOpen);
    });

    document.querySelectorAll("[data-legal-close]").forEach((button) => {
      button.addEventListener("click", closeLegal);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && legalModal && !legalModal.hidden) closeLegal();
    });

    const saveCookieConsent = (value) => {
      storage.set(
        cookieKey,
        JSON.stringify({
          value,
          analytics: Boolean(analyticsCheckbox?.checked),
          savedAt: new Date().toISOString()
        })
      );

      if (cookieBanner) cookieBanner.hidden = true;
    };

    if (cookieBanner && !storage.get(cookieKey)) {
      cookieBanner.hidden = false;
    }

    document.querySelector("[data-cookie-accept]")?.addEventListener("click", () => {
      if (analyticsCheckbox) analyticsCheckbox.checked = true;
      saveCookieConsent("accepted");
    });

    document.querySelector("[data-cookie-reject]")?.addEventListener("click", () => {
      if (analyticsCheckbox) analyticsCheckbox.checked = false;
      saveCookieConsent("rejected");
    });

    document.querySelector("[data-cookie-save]")?.addEventListener("click", () => {
      saveCookieConsent(analyticsCheckbox?.checked ? "custom-analytics" : "custom-essential");
      closeLegal();
    });
  };

  const setupReveals = () => {
    const revealSelectors = [
      ".section-heading",
      ".social-proof-panel",
      ".proof-stats article",
      ".service-card",
      ".why-copy",
      ".why-note",
      ".why-list article",
      ".project-carousel",
      ".process-grid li",
      ".testimonial-card",
      ".faq-intro",
      ".faq-list details",
      ".final-cta-inner"
    ];

    const elements = [...document.querySelectorAll(revealSelectors.join(","))];
    elements.forEach((element, index) => {
      element.classList.add("reveal");
      element.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 55}ms`);
    });

    if (reduceMotion) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
    );

    elements.forEach((element) => observer.observe(element));
  };

  setupHeroGate();
  setupCounter();
  setupGallery();
  setupTestimonials();
  setupLegalTools();
  setupReveals();
  setHeaderState();
})();
