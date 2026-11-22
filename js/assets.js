(function (root) {
  'use strict';
  function create(manifest, ImageClass) {
    const cache = new Map(), errors = new Map();
    function validRegion(def, image) {
      const x=def.sourceX??0,y=def.sourceY??0,w=def.imageWidth??def.frameWidth*def.columns,h=def.imageHeight??def.frameHeight*def.rows;
      return [x,y,w,h,def.frameWidth,def.frameHeight,def.columns,def.rows].every(Number.isSafeInteger)&&
        x>=0&&y>=0&&w>0&&h>0&&def.frameWidth>0&&def.frameHeight>0&&def.columns>0&&def.rows>0&&
        x+def.frameWidth*def.columns<=w&&y+def.frameHeight*def.rows<=h&&image.naturalWidth===w&&image.naturalHeight===h;
    }
    function get(group, id) {
      const def = manifest[group] && manifest[group][id];
      if (!def || !def.enabled) return null;
      if (!cache.has(def.src)) {
        const image = new ImageClass();
        const entry = { image, status: 'loading' };
        cache.set(def.src, entry);
        image.onload = () => { entry.status = 'ready'; };
        image.onerror = () => { entry.status = 'error'; errors.set(def.src, '無法載入素材'); };
        image.src = def.src;
      }
      const entry = cache.get(def.src);
      if(entry.status==='ready'&&!validRegion(def,entry.image)){
        errors.set(group+':'+id,'素材尺寸或圖集座標不符');return null;
      }
      return entry.status === 'ready' ? { image: entry.image, def } : null;
    }
    function frame(ctx, group, id, column, row, x, y, width, height) {
      const asset = get(group, id);
      if (!asset) return false;
      const { image, def } = asset, fw = def.frameWidth, fh = def.frameHeight;
      if (!Number.isInteger(column) || !Number.isInteger(row) || column < 0 || row < 0 || column >= def.columns || row >= def.rows) {
        errors.set(group+':'+id, '素材尺寸或圖集座標不符'); return false;
      }
      ctx.drawImage(image, (def.sourceX??0)+column*fw, (def.sourceY??0)+row*fh, fw, fh, x - width * def.anchorX / fw, y - height * def.anchorY / fh, width, height);
      return true;
    }
    function preload(){for(const [group,entries] of Object.entries(manifest))for(const id of Object.keys(entries))get(group,id)}
    function whole(ctx,group,id,x,y,width,height,alignY=1){
      const asset=get(group,id);if(!asset)return false;
      const {image,def}=asset;
      if(!def.standalone||def.columns!==1||def.rows!==1||(def.sourceX??0)!==0||(def.sourceY??0)!==0||
        def.frameWidth!==image.naturalWidth||def.frameHeight!==image.naturalHeight||
        ![x,y,width,height,alignY].every(Number.isFinite)||width<=0||height<=0||alignY<0||alignY>1)return false;
      const scale=Math.min(width/image.naturalWidth,height/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;
      // Five arguments deliberately draw the entire source PNG. Static objects
      // never use a source rectangle or a cover/alpha-bounds crop.
      ctx.drawImage(image,x+(width-w)/2,y+(height-h)*alignY,w,h);
      return true;
    }
    function audit(){
      const report={ready:0,loading:0,waiting:0,error:0};
      for(const [group,entries] of Object.entries(manifest))for(const [id,def] of Object.entries(entries)){
        if(!def.enabled){report.waiting++;continue}
        get(group,id);
        if(errors.has(def.src)||errors.has(group+':'+id)){report.error++;continue}
        const status=cache.get(def.src)?.status;
        report[status==='ready'?'ready':status==='error'?'error':'loading']++;
      }
      return report;
    }
    function coverage(){
      const report={formalReady:0,formalWaiting:0,formalError:0,fallback:0};
      for(const [group,entries] of Object.entries(manifest))for(const [id,def] of Object.entries(entries)){
        if(def.fallback){report.fallback++;continue}
        if(!def.enabled){report.formalWaiting++;continue}
        get(group,id);
        if(errors.has(def.src)||errors.has(group+':'+id)||cache.get(def.src)?.status==='error')report.formalError++;
        else if(cache.get(def.src)?.status==='ready')report.formalReady++;
        else report.formalWaiting++;
      }
      return report;
    }
    return { get, frame, whole, errors, preload, audit, coverage };
  }
  root.GenesisAssets = { create };
})(typeof window === 'undefined' ? globalThis : window);
