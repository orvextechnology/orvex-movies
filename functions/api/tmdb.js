
const TMDB_BASE = "https://api.themoviedb.org/3";

export async function onRequestGet({ request, env }) {
  try {
    const token = env.TMDB_ACCESS_TOKEN;

    if (!token) {
      return json({ error: "TMDB access token is not configured." }, 500);
    }

    const url = new URL(request.url);

    const type = url.searchParams.get("type") || "trending";
    const media = url.searchParams.get("media") || "movie";
    const window = url.searchParams.get("window") || "week";
    const region = url.searchParams.get("region") || "NG";
    const id = url.searchParams.get("id");
    const query = url.searchParams.get("q");

    const allowedMedia = ["movie", "tv"];

    if (!allowedMedia.includes(media)) {
      return json({ error: "Invalid media type." }, 400);
    }

    let endpoint = "";

    if (type === "trending") {
      if (!["day", "week"].includes(window)) {
        return json({ error: "Invalid trending window." }, 400);
      }

      endpoint = `/trending/${media}/${window}`;
    }

    else if (type === "popular") {
      endpoint = `/${media}/popular`;
    }

    else if (type === "latest") {
      endpoint = media === "movie"
        ? "/movie/now_playing"
        : "/tv/airing_today";
    }

    else if (type === "top_rated") {
      endpoint = `/${media}/top_rated`;
    }

    else if (type === "search") {
      if (!query || query.length > 150) {
        return json({ error: "Enter a valid search query." }, 400);
      }

      endpoint = `/search/${media}`;
    }

    else if (type === "providers") {
      if (!id || !/^\d+$/.test(id)) {
        return json({ error: "A valid movie or TV ID is required." }, 400);
      }

      endpoint = `/${media}/${id}/watch/providers`;
    }

    else if (type === "details") {
      if (!id || !/^\d+$/.test(id)) {
        return json({ error: "A valid movie or TV ID is required." }, 400);
      }

      endpoint = `/${media}/${id}`;
    }

    else {
      return json({ error: "Unsupported TMDB request." }, 400);
    }

    const apiURL = new URL(TMDB_BASE + endpoint);

    apiURL.searchParams.set("language", "en-US");

    if (type === "providers") {
      apiURL.searchParams.set("watch_region", region);
    } else {
      apiURL.searchParams.set("region", region);
    }

    if (type === "search") {
      apiURL.searchParams.set("query", query);
      apiURL.searchParams.set("include_adult", "false");
    }

    const response = await fetch(apiURL.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      },
      cf: {
        cacheTtl: 300,
        cacheEverything: true
      }
    });

    const data = await response.json();

    if (!response.ok) {
      return json({
        error: "TMDB request failed.",
        details: data.status_message || "Unknown API error."
      }, response.status);
    }

    return json(data, 200, {
      "Cache-Control": "public, max-age=300"
    });

  } catch (error) {
    return json({
      error: "Unable to connect to TMDB.",
      details: error.message
    }, 500);
  }
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
  }
