(() => {
  let theme = null;
  try {
    const savedTheme = window.localStorage.getItem("ucm-theme");
    if (savedTheme === "hq" || savedTheme === "dark") theme = savedTheme;
  } catch (error) {
    console.warn("Não foi possível recuperar a preferência de tema.", error);
  }

  if (!theme) {
    theme = window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "hq";
  }
  document.documentElement.dataset.theme = theme;
})();
