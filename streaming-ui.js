
(() => {
  "use strict";

  const API = "/api/tmdb";

  const COUNTRIES = [
    ["NG", "Nigeria"],
    ["US", "United States"],
    ["GB", "United Kingdom"],
    ["CA", "Canada"],
    ["AU", "Australia"],
    ["ZA", "South Africa"],
    ["IN", "India"],
    ["GH", "Ghana"],
    ["KE", "Kenya"],
    ["FR", "France"],
    ["DE", "Germany"],
    ["ES", "Spain"],
    ["IT", "Italy"],
    ["BR", "Brazil"],
    ["JP", "Japan"]
  ];

  function createSection() {
    if (document.getElementById("orvexStreamingSection")) return;

    const section = document.createElement("section");
    section.id = "orvexStreamingSection";

    section.innerHTML = `
      <style>
        #orvexStreamingSection {
          margin:30px 0;padding:18px;color:#fff;
          background:#101119;border:1px solid #292b38;
          border-radius:16px;
        }
        #orvexStreamingSection h2 {
          margin:0 0 8px;font-size:22px;
        }
        #orvexStreamingSection .stream-description {
          color:#aaa;font-size:13px;line-height:1.5;
          margin-bottom:16px;
        }
        #orvexStreamingSection .stream-search {
          display:flex;gap:8px;margin-bottom:12px;
          flex-wrap:wrap;
        }
        #orvexStreamingSection input,
        #orvexStreamingSection select {
          min-width:0;padding:12px;color:white;
          background:#1c1e29;border:1px solid #383b4b;
          border-radius:9px;
        }
        #orvexStreamingSection input {flex:1;}
        #orvexStreamingSection button {
          padding:11px 14px;color:white;background:#ed1745;
          border:0;border-radius:9px;font-weight:600;
          cursor:pointer;
        }
        #orvexStreamingSection button:disabled {opacity:.5;}
        #orvexStreamingSection .stream-grid {
          display:grid;
          grid-template-columns:repeat(auto-fill,minmax(135px,1fr));
          gap:14px;margin-top:18px;
        }
        #orvexStreamingSection .stream-card {
          overflow:hidden;background:#191b25;
          border:1px solid #2a2c38;border-radius:11px;
        }
        #orvexStreamingSection img.poster {
          width:100%;aspect-ratio:2/3;object-fit:cover;
          display:block;background:#252735;
        }
        #orvexStreamingSection .stream-card-content {padding:10px;}
        #orvexStreamingSection .stream-card h3 {
          font-size:13px;line-height:1.4;margin:0 0 7px;
        }
        #orvexStreamingSection .stream-card p {
          color:#aaa;font-size:11px;margin:0 0 10px;
        }
        #orvexStreamingSection .stream-status {
          color:#bbb;font-size:13px;margin:12px 0;
        }
        #orvexStreamingSection .provider-results {
          margin-top:12px;padding-top:10px;
          border-top:1px solid #333541;
        }
        #orvexStreamingSection .provider-group {margin:10px 0;}
        #orvexStreamingSection .provider-group strong {
          display:block;color:#ff7795;font-size:11px;
          margin-bottom:7px;
        }
        #orvexStreamingSection .provider-list {
          display:flex;flex-wrap:wrap;gap:8px;
        }
        #orvexStreamingSection .provider-item {
          display:flex;align-items:center;gap:5px;
          color:white;background:#292b38;border-radius:7px;
          padding:5px;font-size:10px;
        }
        #orvexStreamingSection .provider-item img {
          width:25px;height:25px;object-fit:cover;
          border-radius:5px;
        }
        #orvexStreamingSection .watch-link {
          display:block;margin-top:10px;color:#ff7898;
          font-size:12px;text-decoration:none;
        }
        #orvexStreamingSection .stream-note {
          margin-top:16px;color:#999;font-size:11px;
          line-height:1.5;
        }
        @media(max-width:420px) {
          #orvexStreamingSection .stream-grid {
            grid-template-columns:repeat(2,minmax(0,1fr));
          }
          #orvexStreamingSection input {flex-basis:100%;}
          #orvexStreamingSection select {flex:1;}
        }
      </style>

      <h2>Where to Watch</h2>

      <div class="stream-description">
        Search movies and TV shows and discover which streaming
        platforms offer them in your selected country.
      </div>

      <div class="stream-search">
        <input id="orvexStreamSearch" type="search"
          placeholder="Search a movie or TV show...">

        <select id="orvexStreamType">
          <option value="movie">Movies</option>
          <option value="tv">TV Series</option>
        </select>

        <select id="orvexStreamCountry" aria-label="Select country">
          ${COUNTRIES.map(([code, name]) =>
            `<option value="${code}" ${code === "NG" ? "selected" : ""}>${name}</option>`
          ).join("")}
        </select>

        <button id="orvexStreamSearchBtn">Search</button>
      </div>

      <div id="orvexStreamStatus" class="stream-status">
        Search for a movie or TV series.
      </div>

      <div id="orvexStreamGrid" class="stream-grid"></div>

      <div class="stream-note">
        Provider availability depends on your selected country and subscription.
        ORVEX MOVIES does not host protected streaming content.
        Always watch through the official provider.
      </div>
    `;

    const footer = document.querySelector("footer");
    const main = document.querySelector("main");

    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(section, footer);
    } else if (main) {
      main.appendChild(section);
    } else {
      document.body.appendChild(section);
    }

    document.getElementById("orvexStreamSearchBtn")
      .addEventListener("click", searchTitles);

    document.getElementById("orvexStreamSearch")
      .addEventListener("keydown", event => {
        if (event.key === "Enter") searchTitles();
      });
  }

  async function api(params) {
    const url = API + "?" + new URLSearchParams(params);
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(data.details || data.error || "TMDB request failed.");
    }

    return data;
  }

  function status(message) {
    document.getElementById("orvexStreamStatus").textContent = message;
  }

  function posterURL(path) {
    return path ? "https://image.tmdb.org/t/p/w342" + path : "";
  }

  function createCard(item, media) {
    const card = document.createElement("article");
    card.className = "stream-card";

    const image = document.createElement("img");
    image.className = "poster";
    image.loading = "lazy";
    image.alt = item.title || item.name || "Poster";
    image.src = posterURL(item.poster_path);
    image.onerror = () => image.style.display = "none";

    const content = document.createElement("div");
    content.className = "stream-card-content";

    const title = document.createElement("h3");
    title.textContent = item.title || item.name || "Untitled";

    const year = document.createElement("p");
    year.textContent =
      (item.release_date || item.first_air_date || "").slice(0, 4);

    const checkButton = document.createElement("button");
    checkButton.textContent = "Where to Watch";
    checkButton.type = "button";

    const results = document.createElement("div");
    results.className = "provider-results";

    checkButton.addEventListener("click", async () => {
      const region = document.getElementById("orvexStreamCountry").value;
      const countryName =
        COUNTRIES.find(country => country[0] === region)?.[1] || region;

      checkButton.disabled = true;
      results.textContent = "Checking availability in " + countryName + "...";

      try {
        const data = await api({
          type: "providers",
          media,
          id: String(item.id),
          region
        });

        const regionData = data.results && data.results[region];

        results.replaceChildren();

        if (!regionData) {
          results.textContent =
            "TMDB has no provider listings for this title in " +
            countryName + ".";
          return;
        }

        const groups = [
          ["flatrate", "Subscription"],
          ["free", "Free"],
          ["ads", "Free with ads"],
          ["rent", "Rent"],
          ["buy", "Buy"]
        ];

        let found = false;

        groups.forEach(([key, label]) => {
          const providers = regionData[key] || [];
          if (!providers.length) return;

          found = true;

          const group = document.createElement("div");
          group.className = "provider-group";

          const heading = document.createElement("strong");
          heading.textContent = label;

          const list = document.createElement("div");
          list.className = "provider-list";

          providers.forEach(provider => {
            const itemBox = document.createElement("div");
            itemBox.className = "provider-item";

            if (provider.logo_path) {
              const logo = document.createElement("img");
              logo.loading = "lazy";
              logo.alt = provider.provider_name;
              logo.src =
                "https://image.tmdb.org/t/p/w92" + provider.logo_path;
              itemBox.appendChild(logo);
            }

            const name = document.createElement("span");
            name.textContent = provider.provider_name;
            itemBox.appendChild(name);
            list.appendChild(itemBox);
          });

          group.append(heading, list);
          results.appendChild(group);
        });

        if (!found) {
          const message = document.createElement("p");
          message.textContent =
            "No subscription, free, rental or purchase providers were listed for " +
            countryName + ".";
          results.appendChild(message);
        }

        if (regionData.link) {
          const link = document.createElement("a");
          link.className = "watch-link";
          link.href = regionData.link;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Open official watch options ↗";
          results.appendChild(link);
        }

      } catch (error) {
        console.error("ORVEX streaming providers:", error);
        results.textContent = "Could not check providers. Please try again.";
      } finally {
        checkButton.disabled = false;
      }
    });

    content.append(title, year, checkButton, results);
    card.append(image, content);
    return card;
  }

  async function searchTitles() {
    const input = document.getElementById("orvexStreamSearch");
    const type = document.getElementById("orvexStreamType").value;
    const region = document.getElementById("orvexStreamCountry").value;
    const button = document.getElementById("orvexStreamSearchBtn");
    const grid = document.getElementById("orvexStreamGrid");

    const query = input.value.trim();

    if (!query) {
      status("Enter a movie or TV show name first.");
      return;
    }

    button.disabled = true;
    grid.replaceChildren();
    status("Searching TMDB...");

    try {
      const data = await api({
        type: "search",
        media: type,
        q: query,
        region
      });

      const results = (data.results || [])
        .filter(item => item.poster_path);

      if (!results.length) {
        status("No matching titles found. Try another search.");
        return;
      }

      results.slice(0, 12).forEach(item => {
        grid.appendChild(createCard(item, type));
      });

      status(
        results.length +
        " matching result(s). Select Where to Watch to check availability."
      );

    } catch (error) {
      console.error("ORVEX title search:", error);
      status("Search failed. Please try again.");
    } finally {
      button.disabled = false;
    }
  }

  function start() {
    createSection();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
            
