(function(){'use strict';
const ID='__painel_universal__';
let old=document.getElementById(ID);
if(old){old.remove();return}

// ==========================================
// 🛡️ BLOQUEIA DETECÇÃO DE SCRIPTS
// ==========================================
try{
  Object.defineProperty(navigator,'webdriver',{get:()=>undefined});
  Object.defineProperty(navigator,'platform',{get:()=>'Android'});
  Object.defineProperty(navigator,'plugins',{get:()=>[1,2,3,4,5]});
  Object.defineProperty(navigator,'languages',{get:()=>['pt-BR','pt','en']});
}catch(e){}

// ==========================================
// 🎬 SISTEMA DE SUBSTITUIÇÃO DE VÍDEO
// ==========================================
let canvas=null,ctx=null,animationId=null;
let sourceImage=null;
let targetVideo=null;
let videoObserver=null;
let isActive=false;

function initCanvas(){
  if(canvas)return;
  canvas=document.createElement('canvas');
  canvas.width=640;
  canvas.height=480;
  canvas.style.display='none';
  document.body.appendChild(canvas);
  ctx=canvas.getContext('2d');
}

function drawLoop(){
  if(!ctx||!sourceImage||!isActive){
    animationId=requestAnimationFrame(drawLoop);
    return;
  }
  
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.globalAlpha=opacityLevel/100;
  
  const imgRatio=sourceImage.naturalWidth/sourceImage.naturalHeight;
  let drawW=canvas.width,drawH=canvas.height;
  if(imgRatio>canvas.width/canvas.height){
    drawH=canvas.width/imgRatio;
  }else{
    drawW=canvas.height*imgRatio;
  }
  
  const sc=zoomLevel/100;
  const w=drawW*sc,h=drawH*sc;
  const x=(canvas.width-w)/2+offsetX;
  const y=(canvas.height-h)/2+offsetY;
  
  ctx.drawImage(sourceImage,x,y,w,h);
  
  // Ruído leve para parecer mais natural
  if(noiseLevel>0){
    const imageData=ctx.getImageData(0,0,canvas.width,canvas.height);
    const data=imageData.data;
    for(let i=0;i<data.length;i+=4){
      const noise=(Math.random()-0.5)*noiseLevel;
      data[i]=Math.max(0,Math.min(255,data[i]+noise));
      data[i+1]=Math.max(0,Math.min(255,data[i+1]+noise));
      data[i+2]=Math.max(0,Math.min(255,data[i+2]+noise));
    }
    ctx.putImageData(imageData,0,0);
  }
  
  ctx.globalAlpha=1;
  animationId=requestAnimationFrame(drawLoop);
}

function replaceVideoElement(video){
  if(!video||video.__painelControlled)return false;
  
  targetVideo=video;
  video.__painelControlled=true;
  
  initCanvas();
  
  // Salva as propriedades originais
  const origSrcObject=Object.getOwnPropertyDescriptor(HTMLVideoElement.prototype,'srcObject');
  const origPlay=video.play;
  
  // Cria o stream
  try{
    const stream=canvas.captureStream(25);
    video.srcObject=stream;
    video.muted=true;
    try{video.play()}catch(e){}
    atualizarStatus('✅ Vídeo substituído com sucesso!');
    return true;
  }catch(e){
    atualizarStatus('❌ Erro: '+e.message);
    return false;
  }
}

function findAndReplace(){
  // Procura o vídeo pelos seletores que funcionavam
  const selectors=[
    'video#main-video',
    'video',
    'img[data-test-video="true"]'
  ];
  
  for(let s of selectors){
    const el=document.querySelector(s);
    if(el&&el.tagName==='VIDEO'){
      replaceVideoElement(el);
      return;
    }
  }
  atualizarStatus('⏳ Aguardando câmera... Abra primeiro');
}

function observeForVideo(){
  if(videoObserver)videoObserver.disconnect();
  videoObserver=new MutationObserver(()=>{
    if(!targetVideo)findAndReplace();
  });
  videoObserver.observe(document.body,{childList:true,subtree:true});
}

// ==========================================
// 📊 VARIÁVEIS E INTERFACE
// ==========================================
let offsetX=0,offsetY=0,zoomLevel=100,opacityLevel=100,noiseLevel=8;
let objectUrl=null;

// Status
let statusDiv=document.createElement('div');
statusDiv.style.cssText='position:fixed;top:5px;left:5px;background:rgba(0,0,0,0.8);color:#4CAF50;padding:6px 10px;border-radius:6px;font-size:11px;z-index:2147483650;max-width:90vw';
document.body.appendChild(statusDiv);
function atualizarStatus(texto){statusDiv.textContent='📱 '+texto;}

// Painel
let F=document.createElement('div');
F.id=ID;
F.style.cssText='position:fixed;top:50px;right:10px;width:170px;padding:10px;background:rgba(0,0,0,0.88);border-radius:14px;color:white;z-index:2147483647;font-size:13px;font-family:sans-serif;box-shadow:0 4px 20px rgba(0,0,0,0.6);pointer-events:auto';
document.body.appendChild(F);

let isMinimized=false;
let minBtn=document.createElement('div');
minBtn.innerText='Painel [−]';
minBtn.style.cssText='text-align:center;font-weight:bold;padding:6px;cursor:pointer;background:#2d303a;border-radius:10px 10px 0 0;margin:-10px -10px 8px -10px';
F.appendChild(minBtn);

let content=document.createElement('div');
F.appendChild(content);

minBtn.onclick=()=>{
  isMinimized=!isMinimized;
  content.style.display=isMinimized?'none':'block';
  minBtn.innerText=isMinimized?'[+]':'Painel [−]';
  F.style.width=isMinimized?'60px':'170px';
};

// 📥 Carregar da Galeria
let btnPhoto=document.createElement('button');
btnPhoto.innerText='📷 Carregar Imagem';
btnPhoto.style.width='100%';
btnPhoto.style.padding='10px';
btnPhoto.style.borderRadius='6px';
btnPhoto.style.border='none';
btnPhoto.style.background='#4CAF50';
btnPhoto.style.color='white';
btnPhoto.style.fontSize='12px';
btnPhoto.style.cursor='pointer';
btnPhoto.onclick=()=>{
  let i=document.createElement('input');
  i.type='file';i.accept='image/*';
  i.onchange=e=>{
    let f=e.target.files[0];
    if(!f||!f.type.startsWith('image/'))return;
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl=URL.createObjectURL(f);
    let img=new Image();
    img.onload=()=>{
      sourceImage=img;
      isActive=true;
      if(!animationId)drawLoop();
      atualizarStatus('✅ Imagem pronta! Permita a câmera primeiro');
      setTimeout(findAndReplace,500);
    };
    img.src=objectUrl;
  };
  i.click();
};
content.appendChild(btnPhoto);

// 🔄 Atualizar
let refreshBtn=document.createElement('button');
refreshBtn.innerText='🔄 Reconectar';
refreshBtn.style.width='100%';
refreshBtn.style.marginTop='8px';
refreshBtn.style.padding='8px';
refreshBtn.style.borderRadius='6px';
refreshBtn.style.border='none';
refreshBtn.style.background='#FF9800';
refreshBtn.style.color='white';
refreshBtn.style.fontSize='11px';
refreshBtn.style.cursor='pointer';
refreshBtn.onclick=()=>{
  findAndReplace();
  atualizarStatus('🔄 Buscando vídeo...');
};
content.appendChild(refreshBtn);

// ⬆️⬇️⬅️➡️
let arrowGrid=document.createElement('div');
arrowGrid.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px';
content.appendChild(arrowGrid);

function createArrow(txt,cb){
  let b=document.createElement('button');
  b.innerText=txt;
  b.style.cssText='padding:10px 0;background:#444;color:white;border:1px solid #666;border-radius:6px;cursor:pointer;font-size:16px';
  b.onclick=cb;
  return b;
}
arrowGrid.appendChild(document.createElement('div'));
arrowGrid.appendChild(createArrow('▲',()=>{offsetY-=8;}));
arrowGrid.appendChild(document.createElement('div'));
arrowGrid.appendChild(createArrow('◀️',()=>{offsetX-=8;}));
arrowGrid.appendChild(createArrow('●',()=>{offsetX=0;offsetY=0;}));
arrowGrid.appendChild(createArrow('▶️',()=>{offsetX+=8;}));
arrowGrid.appendChild(document.createElement('div'));
arrowGrid.appendChild(createArrow('▼',()=>{offsetY+=8;}));

// 🎚️ Sliders
function createSlider(label,min,max,step,val,cb){
  let div=document.createElement('div');
  div.style.marginTop='8px';
  let l=document.createElement('label');
  l.innerText=label+': '+val;
  l.style.display='block';
  l.style.fontSize='11px';
  let s=document.createElement('input');
  s.type='range';
  s.min=min;s.max=max;s.step=step;s.value=val;
  s.style.width='100%';
  s.style.height='30px';
  s.oninput=()=>{
    l.innerText=label+': '+s.value;
    cb(parseFloat(s.value));
  };
  div.appendChild(l);div.appendChild(s);
  return div;
}
content.appendChild(createSlider('Zoom',50,200,5,100,v=>{zoomLevel=v;}));
content.appendChild(createSlider('Transparência',10,100,5,100,v=>{opacityLevel=v;}));
content.appendChild(createSlider('Ruído',0,30,1,8,v=>{noiseLevel=v;}));

// 🔄 Reset
let resetBtn=document.createElement('button');
resetBtn.innerText='Parar';
resetBtn.style.width='100%';
resetBtn.style.marginTop='8px';
resetBtn.style.padding='8px';
resetBtn.style.borderRadius='6px';
resetBtn.style.border='none';
resetBtn.style.background='#d32f2f';
resetBtn.style.color='white';
resetBtn.style.fontSize='11px';
resetBtn.style.cursor='pointer';
resetBtn.onclick=()=>{
  isActive=false;
  sourceImage=null;
  if(targetVideo&&targetVideo.__painelControlled){
    delete targetVideo.__painelControlled;
    targetVideo=null;
  }
  atualizarStatus('⏹️ Parado. Carregue uma imagem');
};
content.appendChild(resetBtn);

// 🚀 Iniciar
observeForVideo();
atualizarStatus('✅ Pronto! Passo a passo: 1️⃣Permita câmera → 2️⃣Carregue imagem → 3️⃣Ative');
})();
            
