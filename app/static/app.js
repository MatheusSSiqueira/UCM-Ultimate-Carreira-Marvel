const REQUIRED_ELEMENTS = {
  form: "careerForm",
  submitBtn: "submitBtn",
  errorBox: "errorBox",
  loadingCard: "loadingCard",
  placeholderCard: "placeholderCard",
  resultCard: "resultCard",
  heroRosterGrid: "heroRosterGrid",
  heroArchetypeSummary: "heroArchetypeSummary",
  hqWall: "hqWall",
  workStyleOptions: "workStyleOptions",
  mainSkill: "main_skill",
  biggestChallenge: "biggest_challenge",
  careerGoal: "career_goal",
  lgpdConsent: "lgpd_consent",
  heroImage: "heroImage",
  heroName: "heroName",
  alterEgo: "alterEgo",
  compatibilityBadge: "compatibilityBadge",
  analysisSourceBadge: "analysisSourceBadge",
  traitAnalysis: "traitAnalysis",
  careerAdvice: "careerAdvice",
  nextStep: "nextStep",
  privacyNotice: "privacyNotice",
  btnContrast: "btnContrast",
};

const HERO_CHARACTERS = [
  { key: "IRON_MAN", name: "Homem de Ferro", archetype: "INOVAÇÃO" },
  { key: "CAPTAIN_AMERICA", name: "Capitão América", archetype: "LIDERANÇA" },
  { key: "BLACK_PANTHER", name: "Pantera Negra", archetype: "GOVERNANÇA" },
  { key: "DOCTOR_STRANGE", name: "Doutor Estranho", archetype: "ESTRATÉGIA" },
  { key: "BLACK_WIDOW", name: "Viúva Negra", archetype: "EXECUÇÃO" },
  { key: "SPIDER_MAN", name: "Homem-Aranha", archetype: "RELACIONAMENTO" },
];

const HERO_IMAGE_PATHS = Object.fromEntries(
  HERO_CHARACTERS.map(({ key }) => [key, `/static/img/heroes/${key}.svg`]),
);
const HERO_BY_KEY = new Map(HERO_CHARACTERS.map((hero) => [hero.key, hero]));
const WORK_STYLE_OPTIONS = [
  "IRON_MAN",
  "CAPTAIN_AMERICA",
  "DOCTOR_STRANGE",
  "BLACK_WIDOW",
  "BLACK_PANTHER",
  "SPIDER_MAN",
];
const ONOMATOPOEIA = [
  "POW", "BAM", "THWIP", "KRAAK", "WHAM", "BOOM", "ZAP", "AÇÃO", "IMPACTO", "AVANTE",
];
const CONVERSATION_LINES = [
  "Qual é o plano?",
  "Reúna o time!",
  "Confie no processo.",
  "Isso é só o começo.",
  "Preciso de mais um sprint!",
  "Hora de escalar!",
];
const CAPTIONS = [
  "UCM APRESENTA:",
  "NA PRÓXIMA EDIÇÃO...",
  "ENQUANTO ISSO, NO BACKLOG...",
];
const BLACK_PANEL_LINES = ["FOCO", "AVANTE", "AÇÃO", "MISSÃO", "RESULTADO"];
const PANEL_SPANS = [
  [1, 1], [2, 1], [1, 2], [2, 2], [3, 2], [2, 3], [4, 2],
];
const BACKGROUND_SEED = 0x4d415256;
const BACKGROUND_PANEL_COUNT = 70;
const HQ_IMAGE_COUNT = 12;
let availableHqImagesPromise;
const ACTION_SILHOUETTE = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140">
    <path d="M75 48 28 72l24 7-16 32 48-38z" fill="#000"/>
    <circle cx="91" cy="31" r="13" fill="#000"/>
    <path d="m81 47 25-2 17 20-8 23-26 7-19-20z" fill="#000"/>
    <path d="m99 52 34-17 10 8-24 25z" fill="#000"/>
    <path d="m136 34 15-8 9 10-17 9z" fill="#000"/>
    <path d="m83 88-26 28 8 7 34-20m13-13 21 24-9 7-27-15" fill="#000"/>
    <path d="m90 55 15 3-5 10-15-4z" fill="#fff"/>
  </svg>`;
const ACTION_SILHOUETTE_LIGHT = ACTION_SILHOUETTE.replaceAll("#000", "#invert")
  .replaceAll("#fff", "#000")
  .replaceAll("#invert", "#fff");
const MIN_REQUEST_TIMEOUT_MS = 16_000;
const STARTUP_ERROR =
  "O servidor está iniciando ou indisponível. Tente novamente em alguns segundos.";
const FIELD_IDS = ["work_style", "main_skill", "biggest_challenge", "career_goal", "lgpd_consent"];
const FIELD_LABELS = {
  work_style: "Escolha como você costuma liderar ou gerar resultados.",
  main_skill: "Informe sua especialidade com pelo menos 3 caracteres.",
  biggest_challenge: "Descreva seu desafio com pelo menos 3 caracteres.",
  career_goal: "Descreva sua meta com pelo menos 3 caracteres.",
  lgpd_consent: "Autorize o processamento temporário dos dados para continuar.",
};
const FIELD_LIMITS = {
  main_skill: 120,
  biggest_challenge: 200,
  career_goal: 200,
};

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
    const message = "Não foi possível iniciar a página. Atualize-a e tente novamente.";
    if (elements.errorBox) {
      elements.errorBox.textContent = message;
      elements.errorBox.classList.remove("hidden");
    } else {
      window.alert(message);
    }
    return null;
  }

  return elements;
}

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(items, random) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function dataSvgUrl(svg) {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function makePanelTypes(random) {
  const types = [
    ...Array(16).fill("onomatopoeia"),
    ...Array(6).fill("action"),
    ...Array(14).fill("conversation"),
    ...Array(14).fill("caption"),
    ...Array(20).fill("black"),
  ];
  return seededShuffle(types, random);
}

function buildPanel(panelType, index, random) {
  const panel = document.createElement("div");
  panel.className = `hq-panel hq-panel--${panelType}`;
  const [columnSpan, rowSpan] = PANEL_SPANS[Math.floor(random() * PANEL_SPANS.length)];
  panel.style.gridColumn = `span ${columnSpan}`;
  panel.style.gridRow = `span ${rowSpan}`;

  if (panelType === "action") {
    const image = document.createElement("img");
    image.className = "hq-action-figure";
    image.alt = "";
    image.src = dataSvgUrl(index % 2 === 0 ? ACTION_SILHOUETTE : ACTION_SILHOUETTE_LIGHT);
    panel.classList.toggle("is-dark", index % 2 === 0);
    panel.appendChild(image);
  } else if (panelType === "onomatopoeia") {
    panel.textContent = ONOMATOPOEIA[Math.floor(random() * ONOMATOPOEIA.length)];
  } else if (panelType === "conversation") {
    panel.textContent = CONVERSATION_LINES[Math.floor(random() * CONVERSATION_LINES.length)];
  } else if (panelType === "caption") {
    panel.textContent = CAPTIONS[Math.floor(random() * CAPTIONS.length)];
  } else {
    panel.textContent = BLACK_PANEL_LINES[Math.floor(random() * BLACK_PANEL_LINES.length)];
  }
  return panel;
}

function renderHqWall(dom) {
  const random = createSeededRandom(BACKGROUND_SEED);
  const grid = document.createElement("div");
  grid.className = "hq-panel-grid";
  const panelTypes = makePanelTypes(random).slice(0, BACKGROUND_PANEL_COUNT);
  panelTypes.forEach((type, index) => {
    grid.appendChild(buildPanel(type, index, random));
  });
  dom.hqWall.replaceChildren(grid);
  loadAvailableHqImages().then((imagePaths) => {
    const actionImages = grid.querySelectorAll(".hq-panel--action img");
    actionImages.forEach((image, index) => {
      if (imagePaths.length === 0) return;
      image.classList.add("hq-panel-image");
      image.src = imagePaths[index % imagePaths.length];
    });
  });
}

function loadAvailableHqImages() {
  if (!availableHqImagesPromise) {
    const checks = Array.from({ length: HQ_IMAGE_COUNT }, (_, index) => {
      const fileName = `painel-${String(index + 1).padStart(2, "0")}.jpg`;
      const imagePath = `/static/img/hq/${fileName}`;
      return fetch(imagePath, { method: "HEAD" })
        .then((response) => response.ok ? imagePath : null)
        .catch(() => null);
    });
    availableHqImagesPromise = Promise.all(checks).then((paths) => paths.filter(Boolean));
  }
  return availableHqImagesPromise;
}

function initHqWallResize(dom) {
  let resizeTimer;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => renderHqWall(dom), 250);
  });
}

function getWorkStyleInput() {
  return document.querySelector('input[name="work_style"]:checked');
}

function getFieldTarget(id) {
  if (id === "work_style") return document.getElementById("workStyleOptions");
  return document.getElementById(id);
}

function getFormPayload(dom) {
  return {
    work_style: getWorkStyleInput()?.value ?? "",
    main_skill: stripUnsafeChars(dom.mainSkill.value),
    biggest_challenge: stripUnsafeChars(dom.biggestChallenge.value),
    career_goal: stripUnsafeChars(dom.careerGoal.value),
    lgpd_consent: dom.lgpdConsent.checked,
  };
}

function stripUnsafeChars(value) {
  return value.replace(/[\u0000-\u001F\u007F-\u009F]/g, " ").replace(/\s+/g, " ").trim();
}

function validatePayload(payload) {
  const invalidFields = [];
  let message = "";

  if (!payload.lgpd_consent) {
    invalidFields.push("lgpd_consent");
    message = FIELD_LABELS.lgpd_consent;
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

  return { invalidFields, message };
}

function clearInvalidFields(dom) {
  FIELD_IDS.forEach((id) => {
    const field = getFieldTarget(id);
    field.removeAttribute("aria-invalid");
    if (field.getAttribute("aria-describedby") === dom.errorBox.id) {
      field.removeAttribute("aria-describedby");
    }
  });
}

function showError(dom, message, invalidFields = []) {
  dom.errorBox.textContent = message;
  dom.errorBox.classList.remove("hidden");
  dom.placeholderCard.classList.remove("hidden");

  invalidFields.forEach((id) => {
    const field = getFieldTarget(id);
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", dom.errorBox.id);
  });

  if (invalidFields.length > 0) {
    const target = invalidFields[0] === "work_style"
      ? document.querySelector('input[name="work_style"]')
      : getFieldTarget(invalidFields[0]);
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
    ? "Preparando seu perfil..."
    : "Gerar meu perfil e plano de carreira";

  if (isLoading) {
    dom.placeholderCard.classList.add("hidden");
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
      : "Confira as informações e tente novamente.",
  };
}

async function requestHeroMatch(payload) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), MIN_REQUEST_TIMEOUT_MS);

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
        throw new Error("Você atingiu o limite de consultas. Aguarde alguns instantes e tente novamente.");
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
    clearTimeout(timeoutId);
  }
}

function renderHeroMatch(dom, data) {
  const heroKey = HERO_IMAGE_PATHS[data.hero_key] ? data.hero_key : "IRON_MAN";
  dom.heroImage.src = HERO_IMAGE_PATHS[heroKey];
  dom.heroName.textContent = String(data.hero_name ?? "");
  dom.heroName.setAttribute("tabindex", "-1");
  dom.alterEgo.textContent = String(data.alter_ego ?? "");
  dom.compatibilityBadge.textContent = `${String(data.compatibility_score ?? "")}% DE AFINIDADE`;
  dom.analysisSourceBadge.textContent = data.analysis_source === "ia"
    ? "Análise por IA"
    : "Análise por regras (modo offline)";
  dom.traitAnalysis.textContent = String(data.trait_analysis ?? "");
  dom.careerAdvice.textContent = String(data.career_advice ?? "");
  dom.nextStep.textContent = String(data.recommended_next_step ?? "");
  dom.privacyNotice.textContent = String(data.privacy_notice ?? "");

  dom.placeholderCard.classList.add("hidden");
  dom.resultCard.classList.remove("hidden");
  dom.heroName.focus();
}

function setReadingMode(dom, isEnabled) {
  document.body.classList.toggle("reading-contrast-mode", isEnabled);
  dom.btnContrast.setAttribute("aria-pressed", String(isEnabled));
  dom.btnContrast.textContent = isEnabled ? "Modo HQ" : "Modo de leitura";
}

function initReadingMode(dom) {
  try {
    setReadingMode(dom, window.sessionStorage.getItem("ucm-reading-mode") === "true");
  } catch (error) {
    console.warn("Não foi possível recuperar a preferência do Modo Leitura.", error);
    setReadingMode(dom, false);
  }

  dom.btnContrast.addEventListener("click", () => {
    const isEnabled = !document.body.classList.contains("reading-contrast-mode");
    setReadingMode(dom, isEnabled);

    try {
      window.sessionStorage.setItem("ucm-reading-mode", String(isEnabled));
    } catch (error) {
      console.warn("Não foi possível salvar a preferência do Modo Leitura.", error);
    }
  });
}

function renderHeroRoster(dom, heroes) {
  dom.heroRosterGrid.replaceChildren();
  heroes.forEach((hero, index) => {
    const metadata = HERO_BY_KEY.get(hero.hero_key);
    if (!metadata || !HERO_IMAGE_PATHS[hero.hero_key]) return;

    const card = document.createElement("button");
    card.type = "button";
    card.className = `roster-item roster-tilt-${index % HERO_CHARACTERS.length}`;
    card.setAttribute("aria-label", `${metadata.name}: ${metadata.archetype}`);
    card.setAttribute("aria-pressed", "false");
    card.dataset.heroKey = metadata.key;

    const image = document.createElement("img");
    image.src = HERO_IMAGE_PATHS[metadata.key];
    image.alt = "";

    const name = document.createElement("span");
    name.className = "hero-card-name";
    name.textContent = metadata.name;

    const archetype = document.createElement("span");
    archetype.className = "archetype-label";
    archetype.textContent = metadata.archetype;

    card.append(image, name, archetype);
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

async function loadHeroRoster(dom) {
  let response;
  try {
    response = await fetch("/api/v1/heroes");
  } catch {
    throw new Error("Não foi possível conectar ao servidor para carregar os arquétipos.");
  }
  if (!response.ok) {
    throw new Error("Não foi possível carregar os arquétipos. Atualize a página e tente novamente.");
  }
  let heroes;
  try {
    heroes = await response.json();
  } catch {
    throw new Error("O catálogo de arquétipos está indisponível no momento.");
  }
  if (
    !Array.isArray(heroes)
    || heroes.length !== HERO_CHARACTERS.length
    || heroes.some((hero) =>
      !HERO_BY_KEY.has(hero?.hero_key)
      || typeof hero.archetype_summary !== "string"
      || !hero.archetype_summary.trim())
  ) {
    throw new Error("O catálogo de arquétipos está indisponível no momento.");
  }
  renderHeroRoster(dom, heroes);
}

function initApp(dom) {
  let isSubmitting = false;

  initReadingMode(dom);
  renderHqWall(dom);
  initHqWallResize(dom);
  loadHeroRoster(dom).catch((error) => {
    showError(dom, error.message || "Não foi possível carregar os arquétipos.");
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
      const [matchResult] = await Promise.all([
        requestHeroMatch(payload),
        new Promise((resolve) => window.setTimeout(resolve, 650)),
      ]);
      renderHeroMatch(dom, matchResult);
    } catch (error) {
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
