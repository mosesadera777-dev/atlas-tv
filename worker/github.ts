const ISSUER = "https://token.actions.githubusercontent.com";
const REPOSITORY = "mosesadera777-dev/atlas-tv";

const bytes = (part: string) => Uint8Array.from(atob(part.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const read = <T,>(part: string) => JSON.parse(new TextDecoder().decode(bytes(part))) as T;

/**
 * Whether a request comes from a workflow on the main branch of our repository. GitHub signs a short-lived token
 * that says so, which saves a password shared between GitHub and Cloudflare.
 */
export async function fromOurWorkflow(request: Request, audience: string): Promise<boolean> {
  try {
    const [head, body, signature] = (request.headers.get("Authorization") ?? "").replace(/^Bearer /, "").split(".");
    if (!head || !body || !signature) return false;
    const { alg, kid } = read<{ alg: string; kid: string }>(head);
    const claims = read<{ iss: string; aud: string; exp: number; repository: string; ref: string }>(body);
    const fits = alg === "RS256" && claims.iss === ISSUER && claims.aud === audience && claims.exp * 1000 > Date.now() && claims.repository === REPOSITORY && claims.ref === "refs/heads/main";
    if (!fits) return false;
    const res = await fetch(`${ISSUER}/.well-known/jwks`, { signal: AbortSignal.timeout(5000) });
    const { keys } = await res.json<{ keys: (JsonWebKey & { kid: string })[] }>();
    const jwk = keys.find((k) => k.kid === kid);
    if (!jwk) return false;
    const rsa = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e }, rsa, false, ["verify"]);
    return await crypto.subtle.verify(rsa, key, bytes(signature), new TextEncoder().encode(`${head}.${body}`));
  } catch {
    return false;
  }
}
