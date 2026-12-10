import { readKulinnaAccount, withKulinnaAccounts } from './accounts.mjs';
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

const accounts = withKulinnaAccounts(origin, { files });
const legacy = withLegacySessionReset(origin);
const accountEnabled = env => env.KT_ACCOUNTS && env.KT_ACCOUNT_SIGNING_KEY;
const portal = {
  fetch(request, env, ctx) {
    if (accountEnabled(env)) return accounts.fetch(request, env, ctx);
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
  accountPreviewState: async (request, env) => {
    if (!accountEnabled(env)) return 'unavailable';
    return await readKulinnaAccount(request, env) ? 'signed-in' : 'sign-in';
  },
});
