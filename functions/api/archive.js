
const IA_API = "https://archive.org";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300"
    }
  });
}

function isPublicDomainOrCC0(metadata = {}) {
  const license = String(metadata.licenseurl || "").toLowerCase();
  const rights = String(metadata.rights || "").toLowerCase();

  return (
    license.includes("creativecommons.org/publicdomain/mark") ||
    license.includes("creativecommons.org/publicdomain/zero") ||
    rights.includes("public domain") ||
    rights.includes("cc0")
  );
}

function getVideoFiles(files = []) {
  const allowedExtensions = [".mp4", ".m4v", ".webm", ".ogv"];

  return files
    .filter(file => {
      const name = String(file.name || "").toLowerCase();
      const format = String(file.format || "").toLowerCase();

      return (
        allowedExtensions.some(ext => name.endsWith(ext)) &&
        !name.includes("_thumb") &&
        !name.includes("sample")
      );
    })
    .map(file => ({
      name: file.name,
      format: file.format || "",
      size: file.size || "",
      url:
        IA_API +
        "/download/" +
        encodeURIComponent(file.identifier || "") +
        "/" +
        file.name
    }));
}

export async function onRequestGet({ request }) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get("action") || "search";

    if (action === "search") {
      const query = (url.searchParams.get("q") || "classic films").trim();

      if (!query || query.length > 100) {
        return json({ error: "Enter a search term of up to 100 characters." }, 400);
      }

      const searchURL = new URL(IA_API + "/advancedsearch.php");

      searchURL.searchParams.set(
        "q",
        "mediatype:movies AND " + query
      );

      searchURL.searchParams.set("output", "json");
      searchURL.searchParams.set("rows", "20");
      searchURL.searchParams.set("page", "1");

      [
        "identifier",
        "title",
        "year",
        "description",
        "creator",
        "licenseurl",
        "rights"
      ].forEach(field => {
        searchURL.searchParams.append("fl[]", field);
      });

      const response = await fetch(searchURL.toString(), {
        headers: { "User-Agent": "ORVEX-MOVIES/1.0" }
      });

      if (!response.ok) {
        return json({ error: "Internet Archive search is unavailable." }, 502);
      }

      const data = await response.json();

      const results = (data.response?.docs || []).map(item => ({
        identifier: item.identifier,
        title: item.title || "Untitled film",
        year: item.year || "",
        creator: item.creator || "",
        description: item.description || "",
        licenseurl: item.licenseurl || "",
        rights: item.rights || "",
        poster:
          IA_API +
          "/services/img/" +
          encodeURIComponent(item.identifier),
        detailsUrl:
          IA_API +
          "/details/" +
          encodeURIComponent(item.identifier)
      }));

      return json({
        success: true,
        total: data.response?.numFound || 0,
        results
      });
    }

    if (action === "details") {
      const identifier = url.searchParams.get("id") || "";

      if (!/^[a-zA-Z0-9._-]+$/.test(identifier)) {
        return json({ error: "Invalid film identifier." }, 400);
      }

      const response = await fetch(
        IA_API + "/metadata/" + encodeURIComponent(identifier),
        { headers: { "User-Agent": "ORVEX-MOVIES/1.0" } }
      );

      if (!response.ok) {
        return json({ error: "Could not retrieve film information." }, 502);
      }

      const data = await response.json();

      if (!data.metadata || data.error) {
        return json({ error: "Film not found." }, 404);
      }

      const metadata = data.metadata;
      const playbackAllowed = isPublicDomainOrCC0(metadata);

      const files = playbackAllowed
        ? (data.files || [])
            .filter(file => {
              const name = String(file.name || "").toLowerCase();
              return [".mp4", ".m4v", ".webm", ".ogv"]
                .some(ext => name.endsWith(ext));
            })
            .map(file => ({
              name: file.name,
              format: file.format || "",
              size: file.size || "",
              url:
                IA_API +
                "/download/" +
                encodeURIComponent(identifier) +
                "/" +
                file.name
            }))
        : [];

      return json({
        success: true,
        film: {
          identifier,
          title: metadata.title || "Untitled film",
          year: metadata.year || "",
          description: metadata.description || "",
          creator: metadata.creator || "",
          licenseurl: metadata.licenseurl || "",
          rights: metadata.rights || "",
          playbackAllowed,
          files,
          detailsUrl: IA_API + "/details/" + encodeURIComponent(identifier)
        }
      });
    }

    return json({ error: "Unknown action." }, 400);

  } catch (error) {
    return json({
      error: "Internet Archive request failed.",
      details: error.message
    }, 500);
  }
}
    
