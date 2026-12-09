(() => {
  const cards = [...document.querySelectorAll("[data-export-video]")];

  cards.forEach(card => {
    const video = card.querySelector("video");
    const play = card.querySelector(".export-play");
    const quality = card.querySelector("select");
    const error = card.querySelector(".export-video-error");
    let pendingSwitch;

    play.hidden = false;
    quality.closest("label").hidden = false;
    play.addEventListener("click", () => {
      video.play().catch(() => { error.hidden = false; });
    });
    video.addEventListener("playing", () => {
      error.hidden = true;
      play.hidden = true;
      cards.forEach(other => {
        if (other !== card) other.querySelector("video").pause();
      });
    });
    video.addEventListener("ended", () => { play.hidden = false; });
    video.addEventListener("error", () => {
      error.hidden = false;
      play.hidden = false;
    });

    quality.addEventListener("change", () => {
      const time = pendingSwitch?.time ?? video.currentTime;
      const resume = pendingSwitch?.resume ?? (!video.paused && !video.ended);
      pendingSwitch = { time, resume };
      error.hidden = true;
      video.onloadedmetadata = () => {
        video.onloadedmetadata = null;
        pendingSwitch = undefined;
        if (Number.isFinite(video.duration)) video.currentTime = Math.min(time, video.duration);
        if (resume) video.play().catch(() => { play.hidden = false; });
      };
      video.src = "./assets/export-tutorials/" + card.dataset.media + "-" + quality.value + ".mp4";
      video.load();
    });
  });

  const manualLink = document.querySelector("[data-manual-link]");
  if (manualLink && typeof SITE_CONFIG !== "undefined" && SITE_CONFIG.manualUrl) {
    manualLink.href = SITE_CONFIG.manualUrl;
  }
})();
