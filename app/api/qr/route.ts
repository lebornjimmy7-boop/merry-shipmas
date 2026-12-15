// Share QR code, generated live by Shelled's QR MCP
// (https://qrmcp.tools/mcp, no key — a Merry Shipmas Power-Up MCP).
// We call its create_qr tool over MCP streamable HTTP (JSON-RPC)
// and return the SVG it produces for the TrialCover URL.

const QR_MCP_URL = "https://qrmcp.tools/mcp";
const SHARE_URL = "https://merry-shipmas-ochre.vercel.app";

export async function GET() {
  try {
    const res = await fetch(QR_MCP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "create_qr",
          arguments: { text: SHARE_URL, shape: "rounded", dark: "#181818" },
        },
      }),
      // The QR for a fixed URL never changes; cache hard at the edge.
      next: { revalidate: 86400 },
    });
    if (!res.ok) throw new Error(`QR MCP HTTP ${res.status}`);
    const data = (await res.json()) as {
      result?: { content?: Array<{ type: string; text?: string }> };
    };
    const svg = data.result?.content?.find((c) => c.type === "text")?.text;
    if (!svg || !svg.startsWith("<svg")) throw new Error("QR MCP: no SVG");
    return new Response(svg, {
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch {
    return new Response("QR generation unavailable", { status: 502 });
  }
}
