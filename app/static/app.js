const REQUIRED_ELEMENTS = {
  form: "careerForm",
  submitBtn: "submitBtn",
  errorBox: "errorBox",
  loadingCard: "loadingCard",
  resultCard: "resultCard",
  careerStageOptions: "careerStageOptions",
  workStyleOptions: "workStyleOptions",
  mainSkill: "main_skill",
  biggestChallenge: "biggest_challenge",
  careerGoal: "career_goal",
  mainSkillCount: "mainSkillCount",
  biggestChallengeCount: "biggestChallengeCount",
  careerGoalCount: "careerGoalCount",
  lgpdConsent: "lgpd_consent",
  heroImage: "heroImage",
  heroImageFallback: "heroImageFallback",
  heroName: "heroName",
  alterEgo: "alterEgo",
  compatibilityBadge: "compatibilityBadge",
  analysisSourceBadge: "analysisSourceBadge",
  traitAnalysis: "traitAnalysis",
  careerAdvice: "careerAdvice",
  nextStep: "nextStep",
  privacyNotice: "privacyNotice",
  btnCopyLinkedin: "btnCopyLinkedin",
  btnResetForm: "btnResetForm",
  copyFeedback: "copyFeedback",
  btnTheme: "btnTheme",
  themeLabel: "themeLabel",
  btnArchetypes: "btnArchetypes",
  btnCloseArchetypes: "btnCloseArchetypes",
  archetypesModal: "archetypesModal",
  heroRosterGrid: "heroRosterGrid",
  heroArchetypeSummary: "heroArchetypeSummary",
};

const HERO_CHARACTERS = [
  { key: "IRON_MAN", name: "Homem de Ferro", archetype: "Inovação e Produto" },
  { key: "CAPTAIN_AMERICA", name: "Capitão América", archetype: "Liderança e Cultura" },
  { key: "BLACK_PANTHER", name: "Pantera Negra", archetype: "Governança e Impacto" },
  { key: "DOCTOR_STRANGE", name: "Doutor Estranho", archetype: "Análise e Estratégia" },
  { key: "BLACK_WIDOW", name: "Viúva Negra", archetype: "Execução e Agilidade" },
  { key: "SPIDER_MAN", name: "Homem-Aranha", archetype: "Adaptabilidade e Usuário" },
];

const HERO_BY_KEY = new Map(HERO_CHARACTERS.map((hero) => [hero.key, hero]));
const MIN_REQUEST_TIMEOUT_MS = 16_000;
const STARTUP_ERROR =
  "O servidor está iniciando ou temporariamente indisponível. Tente novamente em alguns segundos.";

const FIELD_IDS = [
  "career_stage",
  "work_style",
  "main_skill",
  "biggest_challenge",
  "career_goal",
  "lgpd_consent",
];

const FIELD_LABELS = {
  career_stage: "Selecione o seu momento atual de carreira.",
  work_style: "Escolha como você costuma gerar impacto em projetos e equipes.",
  main_skill: "Informe suas competências técnicas com pelo menos 3 caracteres.",
  biggest_challenge: "Descreva seu desafio de empregabilidade com pelo menos 3 caracteres.",
  career_goal: "Descreva seu objetivo profissional com pelo menos 3 caracteres.",
  lgpd_consent: "Autorize o processamento temporário dos dados para continuar.",
};

const FIELD_LIMITS = {
  main_skill: 120,
  biggest_challenge: 200,
  career_goal: 200,
};

let lastMatchResult = null;
let archetypesLoaded = false;

function getDomElements() {
  const elements = {};
  const missingNames = [];

  Object.entries(REQUIRED_ELEMENTS).forEach(([name, id]) => {
    elements[name] = document.getElementById(id);
    if (!elements[name]) {
      missingNames.push(id);
      console.error(`Elemento obrigatório ausente: #${id}`);
    }
  });

  if (missingNames.length > 0) {
    const message = "Não foi possível iniciar a página. Atualize e tente novamente.";
    if (elements.errorBox) {
      elements.errorBox.textContent = message;
      elements.errorBox.classList.remove("hidden");
    }
    return null;
  }

  return elements;
}

function getCheckedValue(name) {
  return document.querySelector(`input[name="${name}"]:checked`)?.value ?? "";
}

function getFieldTarget(id) {
  if (id === "career_stage") return document.getElementById("careerStageOptions");
  if (id === "work_style") return document.getElementById("workStyleOptions");
  return document.getElementById(id);
}

function stripUnsafeChars(value) {
  return value.replace(/[\u0000-\u001F\u007F-\u009F]/g, " ").replace(/\s+/g, " ").trim();
}

function getFormPayload(dom) {
  return {
    career_stage: getCheckedValue("career_stage"),
    work_style: getCheckedValue("work_style"),
    main_skill: stripUnsafeChars(dom.mainSkill.value),
    biggest_challenge: stripUnsafeChars(dom.biggestChallenge.value),
    career_goal: stripUnsafeChars(dom.careerGoal.value),
    lgpd_consent: dom.lgpdConsent.checked,
  };
}

function validatePayload(payload) {
  const invalidFields = [];
  let message = "";

  if (!payload.career_stage) {
    invalidFields.push("career_stage");
    message ||= FIELD_LABELS.career_stage;
  }
  if (!payload.work_style) {
    invalidFields.push("work_style");
    message ||= FIELD_LABELS.work_style;
  }
  for (const field of ["main_skill", "biggest_challenge", "career_goal"]) {
    if (payload[field].length < 3) {
      invalidFields.push(field);
      message ||= FIELD_LABELS[field];
    }
  }
  if (!payload.lgpd_consent) {
    invalidFields.push("lgpd_consent");
    message ||= FIELD_LABELS.lgpd_consent;
  }

  return { invalidFields, message };
}

function clearInvalidFields(dom) {
  FIELD_IDS.forEach((id) => {
    const field = getFieldTarget(id);
    if (!field) return;
    field.removeAttribute("aria-invalid");
    if (field.getAttribute("aria-describedby") === dom.errorBox.id) {
      field.removeAttribute("aria-describedby");
    }
  });
}

function showError(dom, message, invalidFields = []) {
  dom.errorBox.textContent = message;
  dom.errorBox.classList.remove("hidden");

  invalidFields.forEach((id) => {
    const field = getFieldTarget(id);
    if (!field) return;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", dom.errorBox.id);
  });

  if (invalidFields.length > 0) {
    const firstId = invalidFields[0];
    const target = (firstId === "career_stage" || firstId === "work_style")
      ? document.querySelector(`input[name="${firstId}"]`)
      : getFieldTarget(firstId);
    target?.focus();
  }
}

function clearError(dom) {
  dom.errorBox.textContent = "";
  dom.errorBox.classList.add("hidden");
}

function setLoadingState(dom, isLoading) {
  dom.submitBtn.disabled = isLoading;
  dom.submitBtn.textContent = isLoading
    ? "Gerando diagnóstico..."
    : "Gerar diagnóstico de carreira";

  if (isLoading) {
    dom.form.classList.add("hidden");
    dom.resultCard.classList.add("hidden");
    dom.loadingCard.classList.remove("hidden");
  } else {
    dom.loadingCard.classList.add("hidden");
  }
}

function mapValidationErrors(detail) {
  const invalidFields = new Set();
  const messages = new Set();

  detail.filter((item) => item && typeof item === "object").forEach((item) => {
    const field = Array.isArray(item.loc)
      ? item.loc.find((part) => FIELD_IDS.includes(part))
      : null;
    if (!field) return;

    invalidFields.add(field);
    if (item.type === "string_too_long" && FIELD_LIMITS[field]) {
      messages.add(`Use até ${FIELD_LIMITS[field]} caracteres neste campo.`);
    } else {
      messages.add(FIELD_LABELS[field]);
    }
  });

  return {
    invalidFields: [...invalidFields],
    message: messages.size > 0
      ? [...messages].join(" ")
      : "Confira as informações informadas e tente novamente.",
  };
}

async function requestHeroMatch(payload) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), MIN_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch("/api/v1/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      if (response.status === 429) {
        throw new Error(
          "Você atingiu o limite de consultas. Aguarde alguns instantes e tente novamente.",
        );
      }
      throw new Error(STARTUP_ERROR);
    }

    if (response.status === 429) {
      const message = typeof data?.detail === "string"
        ? data.detail
        : "Você atingiu o limite de consultas. Aguarde alguns instantes e tente novamente.";
      throw new Error(message);
    }
    if (response.status === 422) {
      throw Object.assign(new Error(), {
        validation: mapValidationErrors(Array.isArray(data?.detail) ? data.detail : []),
      });
    }
    if (!response.ok) {
      throw new Error(
        typeof data?.detail === "string"
          ? data.detail
          : "Não foi possível concluir a análise no momento. Tente novamente.",
      );
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error(STARTUP_ERROR);
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("A conexão demorou mais que o esperado. Tente novamente.");
    }
    if (error instanceof TypeError) {
      throw new Error("Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function isRasterImageUrl(url) {
  return /\.(webp|png|jpe?g)$/i.test(url);
}

function applyHeroImage(imageEl, fallbackEl, imageUrl, heroName) {
  fallbackEl.textContent = heroName.slice(0, 1);
  fallbackEl.classList.add("hidden");
  imageEl.classList.remove("hidden");
  imageEl.classList.toggle("is-photo", isRasterImageUrl(imageUrl));
  imageEl.alt = `Imagem representativa de ${heroName}`;
  imageEl.onerror = () => {
    imageEl.classList.add("hidden");
    fallbackEl.classList.remove("hidden");
  };
  imageEl.src = imageUrl;
}

function renderHeroMatch(dom, data) {
  const heroKey = HERO_BY_KEY.has(data.hero_key) ? data.hero_key : "IRON_MAN";
  const hero = HERO_BY_KEY.get(heroKey);
  const heroName = String(data.hero_name ?? hero.name);
  const imageUrl = typeof data.image_url === "string" && data.image_url.startsWith("/static/img/heroes/")
    ? data.image_url
    : `/static/img/heroes/${heroKey}.webp`;

  lastMatchResult = data;
  applyHeroImage(dom.heroImage, dom.heroImageFallback, imageUrl, heroName);

  dom.heroName.textContent = heroName;
  dom.heroName.setAttribute("tabindex", "-1");
  dom.alterEgo.textContent = String(data.alter_ego ?? "");
  dom.compatibilityBadge.textContent = `${String(data.compatibility_score ?? "")}% de afinidade`;
  dom.analysisSourceBadge.textContent = data.analysis_source === "ia"
    ? "Análise assistida por IA"
    : "Análise estruturada";
  dom.traitAnalysis.textContent = String(data.trait_analysis ?? "");
  dom.careerAdvice.textContent = String(data.career_advice ?? "");
  dom.nextStep.textContent = String(data.recommended_next_step ?? "");
  dom.privacyNotice.textContent = String(data.privacy_notice ?? "");
  dom.copyFeedback.textContent = "";
  dom.copyFeedback.classList.add("hidden");

  dom.form.classList.add("hidden");
  dom.resultCard.classList.remove("hidden");
  dom.resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
  dom.heroName.focus({ preventScroll: true });
}

function buildLinkedinSummary(data) {
  return [
    `Fiz o diagnóstico vocacional do UCM - Ultimate Carreira Marvel e o herói que representa meu perfil profissional é ${data.hero_name} (${data.compatibility_score}% de afinidade).`,
    "",
    `Perfil: ${data.trait_analysis}`,
    "",
    `Próximo passo de carreira: ${data.recommended_next_step}`,
    "",
    "#Carreira #Empregabilidade #DesenvolvimentoProfissional #UCM",
  ].join("\n");
}

async function copyLinkedinSummary(dom) {
  if (!lastMatchResult) return;
  const summaryText = buildLinkedinSummary(lastMatchResult);

  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard indisponível");
    }
    await navigator.clipboard.writeText(summaryText);
    dom.copyFeedback.textContent = "Resumo copiado. Agora você pode colar diretamente no LinkedIn.";
    dom.copyFeedback.classList.remove("hidden");
  } catch {
    dom.copyFeedback.textContent = "Não foi possível copiar automaticamente. Selecione o texto do resultado manualmente.";
    dom.copyFeedback.classList.remove("hidden");
  }
}

function updateThemeButton(dom) {
  const isDark = document.documentElement.dataset.theme === "dark";
  dom.themeLabel.textContent = isDark ? "Tema: Escuro" : "Tema: Claro";
  dom.btnTheme.setAttribute(
    "aria-label",
    isDark ? "Mudar para tema claro" : "Mudar para tema escuro",
  );
  dom.btnTheme.setAttribute("aria-pressed", String(isDark));
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.content = isDark ? "#0b0e14" : "#f4f6f9";
  }
}

function setTheme(dom, theme, persist = true) {
  document.documentElement.dataset.theme = theme;
  updateThemeButton(dom);

  if (persist) {
    try {
      window.localStorage.setItem("ucm-theme", theme);
    } catch (error) {
      console.warn("Não foi possível salvar a preferência de tema.", error);
    }
  }
}

function initTheme(dom) {
  updateThemeButton(dom);
  dom.btnTheme.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(dom, nextTheme);
  });
}

function renderHeroRoster(dom, heroes) {
  dom.heroRosterGrid.replaceChildren();
  heroes.forEach((hero) => {
    const metadata = HERO_BY_KEY.get(hero.hero_key);
    if (!metadata) return;

    const imageUrl = typeof hero.image_url === "string" && hero.image_url.startsWith("/static/img/heroes/")
      ? hero.image_url
      : `/static/img/heroes/${metadata.key}.webp`;

    const card = document.createElement("button");
    card.type = "button";
    card.className = "roster-item";
    card.setAttribute("aria-label", `${metadata.name}: ${metadata.archetype}`);
    card.setAttribute("aria-pressed", "false");
    card.dataset.heroKey = metadata.key;

    const image = document.createElement("img");
    const fallback = document.createElement("span");
    fallback.className = "hero-image-fallback hidden";
    fallback.setAttribute("aria-hidden", "true");
    applyHeroImage(image, fallback, imageUrl, metadata.name);

    const name = document.createElement("span");
    name.className = "hero-card-name";
    name.textContent = metadata.name;

    const archetype = document.createElement("span");
    archetype.className = "archetype-label";
    archetype.textContent = metadata.archetype;

    card.append(image, fallback, name, archetype);
    card.addEventListener("click", () => {
      dom.heroRosterGrid.querySelectorAll(".roster-item").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === card));
      });
      dom.heroArchetypeSummary.textContent = String(hero.archetype_summary);
      dom.heroArchetypeSummary.classList.remove("hidden");
    });
    dom.heroRosterGrid.appendChild(card);
  });
}

async function ensureHeroRosterLoaded(dom) {
  if (archetypesLoaded) return;
  try {
    const response = await fetch("/api/v1/heroes");
    if (!response.ok) {
      throw new Error("Não foi possível carregar o catálogo de heróis.");
    }
    const heroes = await response.json();
    if (!Array.isArray(heroes) || heroes.length === 0) {
      throw new Error("Catálogo de heróis indisponível no momento.");
    }
    renderHeroRoster(dom, heroes);
    archetypesLoaded = true;
  } catch (error) {
    dom.heroArchetypeSummary.textContent = error.message || "Catálogo indisponível no momento.";
    dom.heroArchetypeSummary.classList.remove("hidden");
  }
}

function initArchetypesModal(dom) {
  dom.btnArchetypes.addEventListener("click", () => {
    void ensureHeroRosterLoaded(dom);
    if (typeof dom.archetypesModal.showModal === "function") {
      dom.archetypesModal.showModal();
    } else {
      dom.archetypesModal.setAttribute("open", "");
    }
  });

  dom.btnCloseArchetypes.addEventListener("click", () => {
    if (typeof dom.archetypesModal.close === "function") {
      dom.archetypesModal.close();
    } else {
      dom.archetypesModal.removeAttribute("open");
    }
  });

  dom.archetypesModal.addEventListener("click", (event) => {
    if (event.target === dom.archetypesModal && typeof dom.archetypesModal.close === "function") {
      dom.archetypesModal.close();
    }
  });
}

function initCharacterCounters(dom) {
  const pairs = [
    [dom.mainSkill, dom.mainSkillCount, FIELD_LIMITS.main_skill],
    [dom.biggestChallenge, dom.biggestChallengeCount, FIELD_LIMITS.biggest_challenge],
    [dom.careerGoal, dom.careerGoalCount, FIELD_LIMITS.career_goal],
  ];

  pairs.forEach(([input, counter, maxLength]) => {
    const update = () => {
      counter.textContent = `${input.value.length}/${maxLength}`;
    };
    input.addEventListener("input", update);
    update();
  });
}

function initApp(dom) {
  let isSubmitting = false;

  initTheme(dom);
  initArchetypesModal(dom);
  initCharacterCounters(dom);

  dom.btnCopyLinkedin.addEventListener("click", () => {
    void copyLinkedinSummary(dom);
  });

  dom.btnResetForm.addEventListener("click", () => {
    dom.resultCard.classList.add("hidden");
    dom.form.classList.remove("hidden");
    clearError(dom);
    clearInvalidFields(dom);
    dom.form.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  dom.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    isSubmitting = true;
    clearError(dom);
    clearInvalidFields(dom);

    let isLoading = false;
    try {
      const payload = getFormPayload(dom);
      const validation = validatePayload(payload);
      if (validation.message) {
        showError(dom, validation.message, validation.invalidFields);
        return;
      }

      isLoading = true;
      setLoadingState(dom, true);
      const matchResult = await requestHeroMatch(payload);
      renderHeroMatch(dom, matchResult);
    } catch (error) {
      dom.form.classList.remove("hidden");
      if (error.validation) {
        showError(dom, error.validation.message, error.validation.invalidFields);
      } else {
        showError(dom, error.message || "Não foi possível concluir a análise. Tente novamente.");
      }
    } finally {
      if (isLoading) setLoadingState(dom, false);
      isSubmitting = false;
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const dom = getDomElements();
  if (dom) initApp(dom);
});
