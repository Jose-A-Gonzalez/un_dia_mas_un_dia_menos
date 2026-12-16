const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const targetDate = Date.parse(document.getElementById("arrival-date").dateTime);
const journeyStartDate = new Date("2026-07-20T00:00:00-04:00").getTime();
const countdown = document.getElementById("countdown");
const daysElement = document.getElementById("days");
const hoursElement = document.getElementById("hours");
const minutesElement = document.getElementById("minutes");
const secondsElement = document.getElementById("seconds");
const desktopJourneyLayout = window.matchMedia("(min-width: 901px)");
const journeyRoutes = {
    mobile: {
        path: document.querySelector(".mobile-route-base"),
        progressPath: document.getElementById("journey-progress-path"),
        plane: document.getElementById("journey-plane")
    },
    desktop: {
        path: document.querySelector(".desktop-route-base"),
        progressPath: document.getElementById("desktop-journey-progress-path"),
        plane: document.getElementById("desktop-journey-plane")
    }
};
const journeyPercent = document.getElementById("journey-percent");
const journeyDays = document.getElementById("journey-days");
const puertoRicoLocalTime = document.getElementById("puerto-rico-local-time");
const puertoRicoLocalDate = document.getElementById("puerto-rico-local-date");
const colombiaLocalTime = document.getElementById("colombia-local-time");
const colombiaLocalDate = document.getElementById("colombia-local-date");

const localClockFormats = {
    puertoRico: {
        time: new Intl.DateTimeFormat("es-PR", {
            timeZone: "America/Puerto_Rico",
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        }),
        date: new Intl.DateTimeFormat("es-PR", {
            timeZone: "America/Puerto_Rico",
            day: "2-digit",
            month: "short",
            year: "numeric"
        })
    },
    colombia: {
        time: new Intl.DateTimeFormat("es-CO", {
            timeZone: "America/Bogota",
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        }),
        date: new Intl.DateTimeFormat("es-CO", {
            timeZone: "America/Bogota",
            day: "2-digit",
            month: "short",
            year: "numeric"
        })
    }
};

function updateLocalClocks() {
    const now = new Date();

    function renderLocalClock(format, timeElement, dateElement) {
        const dateParts = Object.fromEntries(
            format.date.formatToParts(now)
                .filter((part) => ["day", "month", "year"].includes(part.type))
                .map((part) => [part.type, part.value.replace(".", "")])
        );

        timeElement.textContent = format.time.format(now);
        dateElement.textContent = `${dateParts.day} ${dateParts.month} ${dateParts.year}`;
        timeElement.dateTime = now.toISOString();
        dateElement.dateTime = now.toISOString();
    }

    renderLocalClock(localClockFormats.puertoRico, puertoRicoLocalTime, puertoRicoLocalDate);
    renderLocalClock(localClockFormats.colombia, colombiaLocalTime, colombiaLocalDate);
}

function updateJourney() {
    const now = Date.now();
    const totalJourney = targetDate - journeyStartDate;
    const progress = Math.min(1, Math.max(0, (now - journeyStartDate) / totalJourney));
    const progressValue = progress < 0.1
        ? (progress * 100).toFixed(1)
        : String(progress === 1 ? 100 : Math.min(99, Math.round(progress * 100)));

    const route = desktopJourneyLayout.matches ? journeyRoutes.desktop : journeyRoutes.mobile;
    if (route.length === undefined) {
        route.length = route.path.getTotalLength();
        route.progressPath.style.strokeDasharray = `${route.length} ${route.length}`;
    }

    const travelled = route.length * progress;
    const point = route.path.getPointAtLength(travelled);
    const previous = route.path.getPointAtLength(Math.max(0, travelled - 1));
    const next = route.path.getPointAtLength(Math.min(route.length, travelled + 1));
    const angle = Math.atan2(next.y - previous.y, next.x - previous.x) * 180 / Math.PI;
    route.progressPath.style.strokeDashoffset = String(route.length - travelled);
    // The airplane emoji points about 45° upward by default.
    route.plane.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle + 45})`);
    journeyPercent.textContent = `${progressValue}%`;
    journeyDays.textContent = String(Math.max(0, Math.floor((targetDate - now) / DAY)));
}

function updateCountdown() {
    const distance = targetDate - Date.now();
    if (distance <= 0) {
        clearInterval(countdownTimer);
        document.getElementById("countdown-title").hidden = true;
        countdown.hidden = true;
        document.getElementById("arrival-status").textContent = "Al fin juntos ❤️";
        updateJourney();
        return;
    }

    const remaining = Math.ceil(distance / SECOND) * SECOND;
    const days = Math.floor(remaining / DAY);
    const hours = Math.floor((remaining % DAY) / HOUR);
    const minutes = Math.floor((remaining % HOUR) / MINUTE);
    const seconds = Math.floor((remaining % MINUTE) / SECOND);

    daysElement.textContent = String(days).padStart(3, "0");
    hoursElement.textContent = String(hours).padStart(2, "0");
    minutesElement.textContent = String(minutes).padStart(2, "0");
    secondsElement.textContent = String(seconds).padStart(2, "0");
}

const countdownTimer = setInterval(updateCountdown, SECOND);
updateCountdown();
updateJourney();
updateLocalClocks();
setInterval(updateJourney, MINUTE);
setInterval(updateLocalClocks, 30 * SECOND);
desktopJourneyLayout.addEventListener?.("change", updateJourney);

const playlist = [
    {
        src: "./music/Coincidir.mp3",
        title: "Coincidir"
    },
    {
        src: "./music/Creo_en_ti.mp3",
        title: "Creo en ti"
    }
];

let currentTrack = 0;
const player = document.getElementById("player");
const musicPlayer = document.querySelector(".music-player");
const playBtn = document.getElementById("play-btn");
const collapsePlayerBtn = document.getElementById("collapse-player-btn");
const nowPlaying = document.getElementById("now-playing");
const playbackStatus = document.getElementById("music-playback-status");

function expandPlayer() {
    musicPlayer.classList.remove("is-compact");
}

function collapsePlayer() {
    musicPlayer.classList.add("is-compact");
    playBtn.focus({ preventScroll: true });
}

function syncPlayerState() {
    const isPlaying = !player.paused && !player.ended;
    playBtn.textContent = isPlaying ? "❚❚" : "▶";
    playBtn.setAttribute("aria-label", isPlaying ? "Pausar" : "Reproducir");
}

function loadTrack(index) {
    currentTrack = index;
    nowPlaying.textContent = playlist[index].title;
    playbackStatus.textContent = "";
}

async function playCurrentTrack() {
    playbackStatus.textContent = "";
    const trackUrl = new URL(playlist[currentTrack].src, document.baseURI).href;
    if (player.src !== trackUrl) {
        player.src = trackUrl;
    }

    try {
        await player.play();
    } catch (error) {
        if (error.name !== "AbortError" && player.src === trackUrl) {
            syncPlayerState();
            playbackStatus.textContent = "No se pudo reproducir.";
        }
    }
}

function changeTrack(direction, revealPlayer = true) {
    if (revealPlayer) {
        expandPlayer();
    }
    const nextTrack = (currentTrack + direction + playlist.length) % playlist.length;
    loadTrack(nextTrack);
    playCurrentTrack();
}

playBtn.addEventListener("click", () => {
    expandPlayer();
    if (player.paused || player.ended) {
        playCurrentTrack();
    } else {
        player.pause();
    }
});

document.getElementById("prev-btn").addEventListener("click", () => changeTrack(-1));
document.getElementById("next-btn").addEventListener("click", () => changeTrack(1));
collapsePlayerBtn.addEventListener("click", collapsePlayer);
player.addEventListener("play", () => {
    syncPlayerState();
    expandPlayer();
});
player.addEventListener("pause", syncPlayerState);
player.addEventListener("ended", () => changeTrack(1, false));
player.addEventListener("error", () => {
    syncPlayerState();
    playbackStatus.textContent = "No se pudo reproducir.";
});

loadTrack(0);
syncPlayerState();

const installNotice = document.getElementById("install-app-btn");
let deferredInstallPrompt = null;
function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function showInstallNotice() {
    if (!deferredInstallPrompt || isStandalone()) {
        return;
    }

    installNotice.hidden = false;
}

window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    window.setTimeout(showInstallNotice, 1200);
});

installNotice.addEventListener("click", async () => {
    if (!deferredInstallPrompt) {
        return;
    }

    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    installNotice.hidden = true;
    try {
        await promptEvent.prompt();
        await promptEvent.userChoice;
    } catch (error) {
        console.warn("No se pudo abrir la instalación.", error);
    }
});

window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installNotice.hidden = true;
});

window.matchMedia("(display-mode: standalone)").addEventListener?.("change", (event) => {
    if (event.matches) {
        deferredInstallPrompt = null;
        installNotice.hidden = true;
    }
});

const refugeSection = document.getElementById("refugio");
const refugeHome = document.getElementById("refuge-home");
const refugeResource = document.getElementById("refuge-resource");
const refugeResourceTitle = document.getElementById("refuge-resource-title");
const resourceRecognition = document.getElementById("resource-recognition");
const resourcePassage = document.getElementById("resource-passage");
const resourceScriptureLink = document.getElementById("resource-scripture-link");
const resourceQuote = document.getElementById("resource-quote");
const resourceQuoteCite = document.getElementById("resource-quote-cite");
const resourceContext = document.getElementById("resource-context");
const resourceTruth = document.getElementById("resource-truth");
const resourcePrayer = document.getElementById("resource-prayer");
const resourceSteps = document.getElementById("resource-steps");
const resourceCautionSection = document.getElementById("resource-caution-section");
const resourceCaution = document.getElementById("resource-caution");
const resourceDeeperList = document.getElementById("resource-deeper-list");
const offlineLinkStatus = document.createElement("p");
offlineLinkStatus.className = "offline-link-status";
offlineLinkStatus.setAttribute("role", "status");

refugeResource.addEventListener("click", (event) => {
    const link = event.target.closest(".scripture-link, .deeper-resource-link");
    if (!link) {
        return;
    }

    if (navigator.onLine) {
        offlineLinkStatus.remove();
        return;
    }

    event.preventDefault();
    offlineLinkStatus.textContent = "";
    link.after(offlineLinkStatus);
    offlineLinkStatus.textContent = "Conéctate a internet para abrir este enlace.";
});
window.addEventListener("online", () => offlineLinkStatus.remove());

function renderRefugeGuide(guide) {
    offlineLinkStatus.remove();
    refugeResourceTitle.textContent = guide.title;
    resourceRecognition.textContent = guide.recognition;
    resourcePassage.textContent = guide.passage;
    resourceScriptureLink.href = guide.scriptureUrl;
    resourceQuote.textContent = guide.quote;
    resourceQuoteCite.textContent = guide.quoteCite;
    resourceContext.textContent = guide.context;
    resourceTruth.textContent = guide.truth;
    resourcePrayer.textContent = guide.prayer;

    resourceSteps.replaceChildren(...guide.steps.map((step) => {
        const item = document.createElement("li");
        item.textContent = step;
        return item;
    }));

    resourceCautionSection.hidden = !guide.caution;
    resourceCaution.textContent = guide.caution || "";

    resourceDeeperList.replaceChildren(...guide.resources.map((resource) => {
        const card = document.createElement("article");
        card.className = "deeper-resource-card";

        const headingGroup = document.createElement("div");
        const kind = document.createElement("p");
        kind.className = "deeper-resource-kind";
        kind.textContent = resource.kind;
        const title = document.createElement("h4");
        title.textContent = resource.title;
        const source = document.createElement("p");
        source.className = "deeper-resource-source";
        source.textContent = resource.source;
        headingGroup.append(kind, title, source);

        const link = document.createElement("a");
        link.className = "deeper-resource-link";
        link.href = resource.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = resource.cta;

        const description = document.createElement("p");
        description.className = "deeper-resource-description";
        description.textContent = resource.description;

        card.append(headingGroup, link, description);
        return card;
    }));
}

let activeGuideKey = null;

function syncRefugeRoute({ moveFocus = false } = {}) {
    const hash = window.location.hash;
    const key = hash.match(/^#refugio\/([a-z]+)$/)?.[1];
    const previousKey = activeGuideKey;
    activeGuideKey = Object.prototype.hasOwnProperty.call(refugeGuides, key) ? key : null;
    const showingResource = activeGuideKey !== null;

    refugeHome.hidden = showingResource;
    refugeResource.hidden = !showingResource;
    refugeSection.setAttribute("aria-labelledby", showingResource ? refugeResourceTitle.id : "refuge-title");

    if (showingResource) {
        renderRefugeGuide(refugeGuides[activeGuideKey]);
        player.pause();
        refugeSection.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
            block: "start"
        });

        if (moveFocus) {
            refugeResourceTitle.focus({ preventScroll: true });
        }
    } else if (moveFocus && previousKey && hash === "#refugio") {
        refugeHome.querySelector(`a[href="#refugio/${previousKey}"]`)?.focus({ preventScroll: true });
    }
}

window.addEventListener("hashchange", () => syncRefugeRoute({ moveFocus: true }));
syncRefugeRoute();

if ("IntersectionObserver" in window) {
    const refugeObserver = new IntersectionObserver((entries) => {
        const refugeIsVisible = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.55);
        if (refugeIsVisible && !player.paused) {
            player.pause();
        }
    }, { threshold: [0.55] });

    refugeObserver.observe(refugeSection);
}

if ("serviceWorker" in navigator) {
    const download = document.getElementById("music-download");
    const downloadButton = document.getElementById("music-download-btn");
    const downloadStatus = document.getElementById("music-download-status");

    function musicCacheRequest(worker, type) {
        return new Promise((resolve) => {
            const channel = new MessageChannel();
            const timeout = window.setTimeout(() => finish(false),
                type === "CACHE_MUSIC" ? 120000 : 4000);

            function finish(ready) {
                window.clearTimeout(timeout);
                channel.port1.close();
                resolve(ready);
            }

            channel.port1.onmessage = (event) => finish(event.data?.ready === true);
            try {
                worker.postMessage({ type }, [channel.port2]);
            } catch {
                finish(false);
            }
        });
    }

    window.addEventListener("load", async () => {
        try {
            const registration = await navigator.serviceWorker.register("./service-worker.js", {
                updateViaCache: "none"
            });
            const readyRegistration = await navigator.serviceWorker.ready;

            downloadButton.addEventListener("click", async () => {
                downloadButton.disabled = true;
                downloadStatus.textContent = "Guardando…";
                const worker = registration.active ?? readyRegistration.active;
                const ready = await musicCacheRequest(worker, "CACHE_MUSIC");
                download.hidden = ready;
                downloadButton.disabled = false;
                downloadStatus.textContent = ready ? "" : "No se pudieron guardar. Inténtalo de nuevo.";
            });

            const saved = await musicCacheRequest(readyRegistration.active, "CHECK_MUSIC");
            download.hidden = saved;

            document.addEventListener("visibilitychange", () => {
                if (document.visibilityState === "visible") {
                    registration.update().catch(() => {});
                }
            });
        } catch (error) {
            console.warn("No se pudo activar el modo aplicación.", error);
        }
    });
}
