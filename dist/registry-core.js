/* Shared validation and projection for reviewed community records. */
(function(root){
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const key=s=>norm(s).replace(/0/g,'o');
  function text(value,label,max=160,required=true){
    if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim()))throw Error(label+' inválido.');
    if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))throw Error(label+' contém caracteres inválidos.');
    return value.trim();
  }
  function names(value,label){
    if(!Array.isArray(value)||value.length>40)throw Error(label+': limite de 40 jogadores.');
    return [...new Map(value.map(n=>{const name=text(n,label,60);if(!key(name))throw Error('Nick inválido.');return [key(name),name];})).values()];
  }
  function logo(value){
    if(!value)return '';
    if(typeof value!=='string'||value.length>350000)throw Error('Logo muito grande. Use uma imagem de até 250 KB.');
    const m=value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
    if(!m)throw Error('Logo inválida. Use PNG, JPEG ou WebP.');
    let raw;try{raw=atob(m[2]);}catch{throw Error('Logo inválida.');}
    const valid=m[1]==='png'?raw.startsWith('\x89PNG\r\n\x1a\n'):m[1]==='jpeg'?raw.startsWith('\xff\xd8\xff'):raw.startsWith('RIFF')&&raw.slice(8,12)==='WEBP';
    if(!valid||raw.length>250000)throw Error('Arquivo de imagem inválido ou maior que 250 KB.');
    return value;
  }
  function validate(input){
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Cadastro inválido.');
    const title=text(input.title,'Nome do campeonato'),year=Number(input.year);
    if(!Number.isInteger(year)||year<2017||year>2100)throw Error('Ano inválido.');
    const organizer=text(input.organizer,'Organizadora',60),teamName=text(input.teamName,'Equipe campeã',80),teamTag=text(input.teamTag,'Tag',30);
    if(!key(teamTag)||!key(teamName))throw Error('Equipe ou tag inválida.');
    const eventId=text(input.eventId||'','Registro',200,false);
    if(eventId&&!/^[a-zA-Z0-9:_-]+$/.test(eventId))throw Error('Registro inválido.');
    const roster=names(input.roster,'Escalação'),mvps=names(input.mvps,'MVPs'),evps=names(input.evps,'EVPs');
    if(!roster.length)throw Error('Informe a escalação campeã.');
    const note=text(input.note,'Fonte ou justificativa',4000);
    if(typeof input.major!=='boolean')throw Error('Indicação de Major inválida.');
    if(input.tier != null && !['S+','S','1','2'].includes(input.tier))throw Error('Tier inválido.');
    return {eventId,title,year,organizer,teamName,teamTag,roster,mvps,evps,major:input.major,...(input.tier?{tier:input.tier}:{}),note,logo:logo(input.logo),teamLogo:logo(input.teamLogo)};
  }
  function project(db,entries){
    const resolve=s=>key(db.aliases[norm(s)]||s);
    const person=s=>{const id=resolve(s);let p=db.players.find(p=>p.id===id);if(!p){p={id,name:s,aliases:[s],realNames:[],teams:[],titles:[],mvps:[],evps:[],mvs:[],rankings:[],awards:[]};db.players.push(p);}return p;};
    const upsert=(rows,record)=>{const at=rows.findIndex(r=>r.id===record.id);if(at<0)rows.push(record);else rows[at]=record;};
    for(const entry of entries){
      const r=validate(entry.payload),id=r.eventId||'community:'+entry.id;
      let t=db.teams.find(t=>[t.id,t.name,...t.aliases,...(t.searchAliases||[])].some(n=>norm(n)===norm(r.teamTag)||norm(n)===norm(r.teamName)));
      if(!t){t={id:'community'+key(r.teamTag),name:r.teamName,aliases:[r.teamName,r.teamTag],searchAliases:[],titles:[],members:[],rankings:[]};db.teams.push(t);}
      if(r.teamLogo)t.logo={src:r.teamLogo,crop:{x:0,y:0,w:1,h:1}};
      // An edited edition replaces its earlier title/award links, never duplicates them.
      for(const p of db.players)for(const field of ['titles','historicalTitles','seasonTitles','mvps','evps'])if(p[field])p[field]=p[field].filter(x=>x.id!==id);
      for(const team of db.teams)team.titles=team.titles.filter(x=>x.id!==id);
      const roster=r.roster.map(n=>person(n).id),mvps=r.mvps.map(n=>person(n).id),evps=r.evps.map(n=>person(n).id);
      const previous=db.events.find(e=>e.id===id);
      const e={...previous,id,title:r.title,year:r.year,organizer:r.organizer,major:r.major,tier:r.tier??previous?.tier??(id==='community:fc634dec-a0ca-450b-8461-68134aa0d0a9'?'S':null),winners:[t.id],roster,mvps,evps,notes:[r.note],sources:['owner-confirmed'],images:previous?.images||[],logo:r.logo,community:true};
      delete e.rosterReference;
      upsert(db.events,e);
      const award={id,title:r.title,year:r.year,major:r.major,tier:e.tier,source:'owner-confirmed'};
      upsert(t.titles,{...award,roster:roster.map(id=>person(id).name),manual:true,sourceNote:r.note});
      for(const playerId of roster){const p=person(playerId);upsert(p.titles,{...award,teamId:t.id,team:t.name});let membership=p.teams.find(x=>x.id===t.id);if(!membership){membership={id:t.id,name:t.name,years:[]};p.teams.push(membership);}membership.years=[...new Set([...membership.years,r.year])].sort();let m=t.members.find(x=>x.id===p.id);if(!m){m={id:p.id,name:p.name,years:[],sources:[]};t.members.push(m);}m.years=[...new Set([...m.years,r.year])].sort();}
      for(const [field,ids] of [['mvps',mvps],['evps',evps]])for(const playerId of ids)upsert(person(playerId)[field],{...award});
    }
    return db;
  }
  const api={validate,project,key};
  root.HBSTV_REGISTRY=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
