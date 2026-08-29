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
    const toggles = Array.from(document.querySelectorAll("[data-index-toggle]"));
    const panel = document.querySelector("[data-index-panel]");
    if (toggles.length === 0 || !panel) {
      return;
    }

    const searchInput = panel.querySelector("[data-filter-title]");
    let isOpen = false;
    let activeToggle = toggles[toggles.length - 1];

    const pickVisibleToggle = () => {
      const visible = toggles.find((toggle) => {
        const rect = toggle.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
      });
      return visible || activeToggle;
    };

    const place = () => {
      activeToggle = pickVisibleToggle();
      const rect = activeToggle.getBoundingClientRect();
      const right = window.innerWidth < 640 ? 12 : Math.max(12, window.innerWidth - rect.right);
      panel.style.setProperty("--panel-top", `${Math.round(rect.bottom + 10)}px`);
      panel.style.setProperty("--panel-right", `${Math.round(right)}px`);
    };

    const setExpanded = (open) => {
      toggles.forEach((toggle) => {
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "关闭文章索引与筛选" : "打开文章索引与筛选");
      });
    };

    const setOpen = (open) => {
      isOpen = open;
      panel.classList.toggle("is-open", open);
      setExpanded(open);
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

    toggles.forEach((toggle) => {
      toggle.addEventListener("click", () => {
        activeToggle = toggle;
        setOpen(!isOpen);
      });
    });

    if (new URLSearchParams(window.location.search).has("panel")) {
      setOpen(true);
    }

    document.addEventListener("pointerdown", (event) => {
      if (!isOpen) {
        return;
      }
      if (panel.contains(event.target)) {
        return;
      }
      if (toggles.some((toggle) => toggle.contains(event.target))) {
        return;
      }
      setOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen) {
        setOpen(false);
        activeToggle.focus();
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
    const header = document.querySelector("[data-site-header]");
    if (!header) {
      return;
    }

    const root = document.documentElement;
    let ticking = false;

    const measure = () => {
      const wasCondensed = header.classList.contains("is-condensed");
      if (wasCondensed) {
        header.classList.remove("is-condensed");
      }
      root.style.setProperty("--header-space", `${header.offsetHeight}px`);
      if (wasCondensed) {
        header.classList.add("is-condensed");
      }
    };

    const update = () => {
      ticking = false;
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      header.classList.toggle("is-condensed", scrollTop > 40);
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

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => {
      measure();
      onScroll();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure);
    }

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
    const postList = document.querySelector("[data-post-list]");
    const paginator = document.querySelector(".paginator");
    const categoryButtons = Array.from(panel.querySelectorAll("[data-filter-category]"));
    const tagButtons = Array.from(panel.querySelectorAll("[data-filter-tag]"));

    const allPosts = (() => {
      const data = document.getElementById("all-posts-data");
      if (!data) {
        return null;
      }
      try {
        return JSON.parse(data.textContent);
      } catch (err) {
        return null;
      }
    })();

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

    const createCard = (post) => {
      const card = document.createElement("article");
      card.className = "post-card";
      card.setAttribute("data-sheen", "");

      const meta = document.createElement("header");
      meta.className = "card-meta";
      const time = document.createElement("time");
      if (post.datetime) {
        time.setAttribute("datetime", post.datetime);
      }
      time.textContent = post.date || "";
      meta.appendChild(time);
      if (post.categories && post.categories.length) {
        const dot = document.createElement("span");
        dot.className = "meta-dot";
        dot.setAttribute("aria-hidden", "true");
        const cat = document.createElement("span");
        cat.className = "meta-cat";
        cat.textContent = post.categories[0].name;
        meta.appendChild(dot);
        meta.appendChild(cat);
      }
      card.appendChild(meta);

      const title = document.createElement("h2");
      title.className = "card-title";
      const titleLink = document.createElement("a");
      titleLink.href = post.path;
      titleLink.textContent = post.title;
      title.appendChild(titleLink);
      card.appendChild(title);

      const summary = document.createElement("p");
      summary.className = "card-summary";
      summary.textContent = post.summary || "";
      card.appendChild(summary);

      const foot = document.createElement("footer");
      foot.className = "card-foot";
      const tags = document.createElement("div");
      tags.className = "card-tags";
      (post.tags || []).forEach((tag) => {
        const tagLink = document.createElement("a");
        tagLink.className = "tag";
        tagLink.href = tag.path;
        tagLink.textContent = "# " + tag.name;
        tags.appendChild(tagLink);
      });
      foot.appendChild(tags);
      const more = document.createElement("a");
      more.className = "read-more";
      more.href = post.path;
      more.textContent = "阅读全文";
      const icon = document.createElement("i");
      icon.className = "fa-solid fa-arrow-right-long";
      icon.setAttribute("aria-hidden", "true");
      more.appendChild(icon);
      foot.appendChild(more);
      card.appendChild(foot);
      return card;
    };

    const clearClientCards = () => {
      if (!postList) {
        return;
      }
      postList.querySelectorAll(".post-card:not([data-title])").forEach((el) => el.remove());
      postList.classList.remove("is-filtered");
    };

    const matchesPost = (title, categories, tags, keyword) => {
      const matchTitle = !keyword || normalize(title).includes(keyword);
      const matchCategory =
        !activeCategory ||
        (categories || []).some((name) => normalize(name) === normalize(activeCategory));
      const matchTag =
        !activeTag || (tags || []).some((name) => normalize(name) === normalize(activeTag));
      return matchTitle && matchCategory && matchTag;
    };

    const applyFilter = () => {
      const keyword = normalize(searchInput ? searchInput.value : "");
      const hasFilter = Boolean(keyword || activeCategory || activeTag);

      if (!hasFilter) {
        clearClientCards();
        postItems.forEach((item) => {
          item.hidden = false;
        });
        if (paginator) {
          paginator.hidden = false;
        }
        if (countLabel) {
          countLabel.textContent = `${postItems.length} 篇`;
        }
        if (emptyHint) {
          emptyHint.hidden = true;
        }
        if (clearButton) {
          clearButton.disabled = true;
        }
        updateChips();
        return;
      }

      if (clearButton) {
        clearButton.disabled = false;
      }

      if (allPosts) {
        postItems.forEach((item) => {
          item.hidden = true;
        });
        if (paginator) {
          paginator.hidden = true;
        }
        if (postList) {
          clearClientCards();
          postList.classList.add("is-filtered");
        }

        let total = 0;
        allPosts.forEach((post) => {
          const match = matchesPost(
            post.title,
            (post.categories || []).map((c) => c.name),
            (post.tags || []).map((t) => t.name),
            keyword
          );
          if (!match) {
            return;
          }
          total += 1;
          if (postList) {
            postList.appendChild(createCard(post));
          }
        });

        if (countLabel) {
          countLabel.textContent = `${total} 篇`;
        }
        if (emptyHint) {
          emptyHint.hidden = total > 0;
        }
      } else {
        let visible = 0;
        postItems.forEach((item) => {
          const show = matchesPost(
            item.getAttribute("data-title"),
            splitTokens(item.getAttribute("data-categories")),
            splitTokens(item.getAttribute("data-tags")),
            keyword
          );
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
