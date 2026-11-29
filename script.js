(() => {
  // percorso -> vista
  const ROUTES = {
    "/": "home",
    "/work": "work",
    "/about": "about",
  };

  const TITLES = {
    home: "Lorenzo Cicinato",
    work: "Lorenzo Cicinato – Work",
    about: "Lorenzo Cicinato – About",
  };

  const useHash = location.protocol === "file:";

  const currentPath = () =>
    (useHash ? location.hash.slice(1) : location.pathname).replace(/\/+$/, "") || "/";

  function render(announce = false) {
    const view = ROUTES[currentPath()] || "home";

    document.documentElement.dataset.view = view;
    document.title = TITLES[view];

    const live = document.getElementById("announce");
    if (live && announce) live.textContent = TITLES[view];

    document.querySelectorAll(".nav a").forEach((a) => {
      if (a.dataset.link === view) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function go(path) {
    if (path === currentPath()) return;

    if (useHash) {
      location.hash = path;
      return;
    }
    history.pushState(null, "", path);
    render(true);
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-link]");
    if (!link) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    e.preventDefault();
    go(link.getAttribute("href"));
  });

  window.addEventListener("popstate", () => render(true));
  window.addEventListener("hashchange", () => render(true));

  render();

  if (document.documentElement.dataset.view === "home") {
    document.documentElement.classList.add("intro");

    const wide = window.matchMedia("(min-width: 1024px)");

    document.addEventListener("animationend", (e) => {
      const last = wide.matches ? e.animationName === "intro-from-center-tag" : e.target.matches(".footer");
      if (last) document.documentElement.classList.remove("intro");
    });

    const placeIntroTexts = () => {
      const root = document.documentElement;
      if (!root.classList.contains("intro") || !wide.matches) return;
      const nameBlock = document.querySelector(".col-left > p:first-child");
      const tagBlock = document.querySelector(".col-right");
      const name = nameBlock && nameBlock.querySelector("a");
      const tag = document.querySelector(".tagline-desktop");
      if (!nameBlock || !tagBlock || !name || !tag) return;

      [nameBlock, tagBlock].forEach((el) => el.style.setProperty("transform", "none", "important"));
      const n = name.getBoundingClientRect();
      const t = tag.getBoundingClientRect();
      [nameBlock, tagBlock].forEach((el) => el.style.removeProperty("transform"));

      const gap = parseFloat(getComputedStyle(root).getPropertyValue("--intro-center-gap")) || 40;
      const center = window.innerWidth / 2;
      root.style.setProperty("--intro-name-x", (center - gap / 2 - n.width - n.left) + "px");
      root.style.setProperty("--intro-tag-x", (center + gap / 2 - t.left) + "px");
    };
    document.addEventListener("DOMContentLoaded", placeIntroTexts);
    if (document.fonts) document.fonts.ready.then(placeIntroTexts);
    window.addEventListener("resize", placeIntroTexts);
  }
  document.addEventListener("DOMContentLoaded", () => render());
})();