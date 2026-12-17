(()=>{
  try{window.HBSTV_REGISTRY.project(window.HBSTV_DATABASE,window.HBSTV_APPROVED||[]);}
  catch(error){console.error('Não foi possível carregar os registros revisados.',error);}
  const original=window.renderOrganizationEmblem;
  window.renderEventEmblem=event=>event?.logo?`<span class="hof-org-logo" role="img" aria-label="Logo do campeonato"><img src="${escapeHtml(event.logo)}" alt="" loading="lazy" decoding="async"></span>`:original(event?.title||'');
})();
