export {installRail} from "./rail";
export {installViewports} from "./viewports";
export {noteSearch} from "./workers";

import {installToolbar83} from "./toolbar83";
import {installIntro83} from "./intro83";

import {installPreview84} from "./preview84";
import {installMotion84} from "./motion84";

function start83() {
  installToolbar83();
  installIntro83();
  installPreview84();
  installMotion84();
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start83, {once:true});
} else {
  start83();
}
