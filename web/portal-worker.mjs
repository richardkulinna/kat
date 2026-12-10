import { withKulinnaAccounts } from './accounts.mjs';
import { withToolsSite } from './tools-site.mjs';
import { files } from './generated/assets.mjs';
import portalAssets from './generated/portal-assets.mjs';

// The existing service remains responsible for toolkit update feeds, releases, and the app itself.
const origin = {
  fetch(request, env) {
    return env.TOOLS_ORIGIN.fetch(request);
  },
};

export default withToolsSite(withKulinnaAccounts(origin, { files }), portalAssets, {
  loadRelease: (request, env) => origin.fetch(request, env),
});
