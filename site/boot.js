/* Runs first (blocking, tiny). 1) marks JS-capable 2) keeps old deep links working:
   the workspace now lives at /app/, but old links like /#studio or /#props must still open it. */
(function(){
  var d=document.documentElement;d.classList.remove('no-js');d.classList.add('js');
  var h=location.hash||'';
  if(/^#(dash|studio|props|discover|customers|proposals|brand|import|data)\b/.test(h)&&!/[?&]site\b/.test(location.search)){
    location.replace('/app/'+h);
  }
})();
