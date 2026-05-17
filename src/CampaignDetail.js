import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Send, Users, X, Shield, User, MessageSquare, ArrowLeft, Copy, Check,
  Coins, GitFork, Sword, Wand2, BookOpen, StickyNote, Plus,
  Trash2, Link2, Eye, Network, Pencil, Save, Globe, Lock,
  Bold, Italic, Underline, AlignLeft, EyeOff
} from 'lucide-react';
import AnimatedPage from "./AnimatedPage";
import Notification from "./components/Notification";
import Confirm from './components/Confirm';
import "./styles/campaignDetail.css";

const API = 'http://localhost:3001';

const COIN_RATES  = { PO: 1, PP: 0.1, PC: 0.01, PL: 10, PE: 0.5 };
const COIN_COLORS = { PO:'#f59e0b', PP:'#9ca3af', PC:'#b45309', PL:'#67e8f9', PE:'#a3e635' };
const COIN_NAMES  = { PO:'Ouro', PP:'Prata', PC:'Cobre', PL:'Platina', PE:'Electrum' };

const NEO_TYPES  = ['NPC', 'Criatura', 'Lugar', 'Boss'];
const NEO_COLORS = { NPC:'#a855f7', Criatura:'#22c55e', Lugar:'#3b82f6', Boss:'#ef4444' };
const REL_TYPES  = ['CONHECE','MORA_EM','PROTEGE','INIMIGO_DE','ALIADO_DE','PERTENCE_A','LOCALIZADO_EM','COMANDA'];

/* ── Rich text toolbar ──────────────────────────────────────────────────── */
function RichBar({ onCmd }) {
  const btn = (cmd, icon, title, val) => (
    <button type="button" className="rich-btn" title={title}
      onMouseDown={e => { e.preventDefault(); onCmd(cmd, val); }}>
      {icon}
    </button>
  );
  return (
    <div className="rich-toolbar">
      {btn('bold',          <Bold size={13}/>,      'Negrito')}
      {btn('italic',        <Italic size={13}/>,    'Itálico')}
      {btn('underline',     <Underline size={13}/>, 'Sublinhado')}
      <span className="rich-sep"/>
      {btn('fontSize', <span style={{fontSize:10,fontWeight:700}}>S</span>,  'Pequeno',  '2')}
      {btn('fontSize', <span style={{fontSize:12,fontWeight:700}}>M</span>,  'Médio',    '3')}
      {btn('fontSize', <span style={{fontSize:14,fontWeight:700}}>L</span>,  'Grande',   '5')}
      {btn('fontSize', <span style={{fontSize:17,fontWeight:700}}>XL</span>, 'X-Grande', '7')}
      <span className="rich-sep"/>
      {btn('justifyLeft',         <AlignLeft size={13}/>,                      'Alinhar esq.')}
      {btn('justifyCenter',       <span style={{fontSize:12}}>≡</span>,        'Centralizar')}
      {btn('insertUnorderedList', <span style={{fontSize:13}}>•</span>,        'Lista')}
      <span className="rich-sep"/>
      {btn('foreColor', <span style={{color:'#ef4444',fontWeight:900,fontSize:13}}>A</span>, 'Vermelho', '#ef4444')}
      {btn('foreColor', <span style={{color:'#f59e0b',fontWeight:900,fontSize:13}}>A</span>, 'Dourado',  '#f59e0b')}
      {btn('foreColor', <span style={{color:'#22c55e',fontWeight:900,fontSize:13}}>A</span>, 'Verde',    '#22c55e')}
      {btn('foreColor', <span style={{color:'#a855f7',fontWeight:900,fontSize:13}}>A</span>, 'Roxo',     '#a855f7')}
      {btn('foreColor', <span style={{color:'#e5e7eb',fontWeight:900,fontSize:13}}>A</span>, 'Normal',   '#e5e7eb')}
      <span className="rich-sep"/>
      {btn('removeFormat', <span style={{fontSize:11,textDecoration:'line-through'}}>Tx</span>, 'Limpar formato')}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   CampaignDetail
══════════════════════════════════════════════════════════════════════════ */
export default function CampaignDetail() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [campaign,          setCampaign]          = useState(null);
  const [members,           setMembers]           = useState([]);
  const [isMembersOpen,     setIsMembersOpen]     = useState(false);
  const [message,           setMessage]           = useState('');
  const [messages,          setMessages]          = useState([]);
  const [notify,            setNotify]            = useState({ message:'', type:'' });
  const [copied,            setCopied]            = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [activeTab,         setActiveTab]         = useState('painel');

  // Converter
  const [convAmount,  setConvAmount]  = useState('');
  const [convFrom,    setConvFrom]    = useState('PO');
  const [convResults, setConvResults] = useState(null);

  // Notes
  const noteRef   = useRef(null);
  const noteTimer = useRef(null);
  const [noteSaved, setNoteSaved] = useState(true);

  // História
  const [storyContent, setStoryContent] = useState('');
  const [storyEditing, setStoryEditing] = useState(false);
  const [storySaving,  setStorySaving]  = useState(false);

  // Summary edit
  const [editSummary,    setEditSummary]    = useState('');
  const [summaryEditing, setSummaryEditing] = useState(false);
  const [summarySaving,  setSummarySaving]  = useState(false);

  // Content tab
  const [campaignChars,  setCampaignChars]  = useState([]);
  const [campaignItems,  setCampaignItems]  = useState([]);
  const [campaignSpells, setCampaignSpells] = useState([]);
  const [detailModal,    setDetailModal]    = useState(null);

  // Neo4j
  const [neoNodes,      setNeoNodes]      = useState([]);
  const [neoLinks,      setNeoLinks]      = useState([]);
  const [neoFilter,     setNeoFilter]     = useState('');
  const [neoForm,       setNeoForm]       = useState({ type:'NPC', name:'', description:'', role:'', locationType:'', difficulty:'', cr:'' });
  const [neoLinkForm,   setNeoLinkForm]   = useState({ sourceId:'', targetId:'', relType:'CONHECE' });
  const [neoEditId,     setNeoEditId]     = useState(null);
  const [neoShowForm,   setNeoShowForm]   = useState(false);
  const [neoShowLink,   setNeoShowLink]   = useState(false);
  const [neoDelConfirm, setNeoDelConfirm] = useState(null);
  const [neoPublicNodes, setNeoPublicNodes] = useState([]);
  const [neoPublicLinks, setNeoPublicLinks] = useState([]);

  const chatEndRef = useRef(null);
  const user = JSON.parse(localStorage.getItem('user'));

  /* ── loaders ─────────────────────────────────────────────────── */
  useEffect(() => {
    if (!id) return;
    fetch(`${API}/campaigns/${id}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => {
        const c = data.campaign || data;
        setCampaign(c);
        setMembers(data.members || []);
        setStoryContent(c.story || '');
        setEditSummary(c.summary || '');
      })
      .catch(() => setNotify({ message:'Erro ao carregar dados da mesa.', type:'error' }));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    fetch(`${API}/chat/${id}`)
      .then(r => r.json())
      .then(data => setMessages(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!id || !user?.id || activeTab !== 'notas') return;
    fetch(`${API}/notes/${id}/${user.id}`)
      .then(r => r.json())
      .then(data => {
        if (noteRef.current) noteRef.current.innerHTML = data.content || '';
        setNoteSaved(true);
      })
      .catch(() => {});
  }, [id, activeTab]);

  useEffect(() => {
    if (!id || activeTab !== 'conteudo') return;
    const u = user?.id;
    Promise.all([
      fetch(`${API}/campaign-characters/${id}`).then(r=>r.json()),
      fetch(`${API}/items?userId=${u}&campaignId=${id}`).then(r=>r.json()),
      fetch(`${API}/spells?userId=${u}&campaignId=${id}`).then(r=>r.json()),
    ]).then(([chars,items,spells]) => {
      setCampaignChars(Array.isArray(chars)?chars:[]);
      setCampaignItems(Array.isArray(items)?items:[]);
      setCampaignSpells(Array.isArray(spells)?spells:[]);
    }).catch(()=>{});
  }, [id, activeTab]);

  useEffect(() => {
    if (!id || activeTab !== 'mundo') return;
    loadNeo();
    loadNeoPublic();
  }, [id, activeTab, neoFilter]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages]);

  const loadNeo = () => {
    const url = neoFilter ? `${API}/neo/${id}?type=${neoFilter}` : `${API}/neo/${id}`;
    fetch(url).then(r=>r.json()).then(d=>{setNeoNodes(d.nodes||[]);setNeoLinks(d.links||[]);}).catch(()=>{});
  };
  const loadNeoPublic = () => {
    fetch(`${API}/neo-public/${id}`).then(r=>r.json()).then(d=>{setNeoPublicNodes(d.nodes||[]);setNeoPublicLinks(d.links||[]);}).catch(()=>{});
  };

  const isMaster  = members.find(m=>m.userId===user?.id)?.role==='MESTRE';
  const isCreator = campaign?.creatorId===user?.id;
  const canEdit   = isMaster || isCreator;

  /* ── handlers ────────────────────────────────────────────────── */
  const handleCopyCode = async () => {
    try { await navigator.clipboard.writeText(campaign?.inviteCode||''); setCopied(true); setTimeout(()=>setCopied(false),2000); setNotify({message:'Código copiado!',type:'success'}); }
    catch { setNotify({message:'Erro ao copiar.',type:'error'}); }
  };

  const handleSendMessage = async () => {
    if (!message.trim()) return;
    try {
      const r = await fetch(`${API}/chat/${id}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nick:user?.nick,text:message.trim()})});
      if (r.ok) { const msg=await r.json(); setMessages(p=>[...p,msg]); setMessage(''); }
    } catch {
      setMessages(p=>[...p,{id:Date.now(),nick:user?.nick,text:message.trim(),time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}]);
      setMessage('');
    }
  };

  const handleDeleteCampaign = async () => {
    const r = await fetch(`${API}/campaigns/${id}`,{method:'DELETE'});
    if (r.ok) navigate('/Campaign');
  };

  const handleUpdateMember = async (membershipId, newRole) => {
    const r = await fetch(`${API}/memberships/${membershipId}`,{
      method:newRole==='REMOVE'?'DELETE':'PATCH',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({role:newRole})
    });
    if (r.ok) {
      setNotify({message:'Atualizado!',type:'success'});
      const res=await fetch(`${API}/campaigns/${id}`); const data=await res.json(); setMembers(data.members||[]);
    }
  };

  const handleConvert = () => {
    const v=Number(convAmount); if(!v||isNaN(v)){setConvResults(null);return;}
    const inPO=v*COIN_RATES[convFrom]; const results={};
    Object.entries(COIN_RATES).forEach(([c,rate])=>{results[c]=(inPO/rate).toFixed(2);});
    setConvResults(results);
  };

  /* ── Notes rich text ─────────────────────────────────────────── */
  const execCmd = (cmd, val) => {
    document.execCommand(cmd, false, val||null);
    noteRef.current?.focus();
    scheduleNoteSave();
  };
  const scheduleNoteSave = () => {
    setNoteSaved(false);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(saveNote, 1500);
  };
  const saveNote = async () => {
    if (!noteRef.current||!user?.id) return;
    const content = noteRef.current.innerHTML;
    try {
      const r = await fetch(`${API}/notes/${id}/${user.id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({content})});
      if (r.ok) setNoteSaved(true);
    } catch {}
  };

  /* ── Story ────────────────────────────────────────────────────── */
  const handleStorySave = async () => {
    setStorySaving(true);
    try {
      const r = await fetch(`${API}/campaigns/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({story:storyContent})});
      if (r.ok) { setNotify({message:'História salva!',type:'success'}); setStoryEditing(false); setCampaign(p=>({...p,story:storyContent})); }
      else { const e=await r.json(); setNotify({message:e.error||'Erro ao salvar.',type:'error'}); }
    } catch { setNotify({message:'Erro de conexão.',type:'error'}); }
    setStorySaving(false);
  };

  /* ── Summary ──────────────────────────────────────────────────── */
  const handleSummarySave = async () => {
    setSummarySaving(true);
    try {
      const r = await fetch(`${API}/campaigns/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({summary:editSummary})});
      if (r.ok) { setNotify({message:'Descrição salva!',type:'success'}); setSummaryEditing(false); setCampaign(p=>({...p,summary:editSummary})); }
      else { const e=await r.json(); setNotify({message:e.error||'Erro.',type:'error'}); }
    } catch { setNotify({message:'Erro de conexão.',type:'error'}); }
    setSummarySaving(false);
  };

  /* ── Neo4j ────────────────────────────────────────────────────── */
  const handleNeoSubmit = async () => {
    if (!neoForm.name.trim()) return setNotify({message:'Nome é obrigatório.',type:'error'});
    const url=neoEditId?`${API}/neo/${neoEditId}`:`${API}/neo`, method=neoEditId?'PUT':'POST';
    try {
      const r=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify({...neoForm,campaignId:id,userId:user.id})});
      if(r.ok){setNotify({message:neoEditId?'Atualizado!':'Criado!',type:'success'});setNeoForm({type:'NPC',name:'',description:'',role:'',locationType:'',difficulty:'',cr:''});setNeoEditId(null);setNeoShowForm(false);loadNeo();}
      else{const e=await r.json();setNotify({message:e.error||'Erro.',type:'error'});}
    } catch{setNotify({message:'Erro de conexão.',type:'error'});}
  };

  const handleNeoDelete = async nodeId => {
    try {
      const r=await fetch(`${API}/neo/${nodeId}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:user.id,campaignId:id})});
      if(r.ok){setNotify({message:'Removido!',type:'success'});loadNeo();loadNeoPublic();}
      else{const e=await r.json();setNotify({message:e.error||'Erro.',type:'error'});}
    }catch{setNotify({message:'Erro de conexão.',type:'error'});}
    setNeoDelConfirm(null);
  };

  const handleNeoLink = async () => {
    const{sourceId,targetId,relType}=neoLinkForm;
    if(!sourceId||!targetId||!relType)return setNotify({message:'Preencha todos os campos.',type:'error'});
    try {
      const r=await fetch(`${API}/neo/link`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:user.id,campaignId:id,sourceId,targetId,relType})});
      if(r.ok){setNotify({message:'Relação criada!',type:'success'});setNeoLinkForm({sourceId:'',targetId:'',relType:'CONHECE'});setNeoShowLink(false);loadNeo();}
      else{const e=await r.json();setNotify({message:e.error||'Erro.',type:'error'});}
    }catch{setNotify({message:'Erro de conexão.',type:'error'});}
  };

  const handleNeoVisibility = async (nodeId, current) => {
    try {
      const r=await fetch(`${API}/neo/${nodeId}/visibility`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:user.id,campaignId:id,publicVisible:!current})});
      if(r.ok){setNotify({message:!current?'Visível para todos!':'Ocultado dos jogadores.',type:'success'});loadNeo();loadNeoPublic();}
    }catch{setNotify({message:'Erro ao alterar visibilidade.',type:'error'});}
  };

  const startEditNeo = node => {
    setNeoForm({type:node.label,name:node.name||'',description:node.description||'',role:node.role||'',locationType:node.locationType||'',difficulty:node.difficulty||'',cr:node.cr||''});
    setNeoEditId(node.id); setNeoShowForm(true); setNeoShowLink(false);
  };

  /* ══════════════════════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════════════════════ */
  return (
    <AnimatedPage>
      <Notification message={notify.message} type={notify.type} onClose={()=>setNotify({message:'',type:''})}/>

      <div className="gameplay-container">
        <main className="game-area">

          {/* Header */}
          <header className="game-header">
            <div className="header-left-group">
              <button className="back-btn" onClick={()=>navigate('/Campaign')}><ArrowLeft size={20}/><span>Voltar</span></button>
              <div className="game-title-info">
                <span className="game-badge">Mesa Ativa</span>
                <h1>{campaign?.title||'Carregando...'}</h1>
              </div>
            </div>
            <div className="header-right-group">
              <button className="copy-code-btn" onClick={handleCopyCode} title="Copiar código">
                {copied?<Check size={18} color="#22c55e"/>:<Copy size={18}/>}
                <span className="code-text">{campaign?.inviteCode||'...'}</span>
              </button>
              <button className="icon-btn" onClick={()=>setIsMembersOpen(true)}><Users size={22}/></button>
            </div>
          </header>

          {/* Tabs */}
          <div className="detail-tabs">
            {[
              {key:'painel',   icon:<Shield size={15}/>,     label:'Painel'},
              {key:'historia', icon:<BookOpen size={15}/>,   label:'História'},
              {key:'conteudo', icon:<Eye size={15}/>,        label:'Conteúdo'},
              {key:'notas',    icon:<StickyNote size={15}/>, label:'Notas'},
              {key:'converter',icon:<Coins size={15}/>,      label:'Moedas'},
              ...(isMaster?[{key:'mundo',icon:<Network size={15}/>,label:'Mundo'}]:[]),
            ].map(t=>(
              <button key={t.key} className={`detail-tab ${activeTab===t.key?'active':''}`} onClick={()=>setActiveTab(t.key)}>
                {t.icon}{t.label}
              </button>
            ))}
          </div>

          {/* ── PAINEL ─────────────────────────────────────────── */}
          {activeTab==='painel'&&(
            <div className="game-content">
              <div className="static-card">
                <h3>Painel da Campanha</h3>
                <p>Bem-vindo à mesa, <strong>{user?.nick}</strong>!</p>
                {campaign?.summary&&<div className="campaign-summary-box"><p>{campaign.summary}</p></div>}
                <div className="panel-info-grid">
                  <div className="panel-info-item"><span className="panel-label">Código</span><code className="panel-code">{campaign?.inviteCode||'—'}</code></div>
                  <div className="panel-info-item"><span className="panel-label">Membros</span><span className="panel-value">{members.length}</span></div>
                  <div className="panel-info-item"><span className="panel-label">Seu cargo</span><span className="panel-value">{members.find(m=>m.userId===user?.id)?.role||'—'}</span></div>
                  <div className="panel-info-item"><span className="panel-label">Criada em</span><span className="panel-value">{campaign?.createdAt?new Date(campaign.createdAt).toLocaleDateString('pt-BR'):'—'}</span></div>
                </div>
                <div className="panel-members-preview">
                  <span className="panel-label">Jogadores</span>
                  <div className="panel-members-row">
                    {members.map(m=>(
                      <div key={m.id} className="panel-member-chip">
                        {m.role==='MESTRE'?<Shield size={12} color="var(--primary)"/>:<User size={12}/>}
                        <span>{m.user?.nick}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="quick-actions-bar">
                <span className="qa-label">Ações Rápidas</span>
                <button className="qa-btn" onClick={()=>navigate('/Characters')}><Users size={15}/>Personagens</button>
                <button className="qa-btn" onClick={()=>navigate('/Items')}><Shield size={15}/>Itens</button>
                <button className="qa-btn" onClick={()=>navigate('/Spells')}><Wand2 size={15}/>Magias</button>
                <button className="qa-btn" onClick={()=>setActiveTab('notas')}><StickyNote size={15}/>Notas</button>
                {isMaster&&<button className="qa-btn" onClick={()=>setActiveTab('mundo')}><Network size={15}/>Mundo</button>}
              </div>

              {/* Grafo público no painel */}
              {neoPublicNodes.length>0&&(
                <div className="public-world-card">
                  <div className="content-section-header">
                    <h3><Globe size={14} style={{display:'inline',marginRight:6}}/>Mundo Revelado pelo Mestre</h3>
                    <span style={{fontSize:'0.72rem',color:'var(--muted)'}}>Visível para todos</span>
                  </div>
                  <NeoGraph nodes={neoPublicNodes} links={neoPublicLinks}/>
                  <div className="neo-nodes-grid" style={{marginTop:'0.8rem'}}>
                    {neoPublicNodes.map(node=>(
                      <div key={node.id} className="neo-node-card" style={{borderTopColor:NEO_COLORS[node.label]||'#666'}}>
                        <div className="neo-node-header"><span className="neo-node-type" style={{color:NEO_COLORS[node.label]}}>{node.label}</span></div>
                        <span className="neo-node-name">{node.name}</span>
                        {node.role&&<span className="neo-node-meta">{node.role}</span>}
                        {node.locationType&&<span className="neo-node-meta">{node.locationType}</span>}
                        {node.description&&<p className="neo-node-desc">{node.description.slice(0,120)}{node.description.length>120?'...':''}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── HISTÓRIA ───────────────────────────────────────── */}
          {activeTab==='historia'&&(
            <div className="game-content">
              <div className="static-card story-card">
                <div className="story-header">
                  <div>
                    <h3><BookOpen size={16} style={{display:'inline',marginRight:8}}/>História da Campanha</h3>
                    <div className="story-public-notice"><Globe size={12}/><span>Visível para todos os membros da mesa.</span></div>
                  </div>
                  {canEdit&&!storyEditing&&<button className="btn-glyph btn-sm" onClick={()=>setStoryEditing(true)}><Pencil size={13}/>Editar</button>}
                  {canEdit&&storyEditing&&(
                    <div style={{display:'flex',gap:'8px'}}>
                      <button className="btn-glyph btn-sm" onClick={handleStorySave} disabled={storySaving}><Save size={13}/>{storySaving?'Salvando...':'Salvar'}</button>
                      <button className="btn-outline btn-sm" onClick={()=>{setStoryEditing(false);setStoryContent(campaign?.story||'');}}>Cancelar</button>
                    </div>
                  )}
                </div>
                {canEdit&&storyEditing
                  ?<textarea className="story-textarea" value={storyContent} onChange={e=>setStoryContent(e.target.value)} placeholder="Narre os eventos já ocorridos..." rows={14}/>
                  :<div className="story-display">
                    {storyContent
                      ?storyContent.split('\n').map((l,i)=><p key={i}>{l||<br/>}</p>)
                      :<p className="story-empty">{canEdit?'Clique em Editar para começar.':'O Mestre ainda não registrou a história.'}</p>}
                  </div>
                }
              </div>
            </div>
          )}

          {/* ── CONTEÚDO ───────────────────────────────────────── */}
          {activeTab==='conteudo'&&(
            <div className="game-content">
              {[
                {label:'Personagens', icon:<Users size={14}/>, items:campaignChars, color:'#22c55e', type:'char',
                  sub:c=>`${c.race} • ${c.charClass} • Nv ${c.level}`, owner:c=>c.user?.nick, route:'/Characters'},
                {label:'Itens', icon:<Shield size={14}/>, items:campaignItems, color:'#3b82f6', type:'item',
                  sub:c=>`${c.type}${c.rarity?` • ${c.rarity}`:''}`, owner:()=>null, route:'/Items'},
                {label:'Magias', icon:<Wand2 size={14}/>, items:campaignSpells, color:'#f59e0b', type:'spell',
                  sub:c=>`${c.school}${c.level!==undefined?` • Nível ${c.level}`:''}`, owner:()=>null, route:'/Spells'},
              ].map(section=>(
                <div key={section.label} className="content-section-card">
                  <div className="content-section-header">
                    <h3>{section.icon}<span style={{marginLeft:7}}>{section.label} da Campanha</span></h3>
                    <button className="btn-glyph btn-sm" onClick={()=>navigate(section.route)}><Plus size={12}/>Criar</button>
                  </div>
                  {section.items.length>0
                    ?<div className="content-list">
                      {section.items.map(item=>{
                        const itemId=item.id||item._id?.toString();
                        const isOwner=item.userId===user?.id;
                        const canModify=isOwner||canEdit;
                        return(
                          <div key={itemId} className="content-list-item">
                            <span style={{color:section.color,display:'flex'}}>{section.icon}</span>
                            <div className="content-item-info">
                              <span className="content-item-name">{item.name}</span>
                              <span className="content-item-sub">{section.sub(item)}</span>
                            </div>
                            {section.owner(item)&&<span className="content-item-owner">@{section.owner(item)}</span>}
                            {canModify&&(
                              <button className="neo-icon-btn" title="Ver detalhes" onClick={()=>setDetailModal({type:section.type,item})}>
                                <Eye size={13}/>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    :<p className="empty-msg">Nenhum(a) {section.label.toLowerCase()} nesta campanha.</p>
                  }
                </div>
              ))}
            </div>
          )}

          {/* ── NOTAS (rich text, full area) ────────────────────── */}
          {activeTab==='notas'&&(
            <div className="notes-fullarea">
              <div className="notes-topbar">
                <div className="notes-title-row">
                  <StickyNote size={15}/><span>Minhas Anotações</span>
                  <span className="notes-privacy"><Lock size={10}/>Privado</span>
                </div>
                <span className={`notes-status ${noteSaved?'saved':'saving'}`}>{noteSaved?'✓ Salvo':'Salvando...'}</span>
              </div>
              <RichBar onCmd={execCmd}/>
              <div
                ref={noteRef}
                className="notes-editor"
                contentEditable
                suppressContentEditableWarning
                onInput={scheduleNoteSave}
                onBlur={saveNote}
                data-placeholder="Escreva suas anotações aqui... (salvo automaticamente)"
              />
            </div>
          )}

          {/* ── CONVERTER ──────────────────────────────────────── */}
          {activeTab==='converter'&&(
            <div className="game-content">
              <div className="static-card converter-card">
                <h3><Coins size={16} style={{display:'inline',marginRight:8}}/>Conversor de Moedas D&D</h3>
                <p className="converter-sub">Converta entre as cinco moedas do reino.</p>
                <div className="converter-input-row">
                  <input type="number" min={0} value={convAmount} onChange={e=>setConvAmount(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleConvert()} placeholder="Quantidade..." className="converter-input"/>
                  <select value={convFrom} onChange={e=>setConvFrom(e.target.value)} className="converter-select">
                    {Object.keys(COIN_RATES).map(c=><option key={c} value={c}>{COIN_NAMES[c]} ({c})</option>)}
                  </select>
                  <button className="btn-glyph" onClick={handleConvert}>Converter</button>
                </div>
                {convResults&&(
                  <div className="converter-results">
                    {Object.entries(convResults).map(([coin,val])=>(
                      <div key={coin} className="converter-result-row" style={{borderLeftColor:COIN_COLORS[coin]}}>
                        <span className="conv-coin-dot" style={{background:COIN_COLORS[coin]}}/>
                        <div className="conv-info"><span className="conv-name">{COIN_NAMES[coin]}</span><span className="conv-abbr">({coin})</span></div>
                        <span className="conv-value" style={{color:COIN_COLORS[coin]}}>{val}</span>
                      </div>
                    ))}
                    <div className="converter-rates"><GitFork size={11}/><span>1 PO = 10 PP = 100 PC = 0,1 PL = 2 PE</span></div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── MUNDO (Neo4j, só mestre) ─────────────────────── */}
          {activeTab==='mundo'&&isMaster&&(
            <div className="game-content neo-content">
              <div className="neo-toolbar">
                <div className="neo-filters">
                  <button className={`neo-filter-btn ${neoFilter===''?'active':''}`} onClick={()=>setNeoFilter('')}>Todos</button>
                  {NEO_TYPES.map(t=>(
                    <button key={t} className={`neo-filter-btn ${neoFilter===t?'active':''}`} style={{borderColor:NEO_COLORS[t]}} onClick={()=>setNeoFilter(neoFilter===t?'':t)}>{t}</button>
                  ))}
                </div>
                <div style={{display:'flex',gap:'8px'}}>
                  <button className="btn-glyph btn-sm" onClick={()=>{setNeoShowLink(!neoShowLink);setNeoShowForm(false);}}><Link2 size={13}/>Criar Relação</button>
                  <button className="btn-glyph btn-sm" onClick={()=>{setNeoShowForm(!neoShowForm);setNeoEditId(null);setNeoForm({type:'NPC',name:'',description:'',role:'',locationType:'',difficulty:'',cr:''});setNeoShowLink(false);}}><Plus size={13}/>Novo Elemento</button>
                </div>
              </div>

              {neoShowForm&&(
                <div className="neo-form-card">
                  <h4>{neoEditId?'Editar Elemento':'Novo Elemento'}</h4>
                  <div className="neo-form-row">
                    <select className="neo-select" value={neoForm.type} onChange={e=>setNeoForm(f=>({...f,type:e.target.value}))}>
                      {NEO_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
                    </select>
                    <input className="neo-input" placeholder="Nome *" value={neoForm.name} onChange={e=>setNeoForm(f=>({...f,name:e.target.value}))}/>
                  </div>
                  {neoForm.type==='NPC'      &&<input className="neo-input" placeholder="Função/Ocupação" value={neoForm.role} onChange={e=>setNeoForm(f=>({...f,role:e.target.value}))}/>}
                  {neoForm.type==='Boss'     &&<select className="neo-select" value={neoForm.difficulty} onChange={e=>setNeoForm(f=>({...f,difficulty:e.target.value}))}><option value="">Dificuldade...</option><option>Fácil</option><option>Médio</option><option>Difícil</option><option>Lendário</option></select>}
                  {neoForm.type==='Criatura' &&<input className="neo-input" placeholder="CR (ex: 5, 1/2...)" value={neoForm.cr} onChange={e=>setNeoForm(f=>({...f,cr:e.target.value}))}/>}
                  {neoForm.type==='Lugar'    &&<select className="neo-select" value={neoForm.locationType} onChange={e=>setNeoForm(f=>({...f,locationType:e.target.value}))}><option value="">Tipo de Lugar...</option><option>Cidade</option><option>Vila</option><option>Casa</option><option>Estabelecimento</option><option>Dungeon</option><option>Floresta</option><option>Montanha</option><option>Outro</option></select>}
                  <textarea className="neo-textarea" placeholder="Descrição detalhada..." value={neoForm.description} onChange={e=>setNeoForm(f=>({...f,description:e.target.value}))} rows={5}/>
                  <div style={{display:'flex',gap:'8px',justifyContent:'flex-end'}}>
                    <button className="btn-outline btn-sm" onClick={()=>{setNeoShowForm(false);setNeoEditId(null);}}>Cancelar</button>
                    <button className="btn-glyph btn-sm" onClick={handleNeoSubmit}><Save size={13}/>{neoEditId?'Salvar':'Criar'}</button>
                  </div>
                </div>
              )}

              {neoShowLink&&(
                <div className="neo-form-card">
                  <h4>Criar Relação Entre Elementos</h4>
                  <div className="neo-form-row">
                    <select className="neo-select" value={neoLinkForm.sourceId} onChange={e=>setNeoLinkForm(f=>({...f,sourceId:e.target.value}))}><option value="">Elemento A...</option>{neoNodes.map(n=><option key={n.id} value={n.id}>[{n.label}] {n.name}</option>)}</select>
                    <select className="neo-select" value={neoLinkForm.relType} onChange={e=>setNeoLinkForm(f=>({...f,relType:e.target.value}))}>{REL_TYPES.map(r=><option key={r} value={r}>{r.replace(/_/g,' ')}</option>)}</select>
                    <select className="neo-select" value={neoLinkForm.targetId} onChange={e=>setNeoLinkForm(f=>({...f,targetId:e.target.value}))}><option value="">Elemento B...</option>{neoNodes.map(n=><option key={n.id} value={n.id}>[{n.label}] {n.name}</option>)}</select>
                  </div>
                  <div style={{display:'flex',gap:'8px',justifyContent:'flex-end',marginTop:'12px'}}>
                    <button className="btn-outline btn-sm" onClick={()=>setNeoShowLink(false)}>Cancelar</button>
                    <button className="btn-glyph btn-sm" onClick={handleNeoLink}><Link2 size={13}/>Criar Relação</button>
                  </div>
                </div>
              )}

              {neoNodes.length>0&&(
                <div className="neo-graph-container">
                  <h4 className="neo-graph-title"><Network size={13}/>Grafo Completo (Mestre)</h4>
                  <NeoGraph nodes={neoNodes} links={neoLinks}/>
                </div>
              )}
              {neoPublicNodes.length>0&&(
                <div className="neo-graph-container" style={{borderColor:'rgba(34,197,94,0.25)'}}>
                  <h4 className="neo-graph-title" style={{color:'#22c55e'}}><Globe size={13}/>Grafo Público (visível para jogadores)</h4>
                  <NeoGraph nodes={neoPublicNodes} links={neoPublicLinks}/>
                </div>
              )}

              <div className="neo-nodes-grid">
                {neoNodes.length===0&&<p className="empty-msg">Nenhum elemento. Crie NPCs, Lugares, Bosses ou Criaturas.</p>}
                {neoNodes.map(node=>(
                  <div key={node.id} className="neo-node-card" style={{borderTopColor:NEO_COLORS[node.label]||'#666'}}>
                    <div className="neo-node-header">
                      <span className="neo-node-type" style={{color:NEO_COLORS[node.label]}}>{node.label}</span>
                      <div style={{display:'flex',gap:'5px'}}>
                        <button className={`neo-icon-btn ${node.publicVisible?'visible-on':''}`} title={node.publicVisible?'Ocultar dos jogadores':'Tornar visível para jogadores'} onClick={()=>handleNeoVisibility(node.id,node.publicVisible)}>
                          {node.publicVisible?<Globe size={12} color="#22c55e"/>:<EyeOff size={12}/>}
                        </button>
                        <button className="neo-icon-btn" title="Editar" onClick={()=>startEditNeo(node)}><Pencil size={12}/></button>
                        <button className="neo-icon-btn danger" title="Remover" onClick={()=>setNeoDelConfirm(node.id)}><Trash2 size={12}/></button>
                      </div>
                    </div>
                    <span className="neo-node-name">{node.name}</span>
                    {node.publicVisible&&<span className="neo-visibility-badge"><Globe size={10}/>Público</span>}
                    {node.role&&<span className="neo-node-meta">{node.role}</span>}
                    {node.locationType&&<span className="neo-node-meta">{node.locationType}</span>}
                    {node.difficulty&&<span className="neo-node-meta">Dificuldade: {node.difficulty}</span>}
                    {node.cr&&<span className="neo-node-meta">CR: {node.cr}</span>}
                    {node.description&&<p className="neo-node-desc">{node.description.slice(0,120)}{node.description.length>120?'...':''}</p>}
                    {neoLinks.filter(l=>l.source===node.id).length>0&&(
                      <div className="neo-node-rels">
                        {neoLinks.filter(l=>l.source===node.id).map((l,i)=>{
                          const t=neoNodes.find(n=>n.id===l.target);
                          return t?<span key={i} className="neo-rel-tag">{l.type.replace(/_/g,' ')} → {t.name}</span>:null;
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <Confirm isOpen={!!neoDelConfirm} onClose={()=>setNeoDelConfirm(null)} onConfirm={()=>handleNeoDelete(neoDelConfirm)} title="Remover Elemento" message="Remove o elemento e todas as suas relações. Confirmar?" confirmText="Remover"/>
            </div>
          )}
        </main>

        {/* ── Chat ── */}
        <aside className="chat-sidebar">
          <div className="chat-header">
            <MessageSquare size={16}/><span>Chat da Mesa</span>
            {isMaster&&<button className="chat-clear-btn" title="Limpar chat" onClick={async()=>{await fetch(`${API}/chat/${id}`,{method:'DELETE'});setMessages([]);}}><Trash2 size={13}/></button>}
          </div>
          <div className="chat-messages">
            <div className="chat-msg system"><span>Sistema:</span> Sessão em {campaign?.title||'...'}</div>
            {messages.map(msg=>(
              <div key={msg.id} className={`chat-msg ${msg.nick===user?.nick?'own':''}`}>
                <div className="chat-msg-header"><span className="chat-nick">{msg.nick}</span><span className="chat-time">{msg.time}</span></div>
                <p>{msg.text}</p>
              </div>
            ))}
            <div ref={chatEndRef}/>
          </div>
          <div className="chat-input-wrapper">
            <input value={message} onChange={e=>setMessage(e.target.value)} placeholder="Digite sua mensagem..." onKeyDown={e=>e.key==='Enter'&&handleSendMessage()}/>
            <button onClick={handleSendMessage} className="send-btn"><Send size={16}/></button>
          </div>
        </aside>

        {/* ── Members Drawer ── */}
        {isMembersOpen&&<div className="drawer-overlay" onClick={()=>setIsMembersOpen(false)}/>}
        <div className={`members-drawer ${isMembersOpen?'open':''}`}>
          <div className="drawer-header">
            <h3>{isMaster?'Configurações da Mesa':'Jogadores'}</h3>
            <button onClick={()=>setIsMembersOpen(false)}><X size={20}/></button>
          </div>

          {canEdit&&(
            <div className="drawer-summary-edit">
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'6px'}}>
                <span className="panel-label">Descrição da Campanha</span>
                {!summaryEditing
                  ?<button className="neo-icon-btn" onClick={()=>setSummaryEditing(true)}><Pencil size={13}/></button>
                  :<div style={{display:'flex',gap:'6px'}}>
                    <button className="btn-glyph btn-sm" onClick={handleSummarySave} disabled={summarySaving}><Save size={11}/>{summarySaving?'...':'Salvar'}</button>
                    <button className="btn-outline btn-sm" onClick={()=>{setSummaryEditing(false);setEditSummary(campaign?.summary||'');}}>X</button>
                  </div>
                }
              </div>
              {summaryEditing
                ?<textarea className="drawer-summary-textarea" value={editSummary} onChange={e=>setEditSummary(e.target.value)} rows={3} placeholder="Descrição visível na lista de campanhas..."/>
                :<p className="drawer-summary-text">{campaign?.summary||<em style={{color:'var(--muted)'}}>Sem descrição.</em>}</p>
              }
            </div>
          )}

          <div className="drawer-list">
            {members.map(m=>(
              <div key={m.id} className="member-row">
                {m.role==='MESTRE'?<Shield size={15} className="mestre-icon"/>:<User size={15}/>}
                <div className="member-info">
                  <span className="member-nick">{m.user?.nick}</span>
                  <span className="member-role">{m.role}</span>
                </div>
                {isMaster&&m.userId!==user?.id&&(
                  <div className="member-actions">
                    <select value={m.role} onChange={e=>handleUpdateMember(m.id,e.target.value)} className="role-select">
                      <option value="JOGADOR">Jogador</option><option value="ESPECTADOR">Espectador</option>
                    </select>
                    <button className="remove-btn" onClick={()=>handleUpdateMember(m.id,'REMOVE')}><X size={13}/></button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {isMaster&&(
            <>
              <Confirm isOpen={isDeleteModalOpen} onClose={()=>setIsDeleteModalOpen(false)} onConfirm={handleDeleteCampaign} title="Encerrar Campanha" message="Todos os dados da mesa serão perdidos para sempre." confirmText="Deletar Mesa"/>
              <button className="delete-campaign-btn" onClick={()=>setIsDeleteModalOpen(true)}>Deletar Campanha</button>
            </>
          )}
        </div>

        {/* ── Detail Modal ── */}
        {detailModal&&<DetailModal data={detailModal} onClose={()=>setDetailModal(null)} canEdit={canEdit} userId={user?.id} onNotify={setNotify} campaignId={id} onRefresh={()=>{const t=activeTab;setActiveTab('painel');setTimeout(()=>setActiveTab(t),50);}}/>}
      </div>
    </AnimatedPage>
  );
}

/* ── Detail Modal ─────────────────────────────────────────────────────── */
function DetailModal({ data, onClose, canEdit, userId, onNotify, onRefresh }) {
  const { type, item } = data;
  const [delConfirm, setDelConfirm] = useState(false);
  const isOwner   = item.userId===userId;
  const canModify = isOwner||canEdit;

  const handleDelete = async () => {
    try {
      const url = type==='char' ? `${API}/characters/${item.id}` : type==='item' ? `${API}/items/${item._id}` : `${API}/spells/${item._id}`;
      const r = await fetch(url, { method:'DELETE' });
      if (r.ok) { onNotify({message:'Removido!',type:'success'}); onClose(); onRefresh(); }
      else onNotify({message:'Erro ao remover.',type:'error'});
    } catch { onNotify({message:'Erro de conexão.',type:'error'}); }
    setDelConfirm(false);
  };

  const color = type==='char'?'#22c55e':type==='item'?'#3b82f6':'#f59e0b';
  const label = type==='char'?'Personagem':type==='item'?'Item':'Magia';

  const fields = type==='char' ? [
    ['Raça',item.race],['Classe',item.charClass],['Nível',item.level],
    ['HP',item.hp],['Força',item.strength],['Destreza',item.dexterity],
    ['Constituição',item.constitution],['Inteligência',item.intelligence],['Sabedoria',item.wisdom],['Carisma',item.charisma],
  ] : type==='item' ? [
    ['Tipo',item.type],['Raridade',item.rarity],['Dano',item.damage],['Peso',item.weight],['Valor',item.value],
  ] : [
    ['Escola',item.school],['Nível',item.level],['Alcance',item.range],['Duração',item.duration],['Componentes',item.components],
  ];

  return (
    <div className="detail-modal-overlay" onClick={onClose}>
      <div className="detail-modal-box" onClick={e=>e.stopPropagation()}>
        <div className="detail-modal-header" style={{borderTopColor:color}}>
          <div><span className="neo-node-type" style={{color}}>{label}</span><h2 className="detail-modal-title">{item.name}</h2></div>
          <button className="neo-icon-btn" onClick={onClose}><X size={18}/></button>
        </div>
        <div className="detail-modal-body">
          <div className="detail-fields-grid">
            {fields.filter(([,v])=>v!=null&&v!=='').map(([l,v])=>(
              <div key={l} className="detail-field"><span className="panel-label">{l}</span><span className="panel-value">{v}</span></div>
            ))}
          </div>
          {(item.backstory||item.description)&&(
            <div className="detail-description">
              <span className="panel-label">{type==='char'?'Backstory':'Descrição'}</span>
              <p>{item.backstory||item.description}</p>
            </div>
          )}
        </div>
        {canModify&&(
          <div className="detail-modal-footer">
            <button className="btn-outline btn-sm" style={{color:'#ef4444',borderColor:'rgba(239,68,68,0.3)'}} onClick={()=>setDelConfirm(true)}><Trash2 size={13}/>Excluir</button>
            <Confirm isOpen={delConfirm} onClose={()=>setDelConfirm(false)} onConfirm={handleDelete} title={`Excluir ${label}`} message="Esta ação não pode ser desfeita." confirmText="Excluir"/>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── NeoGraph SVG ─────────────────────────────────────────────────────── */
function NeoGraph({ nodes, links }) {
  const W=600, H=260;
  const positions = {};
  nodes.forEach((n,i)=>{
    const angle=(2*Math.PI*i)/Math.max(nodes.length,1);
    positions[n.id]={x:W/2+(W*0.36)*Math.cos(angle),y:H/2+(H*0.36)*Math.sin(angle)};
  });
  return(
    <svg viewBox={`0 0 ${W} ${H}`} className="neo-graph-svg">
      <defs><marker id="arr" markerWidth="7" markerHeight="7" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#555"/></marker></defs>
      {links.map((l,i)=>{
        const s=positions[l.source],t=positions[l.target];
        if(!s||!t)return null;
        return(<g key={i}><line x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke="#444" strokeWidth={1.5} markerEnd="url(#arr)"/><text x={(s.x+t.x)/2} y={(s.y+t.y)/2} textAnchor="middle" fontSize={8} fill="#666" dy={-4}>{l.type.replace(/_/g,' ')}</text></g>);
      })}
      {nodes.map(n=>{
        const p=positions[n.id]; if(!p)return null;
        const c=NEO_COLORS[n.label]||'#888';
        return(<g key={n.id}><circle cx={p.x} cy={p.y} r={22} fill={c+'22'} stroke={c} strokeWidth={2}/><text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" fontSize={9} fill="#fff" fontWeight="700">{(n.name||'').slice(0,8)}</text><text x={p.x} y={p.y+30} textAnchor="middle" fontSize={8} fill={c}>{n.label}</text></g>);
      })}
    </svg>
  );
}
