import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Sword, House, Users, Wand2, X, LogOut, Plus, Pencil, Trash2, Shield, Star, Link2, Zap, BookOpen } from 'lucide-react';
import AnimatedPage from "./AnimatedPage";
import Notification from "./components/Notification";
import Confirm from "./components/Confirm";
import DetailModal from "./components/DetailModal";
import "./styles/dashboard.css";
import "./styles/standart.css";
import "./styles/crud-pages.css";

const TIPOS = [
  "Combate", "Magia", "Furtividade", "Social", "Exploração",
  "Aprimoramento de Classe", "Racial", "Épico", "Outros"
];

const PREREQS = ["Nenhum", "Nível 4", "Nível 8", "Nível 12", "Nível 16", "Nível 20", "Habilidade específica"];

const EMPTY = {
  name: '', type: '', prerequisite: '', source: '',
  description: '', effect: '', flavor: '', campaignId: ''
};

const typeColor = (t) => ({
  'Combate':                '#ef4444',
  'Magia':                  '#a855f7',
  'Furtividade':            '#22c55e',
  'Social':                 '#f59e0b',
  'Exploração':             '#3b82f6',
  'Aprimoramento de Classe':'#67e8f9',
  'Racial':                 '#fb923c',
  'Épico':                  '#f59e0b',
  'Outros':                 '#9ca3af',
})[t] || '#9ca3af';

const typeIcon = (t) => {
  if (t === 'Combate')   return <Sword size={16} />;
  if (t === 'Magia')     return <Wand2 size={16} />;
  if (t === 'Épico')     return <Star  size={16} />;
  return <Zap size={16} />;
};

const Talents = () => {
  const [isOpen,       setIsOpen]       = useState(false);
  const [talents,      setTalents]      = useState([]);
  const [campaigns,    setCampaigns]    = useState([]);
  const [showForm,     setShowForm]     = useState(false);
  const [formData,     setFormData]     = useState(EMPTY);
  const [editingId,    setEditingId]    = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [modalItem,    setModalItem]    = useState(null);
  const [filterType,   setFilterType]   = useState('');
  const [notify,       setNotify]       = useState({ message: '', type: '' });

  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const menuItems = [
    { name: 'Início',      icon: <House  size={20} />, path: '/Dashboard'  },
    { name: 'Campanhas',   icon: <Sword  size={20} />, path: '/Campaign'   },
    { name: 'Personagens', icon: <Users  size={20} />, path: '/Characters' },
    { name: 'Itens',       icon: <Shield size={20} />, path: '/Items'      },
    { name: 'Magias',      icon: <Wand2  size={20} />, path: '/Spells'     },
  ];

  const loadData = async () => {
    if (!user?.id) return;
    try {
      const r1 = await fetch(`http://localhost:3001/talents?userId=${user.id}`);
      const d1 = await r1.json();
      setTalents(Array.isArray(d1) ? d1 : []);
    } catch { setTalents([]); }
    try {
      const r2 = await fetch(`http://localhost:3001/user-campaigns/${user.id}`);
      const d2 = await r2.json();
      setCampaigns(Array.isArray(d2) ? d2 : []);
    } catch { setCampaigns([]); }
  };

  useEffect(() => { loadData(); }, []);

  const handleSave = async () => {
    if (!formData.name || !formData.type) {
      setNotify({ message: 'Preencha nome e tipo!', type: 'error' }); return;
    }
    try {
      const method = editingId ? 'PUT' : 'POST';
      const url    = editingId ? `http://localhost:3001/talents/${editingId}` : `http://localhost:3001/talents`;
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, userId: user.id }),
      });
      if (res.ok) {
        setNotify({ message: editingId ? 'Talento atualizado!' : 'Talento criado!', type: 'success' });
        setFormData(EMPTY); setEditingId(null); setShowForm(false); loadData();
      } else {
        const err = await res.json();
        setNotify({ message: err.error || 'Erro ao salvar.', type: 'error' });
      }
    } catch { setNotify({ message: 'Servidor offline.', type: 'error' }); }
  };

  const handleEdit = (talent) => {
    setFormData({ ...talent, campaignId: talent.campaignId || '' });
    setEditingId(talent._id || talent.id); setShowForm(true); setModalItem(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`http://localhost:3001/talents/${deleteTarget}`, { method: 'DELETE' });
      if (res.ok) { setNotify({ message: 'Talento removido.', type: 'success' }); loadData(); }
    } catch { setNotify({ message: 'Erro ao deletar.', type: 'error' }); }
    setDeleteTarget(null);
  };

  const f = (key, val) => setFormData(p => ({ ...p, [key]: val }));

  const campaignName = (id) => {
    const m = campaigns.find(c => c.campaign.id === id);
    return m ? m.campaign.title : 'Campanha vinculada';
  };

  const talentModalSections = (talent) => [
    {
      title: 'Detalhes',
      content: (
        <>
          <div className="modal-tags">
            <span className="role-tag" style={{ color: typeColor(talent.type), background: `${typeColor(talent.type)}18` }}>
              {talent.type}
            </span>
            {talent.prerequisite && talent.prerequisite !== 'Nenhum' && (
              <span className="role-tag" style={{ color: '#f59e0b', background: '#f59e0b18' }}>
                Pré-req: {talent.prerequisite}
              </span>
            )}
            {talent.source && (
              <span className="role-tag">{talent.source}</span>
            )}
          </div>
          {talent.effect && (
            <div style={{ marginTop: '1rem' }}>
              <p style={{ color: 'var(--muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.4rem' }}>Efeito</p>
              <p style={{ color: 'var(--text)', lineHeight: 1.6 }}>{talent.effect}</p>
            </div>
          )}
          {talent.description && (
            <div style={{ marginTop: '1rem' }}>
              <p style={{ color: 'var(--muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.4rem' }}>Descrição</p>
              <p style={{ color: 'var(--text)', lineHeight: 1.6 }}>{talent.description}</p>
            </div>
          )}
          {talent.flavor && (
            <p className="backstory-text" style={{ marginTop: '0.8rem' }}>"{talent.flavor}"</p>
          )}
          {talent.campaignId && (
            <p className="linked-campaign" style={{ marginTop: '0.6rem' }}>
              <Link2 size={12} /> {campaignName(talent.campaignId)}
            </p>
          )}
        </>
      )
    }
  ].filter(Boolean);

  const filtered = filterType ? talents.filter(t => t.type === filterType) : talents;

  return (
    <AnimatedPage>
      <Notification message={notify.message} type={notify.type} onClose={() => setNotify({ message: '', type: '' })} />
      <Confirm isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Remover Talento" message="Tem certeza? O talento será excluído permanentemente." confirmText="Deletar" />
      {modalItem && (
        <DetailModal
          title={modalItem.name}
          subtitle={`${modalItem.type}${modalItem.prerequisite && modalItem.prerequisite !== 'Nenhum' ? ' · Pré-req: ' + modalItem.prerequisite : ''}`}
          sections={talentModalSections(modalItem)}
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
            <h1>Talentos</h1>
            <p>Gerencie as habilidades especiais e vantagens do seu personagem.</p>
          </header>

          <div className="crud-top-bar">
            <button className="btn-glyph icon-left" onClick={() => { setShowForm(!showForm); setEditingId(null); setFormData(EMPTY); }}>
              {showForm ? <X size={16} /> : <Plus size={16} />}
              {showForm ? 'Cancelar' : 'Novo Talento'}
            </button>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                className={`btn-glyph btn-outline`}
                style={{ padding: '8px 14px', fontSize: '0.8rem', ...(filterType === '' ? { background: 'var(--primary)', color: '#fff' } : {}) }}
                onClick={() => setFilterType('')}
              >
                Todos
              </button>
              {TIPOS.map(t => (
                <button
                  key={t}
                  className="btn-glyph btn-outline"
                  style={{
                    padding: '8px 14px', fontSize: '0.8rem',
                    ...(filterType === t ? { background: typeColor(t), color: '#fff', borderColor: typeColor(t) } : { borderColor: typeColor(t), color: typeColor(t) })
                  }}
                  onClick={() => setFilterType(t === filterType ? '' : t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence>
            {showForm && (
              <motion.div className="static-card crud-form"
                initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
                <h3>{editingId ? 'Editar Talento' : 'Novo Talento'}</h3>
                <div className="form-grid">
                  <div className="form-field span-2">
                    <label>Nome do Talento</label>
                    <input value={formData.name} onChange={e => f('name', e.target.value)} placeholder="ex: Mestre das Sombras" />
                  </div>
                  <div className="form-field">
                    <label>Tipo</label>
                    <select value={formData.type} onChange={e => f('type', e.target.value)}>
                      <option value="">Selecione...</option>
                      {TIPOS.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Pré-requisito</label>
                    <select value={formData.prerequisite} onChange={e => f('prerequisite', e.target.value)}>
                      <option value="">Selecione...</option>
                      {PREREQS.map(p => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-field span-2">
                    <label>Fonte / Origem (opcional)</label>
                    <input value={formData.source} onChange={e => f('source', e.target.value)} placeholder="ex: Manual do Jogador, Homebrew..." />
                  </div>
                  <div className="form-field span-2">
                    <label>Efeito Mecânico</label>
                    <textarea rows={3} value={formData.effect} onChange={e => f('effect', e.target.value)}
                      placeholder="Descreva o que este talento faz mecanicamente..." />
                  </div>
                  <div className="form-field span-2">
                    <label>Descrição (lore / narrativa)</label>
                    <textarea rows={2} value={formData.description} onChange={e => f('description', e.target.value)}
                      placeholder="Contexto narrativo do talento (opcional)..." />
                  </div>
                  <div className="form-field span-2">
                    <label>Flavor Text (citação, opcional)</label>
                    <input value={formData.flavor} onChange={e => f('flavor', e.target.value)}
                      placeholder='"Uma sombra não precisa de luz para existir..."' />
                  </div>
                  <div className="form-field span-2">
                    <label><Link2 size={14} style={{ display: 'inline', marginRight: '6px' }} />Vincular a uma Campanha (opcional)</label>
                    <select value={formData.campaignId} onChange={e => f('campaignId', e.target.value)}>
                      <option value="">Sem campanha (visível só para mim)</option>
                      {campaigns.map(m => <option key={m.campaign.id} value={m.campaign.id}>{m.campaign.title}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-actions">
                  <button className="btn-glyph" onClick={handleSave}>{editingId ? 'Salvar Alterações' : 'Criar Talento'}</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <section className="list-section">
            <div className="campaign-grid-static">
              {filtered.length > 0 ? filtered.map((talent, i) => {
                const talentId = talent._id || talent.id;
                const color = typeColor(talent.type);
                return (
                  <motion.div key={talentId} className="crud-item"
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}>
                    <div className="crud-item-main" onClick={() => setModalItem(talent)}>
                      <div className="info">
                        <span style={{ color }}>{typeIcon(talent.type)}</span>
                        <span className="name">{talent.name}</span>
                        <span className="role-tag" style={{ color, background: `${color}18` }}>{talent.type}</span>
                        {talent.prerequisite && talent.prerequisite !== 'Nenhum' && (
                          <span className="role-tag" style={{ color: '#f59e0b', background: '#f59e0b18', fontSize: '0.7rem' }}>
                            {talent.prerequisite}
                          </span>
                        )}
                      </div>
                      <div className="right-info">
                        {talent.effect && (
                          <span className="code" style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.75rem' }}>
                            {talent.effect.slice(0, 40)}{talent.effect.length > 40 ? '…' : ''}
                          </span>
                        )}
                        <button className="icon-action" onClick={e => { e.stopPropagation(); handleEdit(talent); }}><Pencil size={15} /></button>
                        <button className="icon-action danger" onClick={e => { e.stopPropagation(); setDeleteTarget(talentId); }}><Trash2 size={15} /></button>
                      </div>
                    </div>
                  </motion.div>
                );
              }) : (
                <p className="empty-msg">
                  {filterType ? `Nenhum talento do tipo "${filterType}" encontrado.` : 'Nenhum talento encontrado. Desbloqueie seus poderes!'}
                </p>
              )}
            </div>
          </section>
        </main>
      </div>
    </AnimatedPage>
  );
};

export default Talents;
