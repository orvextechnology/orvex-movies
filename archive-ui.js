
(() => {
  "use strict";

  const API = "/api/archive";
  let currentItems = [];
  let currentQuery = "public domain";
  let searchTimer = null;

  function createArchiveSection() {
    if (document.getElementById("orvexArchiveSection")) return;

    const section = document.createElement("section");
    section.id = "orvexArchiveSection";

    section.innerHTML = `
      <style>
        #orvexArchiveSection {
          margin: 30px 0;
          padding: 18px;
          color: #fff;
          background: #101119;
          border: 1px solid #292b38;
          border-radius: 16px;
        }
        #orvexArchiveSection h2 {
          margin: 0 0 8px;
          font-size: 22px;
        }
        #orvexArchiveSection .archive-description {
          color: #aaa;
          font-size: 13px;
          line-height: 1.5;
          margin-bottom: 16px;
        }
        #orvexArchiveSection .archive-search {
          display: flex;
          gap: 8px;
          margin-bottom: 18px;
        }
        #orvexArchiveSection input {
          min-width: 0;
          flex: 1;
          padding: 12px;
          color: white;
          background: #1c1e29;
          border: 1px solid #383b4b;
          border-radius: 9px;
          outline: none;
        }
        #orvexArchiveSection button {
          padding: 11px 14px;
          color: white;
          background: #ed1745;
          border: 0;
          border-radius: 9px;
          font-weight: 600;
          cursor: pointer;
        }
        #orvexArchiveSection button:disabled {
          opacity: .5;
          cursor: wait;
        }
        #orvexArchiveSection .archive-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill,minmax(135px,1fr));
          gap: 14px;
        }
        #orvexArchiveSection .archive-card {
          min-width: 0;
          overflow: hidden;
          background: #191b25;
          border: 1px solid #2a2c38;
          border-radius: 11px;
        }
        #orvexArchiveSection .archive-card img {
          display: block;
          width: 100%;
          aspect-ratio: 2/3;
          object-fit: cover;
          background: #252735;
        }
        #orvexArchiveSection .archive-card-content {
          padding: 10px;
        }
        #orvexArchiveSection .archive-card h3 {
          margin: 0 0 7px;
          font-size: 13px;
          line-height: 1.4;
        }
        #orvexArchiveSection .archive-card p {
          margin: 0 0 9px;
          color: #aaa;
          font-size: 11px;
        }
        #orvexArchiveSection .archive-status {
          color: #bbb;
          font-size: 13px;
          margin: 12px 0;
        }
        #orvexArchiveSection .archive-note {
          margin-top: 16px;
          color: #999;
          font-size: 11px;
          line-height: 1.5;
        }
        #orvexArchivePlayer {
          position: fixed;
          inset: 0;
          z-index: 999999;
          display: none;
          align-items: center;
          justify-content: center;
          padding: 15px;
          background: rgba(0,0,0,.94);
        }
        #orvexArchivePlayer.active {
          display: flex;
        }
        #orvexArchivePlayer .archive-player-box {
          width: 100%;
          max-width: 900px;
          background: #11131c;
          border-radius: 12px;
          overflow: hidden;
        }
        #orvexArchivePlayer video {
          display: block;
          width: 100%;
          max-height: 75vh;
          background: #000;
        }
        #orvexArchivePlayer .archive-player-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 12px;
          color: white;
        }
        #orvexArchivePlayer .archive-player-header strong {
          font-size: 14px;
        }
        #orvexArchivePlayer .archive-close {
          background: #ed1745;
          color: white;
          border: 0;
          border-radius: 8px;
          padding: 9px 13px;
          cursor: pointer;
        }
        @media(max-width:420px) {
          #orvexArchiveSection .archive-grid {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }
        }
      </style>

      <h2>Free Classics & Public-Domain Movies</h2>
      <div class="archive-description">
        Discover films hosted by the Internet Archive. Availability and reuse
        rights vary by title.
      </div>

      <div class="archive-search">
        <input id="orvexArchiveSearch"
          type="search"
          placeholder="Search movies..."
          value="public domain">
        <button id="orvexArchiveSearchBtn">Search</button>
      </div>

      <div id="orvexArchiveStatus" class="archive-status">
        Loading movies...
      </div>

      <div id="orvexArchiveGrid" class="archive-grid"></div>

      <div class="archive-note">
        Playback is limited to files marked Public Domain or CC0 by the
        source metadata. Always check the individual item's rights information.
        Content is hosted by the Internet Archive, not ORVEX MOVIES.
      </div>
    `;

    const player = document.createElement("div");
    player.id = "orvexArchivePlayer";
    player.innerHTML = `
      <div class="archive-player-box">
        <div class="archive-player-header">
          <strong id="orvexArchivePlayerTitle">Now playing</strong>
          <button class="archive-close" id="orvexArchiveClose">Close</button>
        </div>
        <video id="orvexArchiveVideo" controls playsinline></video>
      </div>
    `;

    const main = document.querySelector("main");
    const footer = document.querySelector("footer");

    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(section, footer);
    } else if (main) {
      main.appendChild(section);
    } else {
      document.body.appendChild(section);
    }

    document.body.appendChild(player);

    document.getElementById("orvexArchiveSearchBtn")
      .addEventListener("click", searchMovies);

    document.getElementById("orvexArchiveSearch")
      .addEventListener("keydown", event => {
        if (event.key === "Enter") searchMovies();
      });

    document.getElementById("orvexArchiveClose")
      .addEventListener("click", closePlayer);

    player.addEventListener("click", event => {
      if (event.target === player) closePlayer();
    });
  }

  function setStatus(message) {
    const status = document.getElementById("orvexArchiveStatus");
    if (status) status.textContent = message;
  }

  async function apiRequest(params) {
    const url = API + "?" + new URLSearchParams(params).toString();
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Archive request failed: " + response.status);
    }

    const data = await response.json();

    if (data.success === false) {
      throw new Error(data.error || "Archive request failed.");
    }

    return data;
  }

  function isEligible(details) {
    if (!details || details.playbackAllowed !== true) return false;

    const rights = String(details.rights || "").toLowerCase();
    const license = String(details.licenseurl || "").toLowerCase();

    return (
      rights.includes("public domain") ||
      license.includes("publicdomain") ||
      license.includes("creativecommons.org/publicdomain/zero") ||
      license.includes("creativecommons.org/publicdomain/mark")
    );
  }

  function getPlayableFile(details) {
    const files = Array.isArray(details.files) ? details.files : [];

    const playable = files.filter(file => {
      const name = String(file.name || file.filename || "").toLowerCase();
      const format = String(file.format || "").toLowerCase();

      return (
        /\.(mp4|m4v|webm|ogv)$/i.test(name) ||
        ["mpeg4", "h.264", "webm", "ogg video"].includes(format)
      );
    });

    const preferred = playable.find(file =>
      /\.(mp4|m4v)$/i.test(String(file.name || file.filename || ""))
    );

    return preferred || playable[0] || null;
  }

  function getFileURL(file, identifier) {
    if (file.url) return file.url;

    const filename = file.name || file.filename;
    if (!filename || !identifier) return "";

    return "https://archive.org/download/" +
      encodeURIComponent(identifier) + "/" +
      filename.split("/").map(encodeURIComponent).join("/");
  }

  function createMovieCard(item, details) {
    const card = document.createElement("article");
    card.className = "archive-card";

    const image = document.createElement("img");
    image.loading = "lazy";
    image.alt = item.title || "Movie poster";
    image.src = item.poster || "";

    image.onerror = () => {
      image.style.display = "none";
    };

    const content = document.createElement("div");
    content.className = "archive-card-content";

    const title = document.createElement("h3");
    title.textContent = item.title || "Untitled movie";

    const info = document.createElement("p");
    info.textContent = [
      item.year || "",
      details.rights || "Rights information available"
    ].filter(Boolean).join(" • ");

    const playButton = document.createElement("button");
    playButton.type = "button";
    playButton.textContent = "▶ Play movie";

    playButton.addEventListener("click", () => {
      const file = getPlayableFile(details);
      const url = file && getFileURL(file, item.identifier);

      if (!url) {
        alert("No supported video file was found for this title.");
        return;
      }

      openPlayer(url, item.title || "ORVEX MOVIES");
    });

    const detailsLink = document.createElement("a");
    detailsLink.href = item.detailsUrl ||
      "https://archive.org/details/" + encodeURIComponent(item.identifier);
    detailsLink.target = "_blank";
    detailsLink.rel = "noopener noreferrer";
    detailsLink.textContent = "View source";
    detailsLink.style.cssText =
      "display:block;margin-top:10px;color:#ff6b8b;font-size:12px;";

    content.append(title, info, playButton, detailsLink);
    card.append(image, content);

    return card;
  }

  function openPlayer(url, title) {
    const player = document.getElementById("orvexArchivePlayer");
    const video = document.getElementById("orvexArchiveVideo");
    const heading = document.getElementById("orvexArchivePlayerTitle");

    heading.textContent = title;
    video.pause();
    video.removeAttribute("src");
    video.load();

    video.src = url;
    player.classList.add("active");

    video.play().catch(() => {
      // The user can press Play if the browser blocks autoplay.
    });
  }

  function closePlayer() {
    const player = document.getElementById("orvexArchivePlayer");
    const video = document.getElementById("orvexArchiveVideo");

    video.pause();
    video.removeAttribute("src");
    video.load();
    player.classList.remove("active");
  }

  async function searchMovies() {
    const input = document.getElementById("orvexArchiveSearch");
    const button = document.getElementById("orvexArchiveSearchBtn");
    const grid = document.getElementById("orvexArchiveGrid");

    currentQuery = input.value.trim() || "public domain";
    button.disabled = true;
    grid.replaceChildren();
    setStatus("Searching the Internet Archive...");

    try {
      const results = await apiRequest({
        action: "search",
        q: currentQuery
      });

      const items = Array.isArray(results.results) ? results.results : [];

      if (!items.length) {
        setStatus("No movies found. Try another search.");
        return;
      }

      setStatus("Checking available videos and rights information...");

      const candidates = items.slice(0, 10);

      const checked = await Promise.all(
        candidates.map(async item => {
          try {
            const details = await apiRequest({
              action: "details",
              id: item.identifier
            });

                        const film = details.film || details;

            if (!isEligible(film)) return null;

            const file = getPlayableFile(film);
            if (!file || !getFileURL(file, item.identifier)) return null;

            return { item, details: film };
          } catch (error) {
            return null;
          }
        })
      );

      currentItems = checked.filter(Boolean);
      grid.replaceChildren();

      currentItems.forEach(entry => {
        grid.appendChild(createMovieCard(entry.item, entry.details));
      });

      setStatus(
        currentItems.length
          ? currentItems.length + " eligible movie(s) with playable files found."
          : "No titles with supported video files and qualifying rights metadata were found. Try another search."
      );

    } catch (error) {
      console.error("ORVEX Archive:", error);
      setStatus("Could not load movies. Please try again.");
    } finally {
      button.disabled = false;
    }
  }

  function start() {
    createArchiveSection();
    searchMovies();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
                            
