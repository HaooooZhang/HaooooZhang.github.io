(() => {
  "use strict";

  const root = document.documentElement;
  const STORAGE_KEY = "myumoon-theme";
  const THEME_COLORS = { light: "#F5F7F8", dark: "#1F2023" };
  const HLJS_STYLES = {
    light: "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/atom-one-light.css",
    dark: "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/atom-one-dark.css",
  };

  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  let currentTheme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  let themingTimer = 0;

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');

  const applyThemeAssets = () => {
    if (metaThemeColor) {
      metaThemeColor.setAttribute("content", THEME_COLORS[currentTheme]);
    }
    const hljsLink = document.getElementById("hljs-theme");
    if (hljsLink && !hljsLink.href.endsWith(HLJS_STYLES[currentTheme])) {
      hljsLink.href = HLJS_STYLES[currentTheme];
    }
  };

  const setTheme = (next, persist) => {
    if ((next !== "light" && next !== "dark") || next === currentTheme) {
      return;
    }
    if (!reduceMotionQuery.matches) {
      root.classList.add("theming");
      window.clearTimeout(themingTimer);
      themingTimer = window.setTimeout(() => root.classList.remove("theming"), 560);
    }
    root.setAttribute("data-theme", next);
    currentTheme = next;
    applyThemeAssets();
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (err) {}
    }
  };

  applyThemeAssets();

  const themeToggle = document.querySelector("[data-theme-toggle]");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      setTheme(currentTheme === "dark" ? "light" : "dark", true);
    });
  }

  const onSystemThemeChange = (event) => {
    let stored = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch (err) {}
    if (stored !== "light" && stored !== "dark") {
      setTheme(event.matches ? "dark" : "light", false);
    }
  };

  if (darkQuery.addEventListener) {
    darkQuery.addEventListener("change", onSystemThemeChange);
  } else if (darkQuery.addListener) {
    darkQuery.addListener(onSystemThemeChange);
  }

  let requestPanelPlace = null;

  const initIndexPanel = () => {
    const toggle = document.querySelector("[data-index-toggle]");
    const panel = document.querySelector("[data-index-panel]");
    if (!toggle || !panel) {
      return;
    }

    const searchInput = panel.querySelector("[data-filter-title]");
    let isOpen = false;

    const place = () => {
      const rect = toggle.getBoundingClientRect();
      const right = window.innerWidth < 640 ? 12 : Math.max(12, window.innerWidth - rect.right);
      panel.style.setProperty("--panel-top", `${Math.round(rect.bottom + 10)}px`);
      panel.style.setProperty("--panel-right", `${Math.round(right)}px`);
    };

    const setOpen = (open) => {
      isOpen = open;
      panel.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "关闭文章索引与筛选" : "打开文章索引与筛选");
      if (open) {
        place();
        if (finePointerQuery.matches && searchInput) {
          window.setTimeout(() => {
            if (isOpen) {
              searchInput.focus();
            }
          }, reduceMotionQuery.matches ? 0 : 180);
        }
      }
    };

    toggle.addEventListener("click", () => setOpen(!isOpen));

    if (new URLSearchParams(window.location.search).has("panel")) {
      setOpen(true);
    }

    document.addEventListener("pointerdown", (event) => {
      if (!isOpen) {
        return;
      }
      if (panel.contains(event.target) || toggle.contains(event.target)) {
        return;
      }
      setOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (isOpen) {
        place();
      }
    });

    requestPanelPlace = place;
  };

  initIndexPanel();

  const initCondensingHeader = () => {
    const header = document.querySelector(".site-header");
    if (!header) {
      return;
    }

    const threshold = 32;
    let ticking = false;

    const update = () => {
      ticking = false;
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      header.classList.toggle("is-condensed", scrollTop > threshold);
      if (requestPanelPlace) {
        requestPanelPlace();
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    update();
  };

  initCondensingHeader();

  const initHomeFilter = () => {
    const panel = document.querySelector("[data-index-panel]");
    const postItems = Array.from(document.querySelectorAll(".post-card[data-title]"));
    if (!panel || postItems.length === 0) {
      return;
    }

    const searchInput = panel.querySelector("[data-filter-title]");
    const clearButton = panel.querySelector("[data-filter-clear]");
    const countLabel = panel.querySelector("[data-filter-count]");
    const emptyHint = document.querySelector("[data-filter-empty]");
    const categoryButtons = Array.from(panel.querySelectorAll("[data-filter-category]"));
    const tagButtons = Array.from(panel.querySelectorAll("[data-filter-tag]"));

    let activeCategory = "";
    let activeTag = "";

    const normalize = (text) => (text || "").toLowerCase().trim();
    const splitTokens = (text) => (text || "").split("||").map(normalize).filter(Boolean);

    const updateChips = () => {
      const sync = (buttons, attr, activeValue) => {
        buttons.forEach((button) => {
          const active = normalize(button.getAttribute(attr)) === normalize(activeValue);
          button.classList.toggle("is-active", active);
          button.setAttribute("aria-pressed", active ? "true" : "false");
        });
      };
      sync(categoryButtons, "data-filter-category", activeCategory);
      sync(tagButtons, "data-filter-tag", activeTag);
    };

    const applyFilter = () => {
      const keyword = normalize(searchInput ? searchInput.value : "");
      let visible = 0;

      postItems.forEach((item) => {
        const matchTitle = !keyword || normalize(item.getAttribute("data-title")).includes(keyword);
        const matchCategory =
          !activeCategory ||
          splitTokens(item.getAttribute("data-categories")).includes(normalize(activeCategory));
        const matchTag = !activeTag || splitTokens(item.getAttribute("data-tags")).includes(normalize(activeTag));
        const show = matchTitle && matchCategory && matchTag;
        item.hidden = !show;
        if (show) {
          visible += 1;
        }
      });

      if (countLabel) {
        countLabel.textContent = `${visible} 篇`;
      }
      if (emptyHint) {
        emptyHint.hidden = visible > 0;
      }
      if (clearButton) {
        clearButton.disabled = !keyword && !activeCategory && !activeTag;
      }
      updateChips();
    };

    categoryButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const next = button.getAttribute("data-filter-category") || "";
        activeCategory = normalize(activeCategory) === normalize(next) ? "" : next;
        applyFilter();
      });
    });

    tagButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const next = button.getAttribute("data-filter-tag") || "";
        activeTag = normalize(activeTag) === normalize(next) ? "" : next;
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", applyFilter);
    }

    if (clearButton) {
      clearButton.addEventListener("click", () => {
        activeCategory = "";
        activeTag = "";
        if (searchInput) {
          searchInput.value = "";
        }
        applyFilter();
      });
    }

    applyFilter();
  };

  initHomeFilter();

  const initToTop = () => {
    const button = document.querySelector("[data-to-top]");
    if (!button) {
      return;
    }

    const ring = button.querySelector(".ring-bar");
    const circumference = ring ? 2 * Math.PI * 23 : 0;
    if (ring) {
      ring.style.strokeDasharray = `${circumference}`;
    }

    button.hidden = false;

    let ticking = false;

    const update = () => {
      ticking = false;
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      const viewport = window.innerHeight || 1;
      const height = document.documentElement.scrollHeight || 1;
      const progress = Math.min(1, Math.max(0, scrollTop / Math.max(1, height - viewport)));

      button.classList.toggle("is-visible", scrollTop > viewport * 0.6 && height > viewport + 200);
      if (ring) {
        ring.style.strokeDashoffset = `${circumference * (1 - progress)}`;
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    button.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: reduceMotionQuery.matches ? "auto" : "smooth",
      });
    });

    update();
  };

  initToTop();

  const initSheen = () => {
    if (!finePointerQuery.matches || reduceMotionQuery.matches) {
      return;
    }

    let frame = 0;
    let lastEvent = null;

    const paint = () => {
      frame = 0;
      if (!lastEvent) {
        return;
      }
      const target =
        lastEvent.target instanceof Element ? lastEvent.target.closest("[data-sheen]") : null;
      if (!target) {
        return;
      }
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${Math.round(lastEvent.clientX - rect.left)}px`);
      target.style.setProperty("--my", `${Math.round(lastEvent.clientY - rect.top)}px`);
    };

    document.addEventListener(
      "pointermove",
      (event) => {
        lastEvent = event;
        if (!frame) {
          frame = window.requestAnimationFrame(paint);
        }
      },
      { passive: true }
    );
  };

  initSheen();
})();
