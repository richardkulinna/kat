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

const site = withToolsSite(withComponentUpdates(portal), portalAssets, {
  loadRelease: (request, env) => origin.fetch(request, env),
});

// The unsigned 0.77 installer is pinned to the exact commit used by the
// Windows verification run 49089993504. Keep the executable on GitHub.
export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname === '/toolkit/updates/v0.77.0/Kulinna-Toolkit-0.77.0-Setup-win-x64.exe'
        && ['GET', 'HEAD'].includes(request.method)) {
      return Response.redirect('https://raw.githubusercontent.com/richardkulinna/kat/bf856e6f9728c90dab95074b9eeda9f78d56cbc6/release.exe', 302);
    }
    // Windows verification run 49091137763, SHA-256 c8dedf9fe523f94d552bd474e8531b67f3cedcac21c315ca04d654e828bb6a8b.
    if (new URL(request.url).pathname === '/toolkit/updates/v0.77.1/Kulinna-Toolkit-0.77.1-Setup-win-x64.exe'
        && ['GET', 'HEAD'].includes(request.method)) {
      return Response.redirect('https://raw.githubusercontent.com/richardkulinna/kat/56572dc11dc3206740093fa07adb3d3ad91b9a70/release.exe', 302);
    }
    // Windows verification run 49092999677, SHA-256 2ec445826de0c1629812f625398dcdfa1238b38150bb074ca2561a8d1bd7fb9e.
    if (new URL(request.url).pathname === '/toolkit/updates/v0.78.0/Kulinna-Toolkit-0.78.0-Setup-win-x64.exe'
        && ['GET', 'HEAD'].includes(request.method)) {
      return Response.redirect('https://raw.githubusercontent.com/richardkulinna/kat/f5b985fc8946db53016a52c8220eb9b038557a4c/release.exe', 302);
    }
    // Windows verification run 49095349261, SHA-256 cebe7435b9bf6a52b767cf6533e9c72e930a280e2fb815e4260206f87c651327.
    if (new URL(request.url).pathname === '/toolkit/updates/v0.79.0/Kulinna-Toolkit-0.79.0-Setup-win-x64.exe'
        && ['GET', 'HEAD'].includes(request.method)) {
      return Response.redirect('https://raw.githubusercontent.com/richardkulinna/kat/9f46037cb47a4f3f506ae242c479400a96da160c/release.exe', 302);
    }
    // Windows verification run 49103529404, SHA-256 10338ea606ab2d5fcd9edbec14c3ffc3dd3094a5163584b164eca52fd93bd9bf.
    if (new URL(request.url).pathname === '/toolkit/updates/v0.80.0/Kulinna-Toolkit-0.80.0-Setup-win-x64.exe'
        && ['GET', 'HEAD'].includes(request.method)) {
      return Response.redirect('https://raw.githubusercontent.com/richardkulinna/kat/abbc6837253eb0053d22372dd4ff53990c70242c/release.exe', 302);
    }
    // Windows verification run 49108992826, SHA-256 bf6c9252cf4c6f276451fd1a17b9a135b4bf5869ebdb815d8e737e709401f041.
    if (new URL(request.url).pathname === '/toolkit/updates/v0.81.0/Kulinna-Toolkit-0.81.0-Setup-win-x64.exe'
        && ['GET', 'HEAD'].includes(request.method)) {
      return Response.redirect('https://raw.githubusercontent.com/richardkulinna/kat/eb401318518d1df2d4e67d7d3eb0865c3345cbae/release.exe', 302);
    }
    // Windows verification run 49115033553, SHA-256 99d8af69ee4f745512cc79745721bd277a4d61665c3413cb7978fff78ccdf3a0.
    if (new URL(request.url).pathname === '/toolkit/updates/v0.82.0/Kulinna-Toolkit-0.82.0-Setup-win-x64.exe'
        && ['GET', 'HEAD'].includes(request.method)) {
      return Response.redirect('https://raw.githubusercontent.com/richardkulinna/kat/7955fa99b56ce7c618e1c514c62de6900d9e490b/release.exe', 302);
    }
    // Windows verification run 49117229181, SHA-256 210be5a798d35a7a66d38b1748485184849806b11879065a04b679d6213949e8.
    if (new URL(request.url).pathname === '/toolkit/updates/v0.83.0/Kulinna-Toolkit-0.83.0-Setup-win-x64.exe'
        && ['GET', 'HEAD'].includes(request.method)) {
      return Response.redirect('https://raw.githubusercontent.com/richardkulinna/kat/e3199f2d6e79fc2c85ee4b500d06a961079f06bd/release.exe', 302);
    }
    // Windows checks 49137119501, 49290349436 and 49481696517. Preserve both filenames.
    const setupPath = new URL(request.url).pathname;
    const builds = [
      ['0.84.0', 'b62f34271357e80b18f105bdd4b03e891ff8b9a8'],
      ['0.85.0', 'c4e83cd5a4dbc4f68343f1731dd3ea3528fb74a4'],
      ['0.86.0', 'fcea5b4edfdb36df96a20248b8005ab648df8fef'],
      // 49733324424 · Windows setup, 0.86 component upgrade and restore.
      ['0.88.0', '5b2c148d0eca8d48a6aff17917697a492f402908'],
      ['0.89.0', 'a2153fb21a28b2356c6ecc496e5ab3323ca7b33f'],
      ['0.89.1', 'bbb66e248257132bbb4037b4e1f396b4acbf8742', 'b7829d03fe4a7390bc04791b1f29717758c5a363d16557610e7c0fa7c5672102'],
      ['0.90.0', 'fa949527b07c7120331a38e282c7d32b0606ad55', 'f41c3dbb4fb1f878d4328e9207606fd5ff66519d4b097a46583cce3fe6db988b'],
      ['0.91.0', '2a1b31712409b3ebde58a15d5f901daa82a4584b', '849423bd8a2730e00c76787be3b474df288184d1b451b5cc060c78ab47b83fa8'],
      ['0.92.0', '3d3b043a1ea81307463b5369575ac9c4eaaae32e', '2f3efe910b62dc8daac6fc7d45d7518f5bbe91e0043d96ec2ea42e456463546e'],
      ['0.93.0', '48ba94143371cb4e10287b41d6fc76440a481a70', 'b768857140855e07c4e87e68d906ea00689c0972eeffc022b19420a26e4538fc'],
      ['0.94.0', '1af83bb785618598e26e4716b027777ceadadd89', '85a174d44d3a66330aba7526643590768d21416d4bb194e2a5e7587d1caac726'],
      ['0.95.0', '5639b4889a3318ba6feefa3c4b427265cccfd0b3', '4b78527ee6a750e108914092039ace90e205d8c6e8b5494462236feced765d86'],
      ['0.96.0', 'fb64cb4dbcea417de82ba0a97f1e20e4b62aa8af', 'fce7084e4bda38fb909be26bdbd9ef84a9d8714a7a3de95c96ddc4b33a45e463'],
      ['0.97.0', '5c0af3ed689b20d8730576fbab4c6a7d6aa204d8', '9b9719c0ccda49a6bcc3c60896288a3afdf688e5379186566fe707c3d89df1ba'],
      ['0.98.0', '7693733cef2ca5bead82c06a43bddbbed3ed9050', '16987b5bd2ac08748d42a2a168186d7ec88db479455729a9a49e357ff67f2161'],
      ['0.99.0', '8a8dd4d3ad9a4c30903c41859f58c0408e67d18e', '24d8017f3d2d463b3d8f1233e37c560a0c191dacb82b1123052193bc37341483'],
      ['0.101.0', '7395b594ba7e881f01cf0ea0c4fef749a13d1ead', 'f257be80fcf48f0629493c62cec64b2760c66a26139da86cc44f4cfc1ce583bf'],
      ['0.102.0', '843ca82851dd3c8fa4c5700fde8802d3bf692a82', '2251ac4fdd6f71d4f8f46219b20772455c564a44569a75640509497102700615'],
      ['0.103.0', '58364f2480dffedd395557855ff7123ffe823d55', 'd9660567f4daadc06eb251c21a176c2138a657e8bae0432efa4cd69ec4cdbd9e'],
      ['0.104.0', '95d2398fdb0b3e1de958086ddb85822c6b5fd4d7', 'ddea59383f53f994943c3db23328f51401f7700c1cb3b029bbbe12b94ec5355e'],
      ['0.105.0', '47f4029f64c0ac74d1b8086fccbbb3aed6019e35', '7d2b01bae13b202bf4f06b76ccd6bdf935f87d1971cf534e07b3729eab82db82'],
      ['0.106.0', '15171d30a2eb7df3ac4398a0fee255187dba6e45', '2a5a0ee311c091a046f27196ccf9c2d063239ac9ce50b5182d55a6b5d4e95173'],
      ['0.107.0', 'ab4b247ed70a1bf09005824edac41b9f5cdddd06', '046871a69be546f2cef0501715a34e1a3db14fc30e14aaf7fd004d45058a17c2'],
      ['0.108.0', 'a9ff61b4744d508944570b465089ced4a7db924e', 'b8cba4a4922a443b507f3a24e09aa0e03ef69f6377f927ecb1060ce3cbe3bdf7'],
      ['0.109.0', 'e5b6bee9f451f7e41ddb01a502d4e809381d8c9f', 'ff3c135d87c8809e5750e810786cf48d504516ee532a14e409583f0b0c96bf75'],
      ['0.110.0', 'a1fbbeea4720fb29752849eb47db283f44c709b5', '8228d9bc76cb73a9868a666603b63ca316441d3179cf3a5bc3c9be2c06399f6d'],
      ['0.111.0', 'ce10b2ebb448e8f5549aafafd0d5f5484b737633', '6ed67a6f54e9e7c9d1f1f79bdc12c7a84f2d8317aeebf6cf01182561091488b5'],
      ['0.112.0', 'ad8f19e31fe34965e4ae381f436b6f0b6357df56', '553249d90c894a53f20204f9b8ae39e57a92152510b355504519b517f360eb59'],
      ['0.113.0', 'f505fbdc8aa654febc0ce0a17f27f94e3e90de1b', 'd4d1c67e40f9ad659267ebf2edd2b31507e5dac3d7bc2fb1dba81f9ab200a36e'],
      ['0.114.0', 'e9885b04984e8022ead2a8af7326f29eca37131e', '499a532386f76e77f3f2c48524d956569b53aec96fbf44830ac41080bc8768ac'],
      ['0.115.0', 'e8e4bdbbe8ae1ea1eb83d159b097d0b55a8b05d4', 'ee1246e6707db22e6de95896722f4bf5e5657714f23e39b72f75ba761e69a2fb'],
      ['0.116.0', 'ecbf4a236a055b406ae8ff44277045ba19df298f', '764dc50fe7f42ff4c6e3179be937e5eef0927102e89177f338b651b2050bb53e'],
      ['0.117.0', '0035436b3e9c880964bd50938a23157d7decb835', '3fda32d2ecb8aaadec5704e860bdbee4b5d43c4c0f9bc6992fa7c6804bda14ee'],
      ['0.118.0', 'ea55452b469a92658c631bc91106373eb5e731ba', '07252c389759ee6543c81784579534ca5690c3932e54a121d4958a0d5633e3c6'],
      ['0.119.0', '6178835d9f73cebb0644bcf1a50f3d5a3d2e2927', 'c9b1fb1b53895ecdabe8cfcb4bf07a6fc24928720b91fc646eb888595dbeee8a'],
      ['0.120.0', 'c4f7445852a0e4ccf9433827c2fd80c468541dc6', 'efc1a646c93c59861d144480fc65afd09cb83c3c0cfaa7b4c4817ee6a434b07f'],
      ['0.121.0', 'd4ff93252568042f62edbc9b7b98ae3c8c8c29ff', '5b99eb5d4939d01cd87195c59cde9451d6efb2ecfd078a964db30129ade14603'],
      ['0.122.0', '7e8d75981cb972ca11131e00399b678ca5a0d0dd', 'c848854a6120e5ade2d82318511a33776dd08e6d884b8e7fc1bfba83c3268ad0'],
      ['0.123.0', '8cf89a4576e8dcaeaa55135513fa21471c5d421c', 'd70aa4dd681ac468757cb33639704ef0d261e92b29edcf5666031502363ed450'],
      ['0.124.0', '33d8b8dbf980a7514bdc8c15cac0fa33c9e6d382', '65b3579f4575fd65909d4575e382370865cc728211666df359613b38c8f4c60b'],
      ['0.125.0', '8cf835ba40b055305b4fd125296a62bd26b69bdb', 'ac910b8a533bd07de0bd5948422f5edbc064d849c1d188490afa4f061870e292'],
      ['0.126.0', 'f7bc0f89748282f6f19ca2f963a000e2a6a30a3d', '79967557aceda5caed7406ea924aa5f8d9fd92a8b13de6a4c64dc8a2d656d261'],
      ['0.127.0', '86ad24f02ba2805b9cd5afca929705e211e41d0a', '6f7a70bb7684070d43b7703693bb53e8716807e9a819c92ae7fb794c14d1c9bd'],
      ['0.128.0', 'edf6fa5d9b5768c519a6f00a49c263e6fcc9ffe4', '3b6fc028e043e21fa4f2d5f5ff7272a499c729604743189282b83a720eab5627'],
      ['0.129.0', '59d788f09ce6d10bb7e77cc2fac3641036a2e07a', '940bc8ed709d9240847369725d6890a9d72ca2217cdff453632d423eff22c30a'],
      ['0.129.1', '6bdfa5caa790e24f8dd3109697bd23926230b40c', '5815b4568939ffde2372ce8050cfc538901d3af7d737afb6b13ddb43aa50d1ce'],
      ['0.130.0', '90eada7a5120b675f57e224ff7af7bf278b8ef02', '521401e4f19e6cb6551b4cd08a4c8e59425503419d03f8ddc9826b7cac456e4d'],
      ['0.131.0', '6cd4f56f690427f140dd3ebc6477565cb530a453', '06ac36b64062c3996c48b7fc68bf9d2596238ed8da8ad5a8e35af7e71d433801']
    ];
    const build = builds.find(([version]) =>
      setupPath === `/toolkit/updates/v${version}/Kulinna%20Toolkit%20Setup.exe` ||
      setupPath === `/toolkit/updates/v${version}/Kulinna-Toolkit-${version}-Setup-win-x64.exe`);
    if (build && ['GET', 'HEAD'].includes(request.method)) {
      const tag116 = build[2] ? '"'+build[2]+'"' : null;
      const resume116 = request.headers.get('If-Range');
      const file = await fetch(`https://raw.githubusercontent.com/richardkulinna/kat/${build[1]}/release.exe`, {
        method:request.method, redirect:'manual',
        headers:request.headers.has('Range') && (resume116===null || resume116===tag116) ? {Range:request.headers.get('Range')} : {}
      });
      if (!file.ok) return new Response(null,{status:file.status});
      const headers = new Headers({
        'Content-Disposition':'attachment; filename="Kulinna Toolkit Setup.exe"',
        'Content-Type':'application/octet-stream',
        'Cache-Control':'public, max-age=3600',
        'X-Content-Type-Options':'nosniff'
      });
      if (build[0] === '0.88.0' || build[0] === '0.89.0' || build[2]) {
        // The WebView uses a local origin. Only the public installer is shared.
        headers.set('Access-Control-Allow-Origin','*');
        headers.set('Access-Control-Expose-Headers','X-Toolkit-SHA256');
        headers.set('X-Toolkit-SHA256',build[2] ?? (build[0] === '0.89.0' ? '38f6323c9e9256ee991550607f49cf8bf21ac1e2e3097d9a135ef35593ccedb7' : '1dfbe76b9efaa8fde9081f8e7c05a48073e9c20177215eb412e96891b09a9701'));
      }
      for(const field of ['Content-Range','Accept-Ranges','ETag','Content-Length'])
        if(file.headers.has(field)) headers.set(field,file.headers.get(field));
      if(tag116)headers.set('ETag',tag116);
      return new Response(file.body,{status:file.status,headers});
    }
    return site.fetch(request, env, ctx);
  },
};
