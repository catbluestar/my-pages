(function (root) {
  'use strict';
  function create(manifest, ImageClass) {
    const cache = new Map(), errors = new Map();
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
      if(entry.status==='ready'&&(entry.image.naturalWidth!==def.frameWidth*def.columns||entry.image.naturalHeight!==def.frameHeight*def.rows)){
        errors.set(def.src,'素材尺寸或圖集座標不符');return null;
      }
      return entry.status === 'ready' ? { image: entry.image, def } : null;
    }
    function frame(ctx, group, id, column, row, x, y, width, height) {
      const asset = get(group, id);
      if (!asset) return false;
      const { image, def } = asset, fw = def.frameWidth, fh = def.frameHeight;
      if (!Number.isInteger(column) || !Number.isInteger(row) || column < 0 || row < 0 || column >= def.columns || row >= def.rows || image.naturalWidth !== fw * def.columns || image.naturalHeight !== fh * def.rows) {
        errors.set(def.src, '素材尺寸或圖集座標不符'); return false;
      }
      ctx.drawImage(image, column * fw, row * fh, fw, fh, x - width * def.anchorX / fw, y - height * def.anchorY / fh, width, height);
      return true;
    }
    function preload(){for(const [group,entries] of Object.entries(manifest))for(const id of Object.keys(entries))get(group,id)}
    function audit(){
      const report={ready:0,loading:0,waiting:0,error:0};
      for(const entries of Object.values(manifest))for(const def of Object.values(entries)){
        if(!def.enabled){report.waiting++;continue}
        if(errors.has(def.src)){report.error++;continue}
        const status=cache.get(def.src)?.status;
        report[status==='ready'?'ready':status==='error'?'error':'loading']++;
      }
      return report;
    }
    return { get, frame, errors, preload, audit };
  }
  root.GenesisAssets = { create };
})(typeof window === 'undefined' ? globalThis : window);
