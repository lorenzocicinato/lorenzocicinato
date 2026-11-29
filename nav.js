(() => {
  const PAD = 10;

  document.addEventListener("mousemove", (e) => {
    const nav = document.querySelector(".nav");
    const pill = nav && nav.querySelector(".nav__hover");
    if (!pill) return;

    if (!e.target.closest(".nav")) {
      pill.classList.remove("is-on");
      nav.querySelectorAll("a.is-near").forEach((a) => a.classList.remove("is-near"));
      return;
    }

    const x = e.clientX - nav.getBoundingClientRect().left - nav.clientLeft;

    const spots = [...nav.querySelectorAll("a")].map((a) => ({
      a,
      c: a.offsetLeft + a.offsetWidth / 2,
      w: a.offsetWidth + PAD * 2,
    }));

    const near = spots.reduce((best, s) =>
      Math.abs(x - s.c) < Math.abs(x - best.c) ? s : best
    );
    spots.forEach((s) => s.a.classList.toggle("is-near", s === near));

    const left = near.c - near.w / 2 + "px";
    const width = near.w + "px";

    if (!pill.classList.contains("is-on")) {
      pill.style.transition = "none";
      pill.style.setProperty("--x", left);
      pill.style.setProperty("--w", width);
      void pill.offsetWidth;
      pill.style.transition = "";
    }

    pill.style.setProperty("--x", left);
    pill.style.setProperty("--w", width);
    pill.classList.add("is-on");
  });

  document.addEventListener("mouseout", (e) => {
    if (e.relatedTarget) return;
    const pill = document.querySelector(".nav__hover");
    if (pill) pill.classList.remove("is-on");
    document.querySelectorAll(".nav a.is-near").forEach((a) => a.classList.remove("is-near"));
  });
})();