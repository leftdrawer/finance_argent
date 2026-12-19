'use strict';
const api='https://argent-gate-b34d9a.phlogos1.workers.dev';
const get=id=>document.getElementById(id);
const frame=get('viewer');
let waiting=false;
let checkingSession=false;
let timer;
function problem(message){
  clearTimeout(timer);
  waiting=false;
  checkingSession=false;
  get('status').textContent=message;
  get('retry').hidden=false;
}
function lock(){
  waiting=false;
  checkingSession=false;
  clearTimeout(timer);
  get('session').hidden=true;
  frame.src='about:blank';
  get('gate').hidden=false;
  get('status').textContent='';
  get('retry').hidden=true;
}
function postLogout(){
  const form=document.createElement('form');
  form.action=api+'/logout';
  form.method='POST';
  form.target=frame.name;
  document.body.append(form);
  form.submit();
  form.remove();
}
function openView(result){
  if(waiting||!result.credential)return;
  clearTimeout(timer);
  checkingSession=false;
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
  if(event.source!==frame.contentWindow||event.origin!==api)return;
  const code=event.data?.viewStatus;
  if(checkingSession){
    if(code===200){
      clearTimeout(timer);
      checkingSession=false;
      get('gate').hidden=true;
      get('session').hidden=false;
      get('lock').focus();
      return;
    }
    if(code===401||code===403||code===503){
      checkingSession=false;
      return;
    }
    return;
  }
  if(!waiting)return;
  if(code===403||code===503){
    const reason=event.data.reason;
    const messages={
      account:'이 계정에는 열람 권한이 없습니다. 등록된 계정을 선택해 주세요.',
      time:'로그인 유효 시간이 지났습니다. 다시 로그인해 주세요.',
      origin:'지출노트 원래 주소에서 다시 열어 주세요.',
      nonce:'로그인 요청을 확인할 수 없습니다. 새로고침 후 다시 로그인해 주세요.',
      identity:'Google에서 인증한 이메일을 확인할 수 없습니다.',
      client:'Google 로그인 설정을 확인할 수 없습니다.',
      certs:'서버에서 Google 인증서를 받지 못했습니다. 잠시 후 다시 시도해 주세요.',
      key:'서버에서 Google 인증서를 읽지 못했습니다.',
      kid:'Google 서명 키를 찾지 못했습니다. 잠시 후 다시 시도해 주세요.',
      signature:'Google 로그인 서명을 확인할 수 없습니다.',
      issuer:'로그인 정보의 발급처를 확인할 수 없습니다.',
      form:'로그인 요청을 읽지 못했습니다.',
      format:'Google 로그인 정보를 읽지 못했습니다.',
      config:'조회 서버의 설정을 확인할 수 없습니다.',
      view:'저장된 조회 자료를 열지 못했습니다.'
    };
    return problem(Object.hasOwn(messages,reason)?messages[reason]+' ['+reason+']':'로그인을 확인할 수 없습니다. 새로고침 후 다시 시도해 주세요.');
  }
  if(code!==200)return;
  clearTimeout(timer);
  waiting=false;
  get('gate').hidden=true;
  get('session').hidden=false;
  get('lock').focus();
});
get('retry').onclick=()=>location.reload();
get('lock').onclick=()=>{
  google?.accounts?.id?.disableAutoSelect();
  postLogout();
  waiting=false;
  checkingSession=false;
  clearTimeout(timer);
  get('session').hidden=true;
  get('gate').hidden=false;
  get('status').textContent='';
  get('retry').hidden=true;
};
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
  checkingSession=true;
  frame.src=api+'/view';
  const script=document.createElement('script');
  script.src='https://accounts.google.com/gsi/client';
  script.onload=initialize;
  script.onerror=googleError;
  timer=setTimeout(googleError,12000);
  document.head.append(script);
}else problem('새 창에서 직접 열어 주세요.');
