function prefersMarkdown(accept: string) {
  let html = 0;
  let markdown = 0;
  for (const range of accept.toLowerCase().split(",")) {
    const [type, ...parameters] = range.split(";").map((part) => part.trim());
    const weight = parameters.find((parameter) => parameter.startsWith("q="));
    const quality = weight ? Number(weight.slice(2)) : 1;
    if (type === "text/markdown") {
      markdown = Math.max(markdown, quality);
    } else if (type === "text/html") {
      html = Math.max(html, quality);
    }
  }
  return markdown > 0 && markdown <= 1 && markdown >= html;
}

export function pageHeaders(
  method: string | undefined,
  pathname: string,
  accept = ""
): Record<string, string> {
  if (method !== "GET" && method !== "HEAD") {
    return {};
  }
  if (pathname === "/index.md") {
    return {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: '</>; rel="canonical"',
      Vary: "Accept",
    };
  }
  if (pathname !== "/" && pathname !== "/index.html") {
    return {};
  }
  if (prefersMarkdown(accept)) {
    return { Location: "/index.md", Vary: "Accept" };
  }
  return {
    Link: '</index.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain"',
    Vary: "Accept",
  };
}
