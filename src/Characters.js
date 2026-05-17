import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Star, Sword, House, Shield, Wand2, X, LogOut, Plus, Pencil, Trash2, User, Link2 } from 'lucide-react';
import AnimatedPage from "./AnimatedPage";
import Notification from "./components/Notification";
import Confirm from "./components/Confirm";
import DetailModal from "./components/DetailModal";
import "./styles/dashboard.css";
import "./styles/standart.css";
import "./styles/crud-pages.css";

const CLASSES = ["Bárbaro","Bardo","Clérigo","Druida","Guerreiro","Ladino","Mago","Monge","Paladino","Patrulheiro","Feiticeiro","Bruxo"];
const RACAS   = ["Humano","Elfo","Anão","Halfling","Gnomo","Meio-Elfo","Meio-Orc","Tiefling","Draconato"];
const ATTRS   = [['strength','Força'],['dexterity','Destreza'],['constitution','Constituição'],['intelligence','Inteligência'],['wisdom','Sabedoria'],['charisma','Carisma']];

const EMPTY = { name:'', race:'', charClass:'', level:1, hp:'', strength:'', dexterity:'', constitution:'', intelligence:'', wisdom:'', charisma:'', backstory:'', campaignId:'' };

const mod = v => { const m = Math.floor((Number(v) - 10) / 2); return (m >= 0 ? '+' : '') + m; };

const Characters = () => {
  const [isOpen,       setIsOpen]       = useState(false);
  const [characters,   setCharacters]   = useState([]);
  const [campaigns,    setCampaigns]    = useState([]);
  const [showForm,     setShowForm]     = useState(false);
  const [formData,     setFormData]     = useState(EMPTY);
  const [editingId,    setEditingId]    = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [modalItem,    setModalItem]    = useState(null);
  const [notify,       setNotify]       = useState({ message: '', type: '' });

  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const menuItems = [
    { name: 'Início',    icon: <House  size={20} />, path: '/Dashboard' },
    { name: 'Campanhas', icon: <Sword  size={20} />, path: '/Campaign'  },
    { name: 'Itens',     icon: <Shield size={20} />, path: '/Items'     },
    { name: 'Magias',    icon: <Wand2  size={20} />, path: '/Spells'    },
    { name: 'Talentos', icon: <Star  size={20} />, path: '/Talents' },
  ];

  const load = async () => {
    if (!user?.id) return;
    try {
      const [cRes, mRes] = await Promise.all([
        fetch(`http://localhost:3001/characters?userId=${user.id}`),
        fetch(`http://localhost:3001/user-campaigns/${user.id}`)
      ]);
      setCharacters(Array.isArray(await cRes.json()) ? await (await fetch(`http://localhost:3001/characters?userId=${user.id}`)).json() : []);
      setCampaigns(Array.isArray(await mRes.json()) ? await (await fetch(`http://localhost:3001/user-campaigns/${user.id}`)).json() : []);
    } catch { }
  };

  // Load simpler
  const loadData = async () => {
    if (!user?.id) return;
    try {
      const r1 = await fetch(`http://localhost:3001/characters?userId=${user.id}`);
      const d1 = await r1.json();
      setCharacters(Array.isArray(d1) ? d1 : []);
    } catch { setCharacters([]); }
    try {
      const r2 = await fetch(`http://localhost:3001/user-campaigns/${user.id}`);
      const d2 = await r2.json();
      setCampaigns(Array.isArray(d2) ? d2 : []);
    } catch { setCampaigns([]); }
  };

  useEffect(() => { loadData(); }, []);

  const handleSave = async () => {
    if (!formData.name || !formData.race || !formData.charClass) {
      setNotify({ message: 'Preencha nome, raça e classe!', type: 'error' }); return;
    }
    try {
      const method = editingId ? 'PUT' : 'POST';
      const url    = editingId ? `http://localhost:3001/characters/${editingId}` : `http://localhost:3001/characters`;
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, userId: user.id, level: Number(formData.level) }),
      });
      if (res.ok) {
        setNotify({ message: editingId ? 'Personagem atualizado!' : 'Personagem criado!', type: 'success' });
        setFormData(EMPTY); setEditingId(null); setShowForm(false); loadData();
      } else {
        const err = await res.json();
        setNotify({ message: err.error || 'Erro ao salvar.', type: 'error' });
      }
    } catch { setNotify({ message: 'Servidor offline.', type: 'error' }); }
  };

  const handleEdit = (char) => {
    setFormData({ ...char, charClass: char.charClass || '' });
    setEditingId(char.id); setShowForm(true); setModalItem(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`http://localhost:3001/characters/${deleteTarget}`, { method: 'DELETE' });
      if (res.ok) { setNotify({ message: 'Personagem removido.', type: 'success' }); loadData(); }
    } catch { setNotify({ message: 'Erro ao deletar.', type: 'error' }); }
    setDeleteTarget(null);
  };

  const f = (key, val) => setFormData(p => ({ ...p, [key]: val }));

  const campaignName = (id) => {
    const m = campaigns.find(c => c.campaign.id === id);
    return m ? m.campaign.title : null;
  };

  // ── Detail Modal content ──
  const charModalSections = (char) => [
    {
      title: 'Ficha',
      content: (
        <>
          <div className="modal-tags">
            <span className="role-tag">{char.race}</span>
            <span className="role-tag secondary">{char.charClass}</span>
            <span className="role-tag">Nível {char.level}</span>
          </div>
          <div className="modal-attr-grid">
            <div className="modal-attr-big">
              <span className="attr-label">HP</span>
              <span className="attr-val">{char.hp ?? '—'}</span>
            </div>
            {ATTRS.map(([key, label]) => (
              <div className="modal-attr" key={key}>
                <span className="attr-label">{label.slice(0,3)}</span>
                <span className="attr-val">{char[key] ?? '—'}</span>
                {char[key] && <span className="attr-mod">{mod(char[key])}</span>}
              </div>
            ))}
          </div>
          {char.backstory && <p className="backstory-text">"{char.backstory}"</p>}
          {char.campaignId && <p className="linked-campaign"><Link2 size={12} /> {campaignName(char.campaignId) || 'Campanha vinculada'}</p>}
        </>
      )
    }
  ];

  return (
    <AnimatedPage>
      <Notification message={notify.message} type={notify.type} onClose={() => setNotify({ message: '', type: '' })} />
      <Confirm isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Remover Personagem" message="Tem certeza? O personagem será excluído permanentemente." confirmText="Deletar" />
      {modalItem && (
        <DetailModal
          title={modalItem.name}
          subtitle={`${modalItem.race} • ${modalItem.charClass}`}
          sections={charModalSections(modalItem)}
          onClose={() => setModalItem(null)}
          onEdit={() => handleEdit(modalItem)}
          onDelete={() => { setDeleteTarget(modalItem.id); setModalItem(null); }}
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
            <h1>Personagens</h1>
            <p>Crie e gerencie seus aventureiros.</p>
          </header>

          <div className="crud-top-bar">
            <button className="btn-glyph icon-left" onClick={() => { setShowForm(!showForm); setEditingId(null); setFormData(EMPTY); }}>
              {showForm ? <X size={16} /> : <Plus size={16} />}
              {showForm ? 'Cancelar' : 'Novo Personagem'}
            </button>
          </div>

          <AnimatePresence>
            {showForm && (
              <motion.div className="static-card crud-form"
                initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
                <h3>{editingId ? 'Editar Personagem' : 'Novo Personagem'}</h3>

                <div className="form-grid">
                  <div className="form-field span-2">
                    <label>Nome</label>
                    <input value={formData.name} onChange={e => f('name', e.target.value)} placeholder="Nome do personagem" />
                  </div>
                  <div className="form-field">
                    <label>Raça</label>
                    <select value={formData.race} onChange={e => f('race', e.target.value)}>
                      <option value="">Selecione...</option>
                      {RACAS.map(r => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Classe</label>
                    <select value={formData.charClass} onChange={e => f('charClass', e.target.value)}>
                      <option value="">Selecione...</option>
                      {CLASSES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Nível</label>
                    <input type="number" min={1} max={20} value={formData.level} onChange={e => f('level', e.target.value)} />
                  </div>
                  <div className="form-field">
                    <label>HP Máximo</label>
                    <input type="number" min={1} value={formData.hp} onChange={e => f('hp', e.target.value)} placeholder="ex: 45" />
                  </div>
                </div>

                <p className="form-section-label">Atributos</p>
                <div className="form-grid attr-input-grid">
                  {ATTRS.map(([key, label]) => (
                    <div className="attr-input-field" key={key}>
                      <label className="attr-input-label">{label}</label>
                      <input
                        type="number" min={1} max={30}
                        value={formData[key]} placeholder="10"
                        onChange={e => f(key, e.target.value)}
                        className="attr-input"
                      />
                      <span className="attr-input-mod">
                        {formData[key] ? mod(formData[key]) : '—'}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="form-field" style={{ marginTop: '1.2rem' }}>
                  <label>Backstory</label>
                  <textarea rows={3} value={formData.backstory} onChange={e => f('backstory', e.target.value)} placeholder="Conte a origem do personagem..." />
                </div>

                <div className="form-field">
                  <label><Link2 size={14} style={{display:'inline',marginRight:'6px'}} />Vincular a Campanha (opcional)</label>
                  <select value={formData.campaignId} onChange={e => f('campaignId', e.target.value)}>
                    <option value="">Sem campanha</option>
                    {campaigns.map(m => (
                      <option key={m.campaign.id} value={m.campaign.id}>{m.campaign.title}</option>
                    ))}
                  </select>
                </div>

                <div className="form-actions">
                  <button className="btn-glyph" onClick={handleSave}>{editingId ? 'Salvar Alterações' : 'Criar Personagem'}</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <section className="list-section">
            <div className="campaign-grid-static">
              {characters.length > 0 ? characters.map((char, i) => (
                <motion.div key={char.id} className="crud-item"
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}>
                  <div className="crud-item-main" onClick={() => setModalItem(char)}>
                    <div className="info">
                      <User size={18} color="var(--primary)" />
                      <span className="name">{char.name}</span>
                      <span className="role-tag">{char.race}</span>
                      <span className="role-tag secondary">{char.charClass}</span>
                    </div>
                    <div className="right-info">
                      <span className="code">Nv {char.level}</span>
                      <button className="icon-action" onClick={e => { e.stopPropagation(); handleEdit(char); }}><Pencil size={15} /></button>
                      <button className="icon-action danger" onClick={e => { e.stopPropagation(); setDeleteTarget(char.id); }}><Trash2 size={15} /></button>
                    </div>
                  </div>
                </motion.div>
              )) : (
                <p className="empty-msg">Nenhum personagem criado ainda. Comece sua jornada!</p>
              )}
            </div>
          </section>
        </main>
      </div>
    </AnimatedPage>
  );
};

export default Characters;
