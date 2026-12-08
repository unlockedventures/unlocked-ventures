const MEDIA_RETRY_BOOT = `(function(){
  var max=3;
  function isMedia(src){
    try{src=decodeURIComponent(src)}catch(e){}
    return src.indexOf('/api/media/file/')!==-1;
  }
  window.addEventListener('error',function(event){
    var img=event.target;
    if(!img||img.tagName!=='IMG')return;
    var raw=img.currentSrc||img.src||img.getAttribute('src')||'';
    if(!isMedia(raw))return;
    var attempt=Number(img.getAttribute('data-uv-retry')||'0');
    if(!isFinite(attempt)||attempt>=max)return;
    event.stopPropagation();
    var next=attempt+1;
    img.setAttribute('data-uv-retry',String(next));
    window.setTimeout(function(){
      try{
        var url=new URL(img.src||raw,window.location.href);
        if(!isMedia(url.pathname+url.search))return;
        url.searchParams.set('uv_retry',String(next));
        img.src=url.toString();
      }catch(e){}
    },200*next);
  },true);
})();`

export function MediaLoadRecovery() {
  return <script dangerouslySetInnerHTML={{ __html: MEDIA_RETRY_BOOT }} />
}
