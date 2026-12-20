/* MODEL · Imagem
   Prepara a foto do item no próprio navegador (reduz para no máximo 800 px e comprime em JPEG),
   assim o envio é leve mesmo com foto de celular. */
window.DS = window.DS || { M:{}, V:{}, C:{} };

DS.M.Imagem = (function(){
  const MAX = 800, QUALIDADE = 0.82, LIMITE_ORIGINAL = 12 * 1024 * 1024;
  const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
  // imagem do item: '' = automática, 'p:burger' = imagem padrão, 'https://...' = foto enviada
  const padrao = v => /^p:[a-z]+$/.test(v || '');
  const chave = v => (v || '').slice(2);
  const foto = v => /^https:\/\//.test(v || '');

  function reduzir(arquivo){
    return new Promise((ok, falha) => {
      if(!arquivo || TIPOS.indexOf(arquivo.type) < 0) return falha(new Error('Use uma foto JPG, PNG ou WEBP.'));
      if(arquivo.size > LIMITE_ORIGINAL) return falha(new Error('A foto é grande demais (máximo 12 MB).'));
      const url = URL.createObjectURL(arquivo), img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const f = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * f)); c.height = Math.max(1, Math.round(img.naturalHeight * f));
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(b => b ? ok(b) : falha(new Error('Não consegui preparar a foto.')), 'image/jpeg', QUALIDADE);
      };
      img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('Não consegui abrir essa foto.')); };
      img.src = url;
    });
  }
  return { padrao, chave, foto, reduzir, TIPOS };
})();