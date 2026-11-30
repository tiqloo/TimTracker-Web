// GitHub #73 / Epic #77: safe inline rendering of the TOTP QR code.
// Supabase returns the QR code as an SVG data URL. The CSP does not allow
// data: images, so the SVG is inlined — only if it is plain SVG markup.
// Depending on the auth-js version it is a data URL or raw SVG, with an
// XML declaration and a generator comment in front.
export function qrSvgMarkup(qrCode: string): string | null {
  let svg = qrCode;
  if (svg.startsWith("data:")) {
    const comma = svg.indexOf(",");
    if (!svg.startsWith("data:image/svg+xml") || comma < 0) return null;
    svg = svg.slice(comma + 1);
    try {
      svg = decodeURIComponent(svg);
    } catch {
      // Not URI-encoded — use as is.
    }
  }
  const start = svg.indexOf("<svg");
  if (start < 0) return null;
  svg = svg.slice(start);
  if (/<script|\son\w+\s*=|javascript:|<foreignObject/i.test(svg)) return null;
  return withViewBox(svg);
}

// Supabase's SVG has a fixed width/height but no viewBox. Without a
// viewBox, resizing the <svg> via CSS crops the drawing instead of
// scaling it — the cut-off QR code could not be scanned (reported
// 2026-11-30). Add the viewBox from the original size.
export function withViewBox(svg: string): string {
  const openTag = svg.match(/^<svg\b[^>]*>/i)?.[0];
  if (!openTag || /\sviewBox\s*=/i.test(openTag)) return svg;
  const width = openTag.match(/\swidth\s*=\s*"(\d+(?:\.\d+)?)"/i)?.[1];
  const height = openTag.match(/\sheight\s*=\s*"(\d+(?:\.\d+)?)"/i)?.[1];
  if (!width || !height) return svg;
  return svg.replace(openTag, openTag.replace(/^<svg\b/i, `<svg viewBox="0 0 ${width} ${height}"`));
}
