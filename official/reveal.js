(() => {
  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;

  const observer = new IntersectionObserver((entries) => {
    const entering = entries.filter((entry) => entry.isIntersecting);

    entering.forEach((entry, index) => {
      observer.unobserve(entry.target);
      const element = entry.target;
      element.classList.remove("fade-awaiting");
      if (element.matches(":focus-within")) return;

      element.animate(
        [
          { opacity: 0, transform: "translateY(18px)" },
          { opacity: 1, transform: "translateY(0)" }
        ],
        {
          duration: 460,
          delay: Math.min(index, 3) * 100,
          easing: "cubic-bezier(.2, .65, .3, 1)",
          fill: "backwards"
        }
      );
    });
  }, { rootMargin: "0px 0px -32px" });

  for (const element of document.querySelectorAll("[data-fade-in]")) {
    if (element.getBoundingClientRect().bottom <= 0) continue;

    element.classList.add("fade-awaiting");
    observer.observe(element);
  }
})();
