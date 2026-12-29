(function(){
  'use strict';
  var shell=document.getElementById('warShell'), frame=document.getElementById('warFrame');
  var presets={
    LOW:{scale:.6,shadow:0,ao:0,fog:0,bloom:0,blur:0,clouds:3,refl:256,haze:.00070,tex:0},
    MEDIUM:{scale:.8,shadow:1024,ao:.4,fog:.18,bloom:.07,blur:.6,clouds:6,refl:384,haze:.00058,tex:0},
    HIGH:{scale:1,shadow:2048,ao:.65,fog:.3,bloom:.105,blur:1,clouds:12,refl:640,haze:.00045,tex:1},
    ULTRA:{scale:1.25,shadow:2048,ao:.75,fog:.3,bloom:.115,blur:1,clouds:16,refl:1024,haze:.00038,tex:1},
    EXTREME:{scale:1.5,shadow:4096,ao:.8,fog:.32,bloom:.12,blur:1,clouds:20,refl:1536,haze:.00034,tex:1},
    CINEMATIC:{scale:2,shadow:4096,ao:.85,fog:.36,bloom:.14,blur:1.2,clouds:28,refl:2048,haze:.00030,tex:1}
  };
  function syncGraphics(){
    try{var q=window.SB.State.settings().graphics,o=Object.assign({},presets[q]||presets.HIGH,{dyn:1,fps:1});localStorage.setItem('ldbG',JSON.stringify(o));}catch(_){ }
  }
  function close(){shell.classList.remove('active');frame.src='about:blank';if(window.SB&&SB.Main)SB.Main.goMenu();}
  document.getElementById('warExit').addEventListener('click',function(){if(frame.dataset.loaded==='1')frame.contentWindow.postMessage({type:'SKYBREAK_EXIT_REQUEST'},'*');else close();});
  frame.addEventListener('load',function(){frame.dataset.loaded='1';try{frame.contentWindow.postMessage({type:'SKYBREAK_SETTINGS',graphics:window.SB.State.settings().graphics},'*')}catch(_){}});
  document.getElementById('mainMenu').addEventListener('click',function(e){
    var b=e.target.closest('[data-act="war"]'); if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(window.SB&&window.SB.Audio)window.SB.Audio.sfx('ui');
    syncGraphics();if(window.SB&&window.SB.Main)window.SB.Main.mode='war';shell.classList.add('active');if(frame.src==='about:blank')frame.src='war/index.html';
  },true);
  window.addEventListener('message',function(e){
    if(e.source!==frame.contentWindow||!e.data)return;
    if(e.data.type==='SKYBREAK_WAR_EXIT'){
      var d=e.data, profile=window.SB&&SB.State&&SB.State.profile;
      if(profile&&d.sessionId!==sessionStorage.getItem('lastWarReward')){
        var kills=Math.max(0,Math.floor(Number(d.kills)||0)),score=Math.max(0,Math.floor(Number(d.score)||0));
        var xp=Math.min(2500,Math.floor(kills*2+score/500)),credits=Math.min(1800,Math.floor(kills*1.5+score/1000));
        SB.State.addXP(xp);SB.State.addCredits(credits);
        profile.stats.kills=(profile.stats.kills||0)+kills;profile.stats.totalScore=(profile.stats.totalScore||0)+score;
        SB.State.commit();sessionStorage.setItem('lastWarReward',d.sessionId||String(Date.now()));
        SB.UI.toast('Perang selesai: +'+xp+' XP · +'+credits+' kredit');
      }
      close();
    }
  });
})();
