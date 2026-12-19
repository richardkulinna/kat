;(() => {
  function occasion(date) {
    const y=date.getFullYear(),m=date.getMonth()+1,d=date.getDate(),day=m*100+d;
    if(day>=1231||day<=103)return "firework";
    if(day>=1201&&day<=1226)return "snow";
    if(day>=1025&&day<=1031)return "web";
    if(day===214)return "heart";
    if(day===422)return "earth";
    if(day===621)return "sun";
    if(day===923)return "leaf";
    // Gregorian Easter. Compare calendar days independently of DST.
    const a=y%19,b=Math.floor(y/100),c=y%100,
      h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,
      l=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7,
      e=h+l-7*Math.floor((a+11*h+22*l)/451)+114;
    const distance=(Date.UTC(y,m-1,d)-Date.UTC(y,Math.floor(e/31)-1,e%31+1))/86400000;
    return distance>=-2&&distance<=1?"egg":"";
  }
  const paths={
    snow:"M12 2V22M3 7L21 17M3 17L21 7M9 5L12 8L15 5M9 19L12 16L15 19M4 11L7 9L7 5M17 19V15L20 13M4 13L7 15V19M17 5V9L20 11",
    web:"M2 2H22M2 2V22M2 2L17 17M2 2L21 10M2 2L10 21M2 11Q10 10 11 2M2 19Q17 17 19 2",
    egg:"M12 2C7 2 4 12 4 15A8 7 0 0 0 20 15C20 12 17 2 12 2ZM5 11L9 14L12 11L15 14L19 11M6 17H18",
    firework:"M12 2V7M12 17V22M2 12H7M17 12H22M4 4L9 9M15 15L20 20M4 20L9 15M15 9L20 4",
    heart:"M12 21L3 12C-1 5 7 0 12 7C17 0 25 5 21 12Z",
    earth:"M2 12A10 10 0 1 0 22 12A10 10 0 1 0 2 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2",
    sun:"M7 12A5 5 0 1 0 17 12A5 5 0 1 0 7 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5",
    leaf:"M5 19Q0 6 21 3Q19 23 5 19ZM3 21L15 10"
  };
  function update(){
    const now=new Date(),key=occasion(now);
    const logo=document.querySelector("#at-rail .at-logo");
    if(logo&&logo.dataset.season91!==key){
      logo.querySelector(".ornament91")?.remove();
      logo.dataset.season91=key;
      if(key){
        const badge=document.createElement("span");
        badge.className="ornament91";
        badge.setAttribute("aria-hidden","true");
        badge.style.cssText="position:absolute;right:0;top:0;width:16px;height:16px;pointer-events:none;z-index:3;filter:drop-shadow(0 1px 2px #0f1728)";
        badge.style.background='center/contain no-repeat url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="none" stroke="#F8FAFB" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="'+paths[key]+'"/></svg>')+'")';
        if(getComputedStyle(logo).position==="static")logo.style.position="relative";
        logo.append(badge);
      }
    }
    setTimeout(update,new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)-now+250);
  }
  if(document.readyState==="complete")update();
  else window.addEventListener("load",update,{once:true});
})();
