'use strict';
document.querySelectorAll('[data-preview]').forEach(link=>{
 const show=key=>document.querySelectorAll('.preview img').forEach(img=>img.classList.toggle('active',img.dataset.image===key));
 link.addEventListener('pointerenter',()=>show(link.dataset.preview));
 link.addEventListener('focus',()=>show(link.dataset.preview));
});
const landing=document.querySelector('.landing-nav');if(landing){landing.addEventListener('pointerleave',()=>{if(!landing.contains(document.activeElement))document.querySelectorAll('.preview img').forEach(img=>img.classList.toggle('active',img.dataset.image==='about'));});}
const dialog=document.querySelector('.lightbox');
if(dialog){
 const enlarged=dialog.querySelector('img');
 document.querySelectorAll('[data-gallery]').forEach(gallery=>{
  const media=gallery.querySelector('.gallery-media'),img=media.querySelector('img'),items=JSON.parse(gallery.dataset.gallery);let index=0;
  function move(delta){index=(index+delta+items.length)%items.length;img.src=items[index];}
  gallery.querySelector('.prev')?.addEventListener('click',()=>move(-1));
  gallery.querySelector('.next')?.addEventListener('click',()=>move(1));
  gallery.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}});
  let at=0;media.addEventListener('touchstart',e=>at=e.changedTouches[0].clientX,{passive:true});media.addEventListener('touchend',e=>{const diff=e.changedTouches[0].clientX-at;if(Math.abs(diff)>50)move(diff>0?-1:1)},{passive:true});
  media.addEventListener('click',()=>{enlarged.src=img.currentSrc||img.src;enlarged.alt=img.alt;if(typeof dialog.showModal==='function')dialog.showModal();else window.open(enlarged.src,'_blank','noopener')});
 });
 dialog.querySelector('.lightbox-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
}
