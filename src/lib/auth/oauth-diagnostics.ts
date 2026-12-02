/**
 * When Appwrite refuses to start an OAuth sign-in, the SDK only says "Invalid redirect" and drops
 * Appwrite's explanation. This repeats the same request, reads Appwrite's error and turns the
 * common causes into a concrete fix for the server log.
 */
export async function explainOAuthStartFailure(
  opts: { endpoint: string; projectId: string; apiKey: string; provider: string; success: string; failure: string },
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const url = new URL(`${opts.endpoint.replace(/\/$/, "")}/account/tokens/oauth2/${opts.provider}`);
  url.searchParams.set("success", opts.success);
  url.searchParams.set("failure", opts.failure);

  let status = 0;
  let message = "";
  try {
    const res = await fetchImpl(url, {
      headers: { "X-Appwrite-Project": opts.projectId, "X-Appwrite-Key": opts.apiKey },
      redirect: "manual",
    });
    status = res.status;
    if (status === 301 || status === 302) return "Appwrite accepted the request this time; the failure may have been temporary.";
    const text = await res.text();
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? text;
    } catch {
      message = text;
    }
  } catch (err) {
    return `Could not reach Appwrite at ${opts.endpoint}: ${(err as Error).message}`;
  }

  const host = (() => {
    try {
      return new URL(opts.success).hostname;
    } catch {
      return opts.success;
    }
  })();
  let fix = "";
  if (status === 400 && /host|success|failure|url/i.test(message))
    fix = `Fix: in Appwrite, add a Web platform with the hostname "${host}" (Overview → Platforms). It must match PUBLIC_APP_URL.`;
  else if (status === 412 || /disabled/i.test(message))
    fix = `Fix: enable the ${opts.provider} provider under Auth → Settings in Appwrite and save its client ID and secret.`;
  else if (status === 401 || status === 403) fix = "Fix: check APPWRITE_PROJECT_ID and the API key's scopes (sessions.write).";
  else if (status === 404) fix = "Fix: check APPWRITE_ENDPOINT; it should end in /v1.";

  return `Appwrite answered ${status}: ${message || "(no message)"}${fix ? `\n${fix}` : ""}`;
}
