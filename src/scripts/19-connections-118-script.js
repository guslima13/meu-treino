
function openTrainingConnection(event,app){
  const configs={spotify:{intent:'intent://open.spotify.com/#Intent;scheme=https;package=com.spotify.music;S.browser_fallback_url=https%3A%2F%2Fopen.spotify.com%2F;end'},youtube:{intent:'intent://www.youtube.com/#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=https%3A%2F%2Fwww.youtube.com%2F;end'}};
  if(typeof closeHeaderMenu==='function')closeHeaderMenu();
  if(/Android/i.test(navigator.userAgent)&&configs[app]){
    event.preventDefault();
    window.location.href=configs[app].intent;
  }
}
