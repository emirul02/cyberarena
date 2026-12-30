'use strict';
const menu = document.querySelector('.menu');
const nav = document.getElementById('nav');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
  nav.classList.toggle('open',open);
}
menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => { if (!menu.contains(e.target)) showMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
window.matchMedia('(min-width:761px)').addEventListener('change',() => showMenu(false));
const links=[...nav.querySelectorAll('a[href^="#"]')];
if (links.length) {
  let pending=false;
  const pages=links.map(a=>document.querySelector(a.hash));
  function updateNav(){
    pending=false;
    let active = 0;
    pages.forEach((p,i) => { if(p.getBoundingClientRect().top < window.innerHeight * .31) active=i; });
    if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2) active=pages.length-1;
    links.forEach((a,i)=>i===active ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
  }
  function requestUpdate(){ if(!pending) {pending=true; requestAnimationFrame(updateNav);} }
  addEventListener('scroll',requestUpdate,{passive:true});
  addEventListener('resize', requestUpdate);
  addEventListener('pageshow',requestUpdate);
  updateNav();
}
const catalogue={
  esxi:{
    title:'VMware ESXi', type:'Virtualisation', link:'vmware-esxi-and-vlans', label:'ESXi setup',
    role:'I installed ESXi on a single university server. Port groups placed the office, the sensor and the monitoring stack on separate VLANs.',
    example:'Each machine had a defined network role. To inspect traffic between other machines, the sensor also needed a copy of their packets.'
  },
  pfsense:{
    title:'pfSense CE',type:'Virtual firewall',link:'pfsense-routing-and-firewall-policy',label:'pfSense setup',
    role:'I used pfSense to route traffic between the three lab networks and assign IP addresses through DHCP.',
    example:'During the traffic exercise, students enabled a firewall rule here and watched throughput return to normal on the Windows desktop.'
  },
  office:{
    title:'Virtual office',type:'VLAN 20 · Endpoints',link:'windows-and-ubuntu-endpoints',label:'Endpoint setup',
    role:'I joined two Windows desktops to a Windows Server 2019 domain and added an Ubuntu host. Wazuh agents collected events from the endpoints.',
    example:'One desktop hosted a small web page. The Ubuntu machine supplied SSH authentication events for the second exercise.'
  },
  suricata:{
    title:'Suricata IDS',type:'VLAN 30 · Network sensor',link:'suricata-and-wazuh-integration',label:'Sensor setup',
    role:'I configured Suricata on an Ubuntu VM to inspect network traffic. It recorded alerts in its EVE event file.',
    example:'The Wazuh agent on the sensor forwarded these events to the manager. Students could compare network alerts with evidence from the desktops.'
  },
  wazuh:{
    title:'Wazuh SIEM',type:'VLAN 40 · Monitoring',link:'docker-and-wazuh',label:'Wazuh setup',
    role:'I ran the Wazuh manager, indexer and dashboard in Docker on one Ubuntu VM. Students used the dashboard to investigate host and sensor alerts.',
    example:'For the SSH exercise, the manager instructed the reporting agent to apply a local firewall block for 180 seconds.'
  },
  ctfd:{
    title:'CTFd',type:'Cloud · Training portal',link:'training-tools-and-ctfd',label:'CTFd setup',
    role:'I hosted CTFd in Docker on a separate DigitalOcean server. It delivered the exercise guides, recorded answers and kept score.',
    example:'I set prerequisites so the next task appeared when a student solved the previous one. Students could follow the investigation in sequence.'
  }
};
const nodes = [...document.querySelectorAll('[data-asset]')];
const details=document.getElementById('details');
nodes.forEach(btn => btn.addEventListener('click',()=>{
  const current=catalogue[btn.dataset.asset];
  for(const n of nodes) n.setAttribute('aria-pressed', String(n===btn));
  details.querySelectorAll('[data-field]').forEach(field=>field.textContent=current[field.dataset.field]);
  const learn=document.getElementById('learn');
  learn.href='guide.html#'+current.link;
  learn.querySelector('span').textContent=current.label;
  if (window.innerWidth<=760 && details.getBoundingClientRect().top>innerHeight-130) {
    details.scrollIntoView({block:'nearest'});
  }
}));
const tabs=[...document.querySelectorAll('[role=tab]')];
function selectTab(tab){
  tabs.forEach(t=>{
    const selected=t===tab;
    t.setAttribute('aria-selected',String(selected));
    t.tabIndex=selected ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden=!selected;
  });
}
tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>selectTab(tab));
  tab.addEventListener('keydown',e=>{
    const idx={Home:0,End:tabs.length-1,ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length}[e.key];
    if(idx===undefined) return;
    e.preventDefault();
    selectTab(tabs[idx]);
    tabs[idx].focus();
  });
});
const toc=document.querySelector('details.contents');
if(toc){
  const query=matchMedia('(min-width:901px)');
  const resetToc=()=>{toc.open=query.matches};
  resetToc();
  query.addEventListener('change',resetToc);
  toc.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{if(!query.matches)toc.open=false;}));
  const titles=[...document.querySelectorAll('.manual h2')];
  const chapters=[...toc.querySelectorAll('a')];
  function currentChapter(){
    const nearest=titles.filter(h=>h.getBoundingClientRect().top<innerHeight*.45).at(-1);
    chapters.forEach(c=> c.hash==='#'+nearest?.id ? c.setAttribute('aria-current','location') : c.removeAttribute('aria-current'));
  }
  addEventListener('scroll',currentChapter,{passive:true});currentChapter();
}

