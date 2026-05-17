import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Star, Sword, House, Users, Shield, X, LogOut, Plus, Pencil, Trash2, Wand2, Link2 } from 'lucide-react';
import AnimatedPage from "./AnimatedPage";
import Notification from "./components/Notification";
import Confirm from "./components/Confirm";
import DetailModal from "./components/DetailModal";
import "./styles/dashboard.css";
import "./styles/standart.css";
import "./styles/crud-pages.css";

const ESCOLAS    = ["Abjuração","Adivinhação","Conjuração","Encantamento","Evocação","Ilusão","Necromancia","Transmutação"];
const ALCANCES   = ["Pessoal","Toque","1,5m","9m","18m","36m","90m","150m","300m","Visão","Ilimitado"];
const DURAÇÕES   = ["Instantânea","1 rodada","1 minuto","10 minutos","1 hora","8 horas","24 horas","Até dissipar","Concentração"];
const COMPONENTES= ["V","S","M"];

const EMPTY = {
  name:'', level:0, school:'', castingTime:'', range:'', duration:'',
  components:[], areaType:'', areaSize:'', damage:'', saveType:'',
  description:'', ritual:false, concentration:false, campaignId:''
};

const levelLabel = l => l === 0 ? 'Truque' : `${l}º Círculo`;
const levelColor = l => {
  if (l === 0) return '#9ca3af';
  if (l <= 2)  return '#22c55e';
  if (l <= 4)  return '#3b82f6';
  if (l <= 6)  return '#a855f7';
  return '#ef4444';
};

const Spells = () => {
  const [isOpen,       setIsOpen]       = useState(false);
  const [spells,       setSpells]       = useState([]);
  const [campaigns,    setCampaigns]    = useState([]);
  const [showForm,     setShowForm]     = useState(false);
  const [formData,     setFormData]     = useState(EMPTY);
  const [editingId,    setEditingId]    = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [modalItem,    setModalItem]    = useState(null);
  const [notify,       setNotify]       = useState({ message:'', type:'' });

  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const menuItems = [
    { name: 'Início',      icon: <House  size={20} />, path: '/Dashboard'  },
    { name: 'Campanhas',   icon: <Sword  size={20} />, path: '/Campaign'   },
    { name: 'Personagens', icon: <Users  size={20} />, path: '/Characters' },
    { name: 'Itens',       icon: <Shield size={20} />, path: '/Items'      },
    { name: 'Talentos',    icon: <Star   size={20} />, path: '/Talents'    },
  ];

  const loadData = async () => {
    if (!user?.id) return;
    try {
      const r1 = await fetch(`http://localhost:3001/spells?userId=${user.id}`);
      const d1 = await r1.json();
      setSpells(Array.isArray(d1) ? d1 : []);
    } catch { setSpells([]); }
    try {
      const r2 = await fetch(`http://localhost:3001/user-campaigns/${user.id}`);
      const d2 = await r2.json();
      setCampaigns(Array.isArray(d2) ? d2 : []);
    } catch { setCampaigns([]); }
  };

  useEffect(() => { loadData(); }, []);

  const handleSave = async () => {
    if (!formData.name || !formData.school) {
      setNotify({ message: 'Preencha nome e escola!', type: 'error' }); return;
    }
    try {
      const method = editingId ? 'PUT' : 'POST';
      const url    = editingId ? `http://localhost:3001/spells/${editingId}` : `http://localhost:3001/spells`;
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, userId: user.id, level: Number(formData.level) }),
      });
      if (res.ok) {
        setNotify({ message: editingId ? 'Magia atualizada!' : 'Magia criada!', type: 'success' });
        setFormData(EMPTY); setEditingId(null); setShowForm(false); loadData();
      } else {
        const err = await res.json();
        setNotify({ message: err.error || 'Erro ao salvar.', type: 'error' });
      }
    } catch { setNotify({ message: 'Servidor offline.', type: 'error' }); }
  };

  const handleEdit = (spell) => {
    setFormData({ ...spell, components: spell.components || [], campaignId: spell.campaignId || '' });
    setEditingId(spell._id || spell.id); setShowForm(true); setModalItem(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`http://localhost:3001/spells/${deleteTarget}`, { method: 'DELETE' });
      if (res.ok) { setNotify({ message: 'Magia removida.', type: 'success' }); loadData(); }
    } catch { setNotify({ message: 'Erro ao deletar.', type: 'error' }); }
    setDeleteTarget(null);
  };

  const f = (key, val) => setFormData(p => ({ ...p, [key]: val }));
  const toggleComp = c => setFormData(p => ({
    ...p,
    components: p.components.includes(c) ? p.components.filter(x => x !== c) : [...p.components, c]
  }));

  const campaignName = (id) => {
    const m = campaigns.find(c => c.campaign.id === id);
    return m ? m.campaign.title : 'Campanha vinculada';
  };

  const spellModalSections = (spell) => [{
    title: 'Ficha da Magia',
    content: (
      <>
        <div className="modal-tags">
          <span className="role-tag" style={{ color: levelColor(spell.level), background: `${levelColor(spell.level)}18` }}>
            {levelLabel(spell.level)}
          </span>
          {spell.school && <span className="role-tag secondary">{spell.school}</span>}
          {spell.concentration && <span className="role-tag" style={{ color:'#f59e0b', background:'#f59e0b18' }}>Concentração</span>}
          {spell.ritual        && <span className="role-tag" style={{ color:'#22c55e', background:'#22c55e18' }}>Ritual</span>}
        </div>
        <div className="attr-row" style={{ marginTop:'1rem', flexWrap:'wrap' }}>
          {spell.castingTime && <div className="attr-pill"><span className="attr-label">Conjuração</span><span className="attr-val-sm">{spell.castingTime}</span></div>}
          {spell.range       && <div className="attr-pill"><span className="attr-label">Alcance</span><span className="attr-val-sm">{spell.range}</span></div>}
          {spell.duration    && <div className="attr-pill"><span className="attr-label">Duração</span><span className="attr-val-sm">{spell.duration}</span></div>}
          {spell.damage      && <div className="attr-pill"><span className="attr-label">Dano</span><span className="attr-val-sm">{spell.damage}</span></div>}
          {spell.saveType    && <div className="attr-pill"><span className="attr-label">Salvaguarda</span><span className="attr-val-sm">{spell.saveType}</span></div>}
          {spell.areaType    && <div className="attr-pill"><span className="attr-label">Área</span><span className="attr-val-sm">{spell.areaType}{spell.areaSize ? ` (${spell.areaSize})` : ''}</span></div>}
        </div>
        {spell.components?.length > 0 && (
          <div className="tag-row" style={{ marginTop:'0.8rem' }}>
            {spell.components.map(c => <span className="prop-tag" key={c}>{c === 'V' ? 'Verbal' : c === 'S' ? 'Somático' : 'Material'}</span>)}
          </div>
        )}
        {spell.description && <p className="backstory-text" style={{ marginTop:'0.8rem' }}>"{spell.description}"</p>}
        {spell.campaignId && <p className="linked-campaign" style={{ marginTop:'0.6rem' }}><Link2 size={12} /> {campaignName(spell.campaignId)}</p>}
      </>
    )
  }];

  return (
    <AnimatedPage>
      <Notification message={notify.message} type={notify.type} onClose={() => setNotify({ message:'', type:'' })} />
      <Confirm isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Remover Magia" message="Tem certeza? A magia será excluída permanentemente." confirmText="Deletar" />
      {modalItem && (
        <DetailModal
          title={modalItem.name}
          subtitle={`${levelLabel(modalItem.level)} · ${modalItem.school}`}
          sections={spellModalSections(modalItem)}
          onClose={() => setModalItem(null)}
          onEdit={() => handleEdit(modalItem)}
          onDelete={() => { setDeleteTarget(modalItem._id || modalItem.id); setModalItem(null); }}
        />
      )}

      <div className="dashboard-wrapper">
        <button className="menu-trigger" onClick={() => setIsOpen(!isOpen)}><Menu size={28} /></button>
        <aside className={`sidebar ${isOpen ? 'active' : ''}`}>
          <div className="sidebar-header">
            <span className="logo-sidebar">Glyph</span>
            <button className="close-btn" onClick={() => setIsOpen(false)}><X size={20} /></button>
          </div>
          <nav className="sidebar-nav">
            {menuItems.map(item => (
              <Link key={item.name} to={item.path} className="nav-item" onClick={() => setIsOpen(false)}>
                <span className="icon-wrapper">{item.icon}</span>{item.name}
              </Link>
            ))}
          </nav>
          <div className="sidebar-footer">
            <button className="logout-btn" onClick={() => { localStorage.removeItem("user"); navigate('/Home'); }}>
              <LogOut size={20} />Sair da Conta
            </button>
          </div>
        </aside>
        {isOpen && <div className="overlay" onClick={() => setIsOpen(false)} />}

        <main className="main-content">
          <header className="hero-dashboard">
            <div className="badge">Painel de Controle</div>
            <h1>Magias</h1>
            <p>Registre feitiços, truques e encantamentos.</p>
          </header>

          <div className="crud-top-bar">
            <button className="btn-glyph icon-left" onClick={() => { setShowForm(!showForm); setEditingId(null); setFormData(EMPTY); }}>
              {showForm ? <X size={16} /> : <Plus size={16} />}
              {showForm ? 'Cancelar' : 'Nova Magia'}
            </button>
          </div>

          <AnimatePresence>
            {showForm && (
              <motion.div className="static-card crud-form"
                initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
                <h3>{editingId ? 'Editar Magia' : 'Nova Magia'}</h3>
                <div className="form-grid">
                  <div className="form-field span-2">
                    <label>Nome</label>
                    <input value={formData.name} onChange={e => f('name', e.target.value)} placeholder="Nome da magia" />
                  </div>
                  <div className="form-field">
                    <label>Nível</label>
                    <select value={formData.level} onChange={e => f('level', e.target.value)}>
                      <option value={0}>Truque (0)</option>
                      {[1,2,3,4,5,6,7,8,9].map(n => <option key={n} value={n}>{n}º Círculo</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Escola</label>
                    <select value={formData.school} onChange={e => f('school', e.target.value)}>
                      <option value="">Selecione...</option>
                      {ESCOLAS.map(e => <option key={e}>{e}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Tempo de Conjuração</label>
                    <input value={formData.castingTime} onChange={e => f('castingTime', e.target.value)} placeholder="ex: 1 ação" />
                  </div>
                  <div className="form-field">
                    <label>Alcance</label>
                    <select value={formData.range} onChange={e => f('range', e.target.value)}>
                      <option value="">Selecione...</option>
                      {ALCANCES.map(a => <option key={a}>{a}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Duração</label>
                    <select value={formData.duration} onChange={e => f('duration', e.target.value)}>
                      <option value="">Selecione...</option>
                      {DURAÇÕES.map(d => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Dano / Efeito</label>
                    <input value={formData.damage} onChange={e => f('damage', e.target.value)} placeholder="ex: 8d6 fogo" />
                  </div>
                  <div className="form-field">
                    <label>Tipo de Área</label>
                    <input value={formData.areaType} onChange={e => f('areaType', e.target.value)} placeholder="ex: Cone, Esfera" />
                  </div>
                  <div className="form-field">
                    <label>Tamanho da Área</label>
                    <input value={formData.areaSize} onChange={e => f('areaSize', e.target.value)} placeholder="ex: 9m de raio" />
                  </div>
                  <div className="form-field">
                    <label>Salvaguarda</label>
                    <input value={formData.saveType} onChange={e => f('saveType', e.target.value)} placeholder="ex: Destreza" />
                  </div>
                </div>

                <p className="form-section-label">Componentes</p>
                <div className="spell-toggle-row">
                  {COMPONENTES.map(c => (
                    <button key={c} type="button"
                      className={`spell-toggle ${formData.components.includes(c) ? 'active' : ''}`}
                      onClick={() => toggleComp(c)}>
                      {c === 'V' ? 'Verbal' : c === 'S' ? 'Somático' : 'Material'}
                    </button>
                  ))}
                  <button type="button"
                    className={`spell-toggle ${formData.ritual ? 'active gold' : ''}`}
                    onClick={() => f('ritual', !formData.ritual)}>
                    Ritual
                  </button>
                  <button type="button"
                    className={`spell-toggle ${formData.concentration ? 'active amber' : ''}`}
                    onClick={() => f('concentration', !formData.concentration)}>
                    Concentração
                  </button>
                </div>

                <div className="form-field" style={{ marginTop:'1rem' }}>
                  <label>Descrição</label>
                  <textarea rows={4} value={formData.description} onChange={e => f('description', e.target.value)} placeholder="Descreva os efeitos da magia..." />
                </div>
                <div className="form-field">
                  <label><Link2 size={14} style={{display:'inline',marginRight:'6px'}} />Vincular a uma Campanha (opcional)</label>
                  <select value={formData.campaignId} onChange={e => f('campaignId', e.target.value)}>
                    <option value="">Sem campanha (visível só para mim)</option>
                    {campaigns.map(m => <option key={m.campaign.id} value={m.campaign.id}>{m.campaign.title}</option>)}
                  </select>
                </div>
                <div className="form-actions">
                  <button className="btn-glyph" onClick={handleSave}>{editingId ? 'Salvar Alterações' : 'Criar Magia'}</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <section className="list-section">
            <div className="campaign-grid-static">
              {spells.length > 0 ? spells.map((spell, i) => {
                const spellId = spell._id || spell.id;
                return (
                  <motion.div key={spellId} className="crud-item"
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}>
                    <div className="crud-item-main" onClick={() => setModalItem(spell)}>
                      <div className="info">
                        <Wand2 size={18} color="var(--primary)" />
                        <span className="name">{spell.name}</span>
                        <span className="role-tag" style={{ color: levelColor(spell.level), background: `${levelColor(spell.level)}18` }}>
                          {levelLabel(spell.level)}
                        </span>
                        {spell.school && <span className="role-tag secondary">{spell.school}</span>}
                      </div>
                      <div className="right-info">
                        {spell.concentration && <span className="code">Conc.</span>}
                        {spell.ritual        && <span className="code">Ritual</span>}
                        <button className="icon-action" onClick={e => { e.stopPropagation(); handleEdit(spell); }}><Pencil size={15} /></button>
                        <button className="icon-action danger" onClick={e => { e.stopPropagation(); setDeleteTarget(spellId); }}><Trash2 size={15} /></button>
                      </div>
                    </div>
                  </motion.div>
                );
              }) : (
                <p className="empty-msg">Nenhuma magia registrada. Abra o grimório!</p>
              )}
            </div>
          </section>
        </main>
      </div>
    </AnimatedPage>
  );
};

export default Spells;
