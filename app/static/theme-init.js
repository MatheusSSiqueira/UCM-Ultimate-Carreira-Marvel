(() => {
  let theme = null;
  try {
    const savedTheme = window.localStorage.getItem("ucm-theme");
    if (savedTheme === "dark") {
      theme = "dark";
    } else if (savedTheme === "light" || savedTheme === "hq") {
      theme = "light";
    }
  } catch (error) {
    console.warn("Não foi possível recuperar a preferência de tema.", error);
  }

  if (!theme) {
    theme = window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  document.documentElement.dataset.theme = theme;
})();
