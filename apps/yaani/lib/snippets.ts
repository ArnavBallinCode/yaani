// Code that a website pastes. Shown in the docs and in the portal.
export const formSnippet = (siteKey: string) => `<form action="/apply" method="post">
  <div class="yaani" data-sitekey="${siteKey}"></div>
  <button type="submit" disabled>Agree</button>
</form>
<script src="https://yaani.angarkar.tech/v1.js" defer></script>`;

export const verifySnippet = `// Node.js · Call from your POST /apply handler
async function verified(formData) {
  const token = formData.get("yaani-response");
  const { YAANI_SECRET, DOC_ID, DOC_HASH } = process.env;
  if (!token || !YAANI_SECRET || !DOC_ID || !DOC_HASH) return false;

  try {
    const res = await fetch("https://yaani.angarkar.tech/api/v1/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: YAANI_SECRET, response: token }),
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return false;
    const result = await res.json();
    return result.success === true &&
      result.doc_id === DOC_ID && result.doc_hash === DOC_HASH;
  } catch {
    return false;
  }
}`;
