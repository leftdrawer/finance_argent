'use strict';
const api='https://argent-gate-b34d9a.phlogos1.workers.dev';
const get=id=>document.getElementById(id);
const frame=get('viewer');
let waiting=false;
let timer;
function problem(message){
  clearTimeout(timer);
  waiting=false;
  get('status').textContent=message;
  get('retry').hidden=false;
}
function lock(){
  waiting=false;
  clearTimeout(timer);
  get('session').hidden=true;
  frame.src='about:blank';
  get('gate').hidden=false;
  get('status').textContent='';
  get('retry').hidden=true;
}
function openView(result){
  if(waiting||!result.credential)return;
  clearTimeout(timer);
  waiting=true;
  get('status').textContent='계정 확인 중…';
  const form=document.createElement('form'),token=document.createElement('input');
  form.action=api+'/view';
  form.method='POST';
  form.target=frame.name;
  token.type='hidden';
  token.name='credential';
  token.value=result.credential;
  form.append(token);
  document.body.append(form);
  form.submit();
  form.remove();
  timer=setTimeout(()=>{lock();problem('응답이 늦어지고 있습니다. 다시 로그인해 주세요.');},20000);
}
window.addEventListener('message',event=>{
  if(!waiting||event.source!==frame.contentWindow||event.origin!==api)return;
  const code=event.data?.viewStatus;
  if(code===403)return problem('이 계정에는 열람 권한이 없습니다. 등록된 계정을 선택해 주세요.');
  if(code===503)return problem('자료를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.');
  if(code!==200)return;
  clearTimeout(timer);
  waiting=false;
  get('gate').hidden=true;
  get('session').hidden=false;
  get('lock').focus();
});
get('retry').onclick=()=>location.reload();
get('lock').onclick=()=>{google.accounts.id.disableAutoSelect();lock();location.replace(location.pathname);};
window.addEventListener('pagehide',lock);
function googleError(){problem('Google 로그인에 연결할 수 없습니다. 네트워크 연결을 확인해 주세요.');}
function initialize(){
  try{
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
    google.accounts.id.initialize({
      client_id:'820372052931-fldhpivljohk1p60qepko2q3dk9l3gq1.apps.googleusercontent.com',
      nonce:'finance_argent_'+nonce,callback:openView,auto_select:false
    });
    google.accounts.id.renderButton(get('google'),{theme:'outline',size:'large',width:Math.min(300,innerWidth-56),locale:'ko',shape:'rectangular'});
    clearTimeout(timer);
    get('status').textContent='';
    get('retry').hidden=true;
    timer=setTimeout(()=>{
      const button=get('google').querySelector('iframe');
      if(!waiting&&!get('gate').hidden&&(!button||button.getBoundingClientRect().height<20)){
        get('google').replaceChildren();
        problem('Google 로그인 버튼이 열리지 않았습니다. 잠시 후 다시 시도해 주세요.');
      }
    },8000);
  }catch{googleError();}
}
if(top===self){
  const script=document.createElement('script');
  script.src='https://accounts.google.com/gsi/client';
  script.onload=initialize;
  script.onerror=googleError;
  timer=setTimeout(googleError,12000);
  document.head.append(script);
}else problem('새 창에서 직접 열어 주세요.');
