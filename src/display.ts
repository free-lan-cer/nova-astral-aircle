// Enter from a button gesture: browsers do not permit unsolicited fullscreen.
export function setupDisplay(){
  const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-fullscreen]'));
  const hint=document.getElementById('display-hint')!;
  const battleHint=document.getElementById('display-status')!;
  const orientation=screen.orientation as ScreenOrientation&{lock?:(value:'landscape')=>Promise<void>};
  let message='';
  const sync=()=>{
    for(const button of buttons){
      button.textContent=document.fullscreenElement?'전체화면 해제':'가로 전체화면';
      button.setAttribute('aria-pressed',String(!!document.fullscreenElement));
    }
    hint.textContent=message||(matchMedia('(orientation:portrait)').matches?'가로 화면 권장 · 왼손 이동 / 오른손 마법':'왼손 이동 / 오른손 별걸음·궁극마법');
    battleHint.textContent=message||(matchMedia('(pointer:coarse) and (orientation:portrait)').matches?'가로 화면 권장 · 상단의 가로 전체화면 버튼을 눌러 보세요.':'');
    battleHint.hidden=!battleHint.textContent;
  };
  for(const button of buttons)button.onclick=async()=>{
    message='';
    try{
      if(document.fullscreenElement){await document.exitFullscreen();return}
      if(!document.documentElement.requestFullscreen)throw new Error('unsupported');
      await document.documentElement.requestFullscreen({navigationUI:'hide'});
      try{
        if(!orientation?.lock)throw new Error('unsupported');
        await orientation.lock('landscape');
      }catch{message='전체화면 적용 · 기기를 가로로 돌려 주세요.'}
    }catch{message='전체화면을 사용할 수 없어요. 기기를 가로로 돌려 주세요.'}
    finally{sync()}
  };
  document.addEventListener('fullscreenchange',()=>{
    if(!document.fullscreenElement){try{orientation?.unlock?.()}catch{}message=''}
    sync();
  });
  window.addEventListener('resize',()=>{message='';sync()});
  sync();
}
