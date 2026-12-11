import { readKulinnaAccount, readPairedKulinnaAccount, toolkitAppsForAccount, withKulinnaAccounts } from './accounts.mjs';
import { withManagedReferenceAI } from './managed-reference-ai.mjs';
import { toolkitReferenceWebSearch } from './generated/managed-reference-provider.mjs';
import { withLegacySessionReset } from './legacy-session-reset.mjs';
import { withComponentUpdates } from './component-updates.mjs';
import { withToolsSite } from './tools-site.mjs';
import { files } from './generated/assets.mjs';
import portalAssets from './generated/portal-assets.mjs';

// The existing service remains responsible for toolkit update feeds, releases, and the app itself.
const origin = {
  fetch(request, env) {
    return env.TOOLS_ORIGIN.fetch(request);
  },
};

const accounts = withManagedReferenceAI(withKulinnaAccounts(origin, { files }), {
  readBrowser:readKulinnaAccount, readPaired:readPairedKulinnaAccount, search:toolkitReferenceWebSearch,
  canUseReferences:account => toolkitAppsForAccount(account).includes("references"),
});
const legacy = withLegacySessionReset(origin);
async function accountEnabled(env) {
  if (!env.KT_ACCOUNTS) return false;
  return Boolean(env.KT_ACCOUNT_SIGNING_KEY) ||
    await env.KT_COMPONENTS?.get("account:password-login") === "enabled";
}
const portal = {
  async fetch(request, env, ctx) {
    if (await accountEnabled(env)) return accounts.fetch(request, env, ctx);
    const url = new URL(request.url);
    if ((request.method === "GET" || request.method === "HEAD") &&
        (url.pathname === "/konto" || url.pathname === "/konto/")) {
      return Response.redirect(new URL("/login", url), 302);
    }
    return legacy.fetch(request, env, ctx);
  },
};

export default withToolsSite(withComponentUpdates(portal), portalAssets, {
  loadRelease: (request, env) => origin.fetch(request, env),
});
