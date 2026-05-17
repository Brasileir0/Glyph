import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Star, Sword, House, Users, Wand2, X, LogOut, Plus, Pencil, Trash2, Shield, Link2 } from 'lucide-react';
import AnimatedPage from "./AnimatedPage";
import Notification from "./components/Notification";
import Confirm from "./components/Confirm";
import DetailModal from "./components/DetailModal";
import "./styles/dashboard.css";
import "./styles/standart.css";
import "./styles/crud-pages.css";

const RARIDADES = ["Comum","Incomum","Raro","Muito Raro","Lendário","Artefato"];
const TIPOS     = ["Arma","Armadura","Poção","Anel","Amuleto","Varinha","Pergaminho","Ferramenta","Outros"];
const EMPTY     = { name:'', type:'', rarity:'', weight:'', value:'', description:'', properties:'', campaignId:'' };

// Conversão de moedas D&D: 1 PO = 10 PP = 100 PC = 1/10 PL = 1/5 PE
const convertCurrency = (po) => {
  const v = Number(po);
  if (!v || isNaN(v)) return null;
  return {
    po: v,
    pp: v * 10,
    pc: v * 100,
    pl: (v / 10).toFixed(2),
    pe: (v / 5).toFixed(2),
  };
};

const rarityColor = (r) => ({
  Comum:'#9ca3af', Incomum:'#22c55e', Raro:'#3b82f6',
  'Muito Raro':'#a855f7', Lendário:'#f59e0b', Artefato:'#ef4444'
})[r] || 'var(--muted)';

const Items = () => {
  const [isOpen,       setIsOpen]       = useState(false);
  const [items,        setItems]        = useState([]);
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
    { name: 'Início',      icon: <House  size={20} />, path: '/Dashboard'  },
    { name: 'Campanhas',   icon: <Sword  size={20} />, path: '/Campaign'   },
    { name: 'Personagens', icon: <Users  size={20} />, path: '/Characters' },
    { name: 'Magias',      icon: <Wand2  size={20} />, path: '/Spells'     },
    { name: 'Talentos',    icon: <Star   size={20} />, path: '/Talents'    },
  ];

  const loadData = async () => {
    if (!user?.id) return;
    try {
      const r1 = await fetch(`http://localhost:3001/items?userId=${user.id}`);
      const d1 = await r1.json();
      setItems(Array.isArray(d1) ? d1 : []);
    } catch { setItems([]); }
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
      const url    = editingId ? `http://localhost:3001/items/${editingId}` : `http://localhost:3001/items`;
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, userId: user.id }),
      });
      if (res.ok) {
        setNotify({ message: editingId ? 'Item atualizado!' : 'Item criado!', type: 'success' });
        setFormData(EMPTY); setEditingId(null); setShowForm(false); loadData();
      } else {
        const err = await res.json();
        setNotify({ message: err.error || 'Erro ao salvar.', type: 'error' });
      }
    } catch { setNotify({ message: 'Servidor offline.', type: 'error' }); }
  };

  const handleEdit = (item) => {
    setFormData({ ...item, campaignId: item.campaignId || '' });
    setEditingId(item._id || item.id); setShowForm(true); setModalItem(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`http://localhost:3001/items/${deleteTarget}`, { method: 'DELETE' });
      if (res.ok) { setNotify({ message: 'Item removido.', type: 'success' }); loadData(); }
    } catch { setNotify({ message: 'Erro ao deletar.', type: 'error' }); }
    setDeleteTarget(null);
  };

  const f = (key, val) => setFormData(p => ({ ...p, [key]: val }));

  const campaignName = (id) => {
    const m = campaigns.find(c => c.campaign.id === id);
    return m ? m.campaign.title : 'Campanha vinculada';
  };

  const itemModalSections = (item) => {
    const coins = convertCurrency(item.value);
    return [
      {
        title: 'Detalhes',
        content: (
          <>
            <div className="modal-tags">
              <span className="role-tag">{item.type}</span>
              {item.rarity && (
                <span className="role-tag" style={{ color: rarityColor(item.rarity), background: `${rarityColor(item.rarity)}18` }}>
                  {item.rarity}
                </span>
              )}
            </div>
            <div className="attr-row" style={{ marginTop: '1rem' }}>
              {item.weight && <div className="attr-pill"><span className="attr-label">Peso</span><span className="attr-val">{item.weight}kg</span></div>}
              {item.value  && <div className="attr-pill"><span className="attr-label">PO</span><span className="attr-val">{item.value}</span></div>}
            </div>
            {item.properties && (
              <div className="tag-row" style={{ marginTop: '0.8rem' }}>
                {item.properties.split(',').map(p => <span className="prop-tag" key={p.trim()}>{p.trim()}</span>)}
              </div>
            )}
            {item.description && <p className="backstory-text" style={{ marginTop: '0.8rem' }}>"{item.description}"</p>}
            {item.campaignId && <p className="linked-campaign" style={{ marginTop: '0.6rem' }}><Link2 size={12} /> {campaignName(item.campaignId)}</p>}
          </>
        )
      },
      coins && {
        title: 'Conversão de Moedas',
        content: (
          <div className="coin-grid">
            {[
              { key:'po', label:'Peças de Ouro',   color:'#f59e0b', val: coins.po   },
              { key:'pp', label:'Peças de Prata',   color:'#9ca3af', val: coins.pp   },
              { key:'pc', label:'Peças de Cobre',   color:'#b45309', val: coins.pc   },
              { key:'pl', label:'Peças de Platina', color:'#67e8f9', val: coins.pl   },
              { key:'pe', label:'Peças de Electrum',color:'#a3e635', val: coins.pe   },
            ].map(c => (
              <div key={c.key} className="coin-pill">
                <span className="coin-dot" style={{ background: c.color }} />
                <div>
                  <span className="coin-label">{c.label}</span>
                  <span className="coin-val" style={{ color: c.color }}>{c.val}</span>
                </div>
              </div>
            ))}
          </div>
        )
      }
    ].filter(Boolean);
  };

  return (
    <AnimatedPage>
      <Notification message={notify.message} type={notify.type} onClose={() => setNotify({ message: '', type: '' })} />
      <Confirm isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Remover Item" message="Tem certeza? O item será excluído permanentemente." confirmText="Deletar" />
      {modalItem && (
        <DetailModal
          title={modalItem.name}
          subtitle={`${modalItem.type}${modalItem.rarity ? ' · ' + modalItem.rarity : ''}`}
          sections={itemModalSections(modalItem)}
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
            <h1>Itens</h1>
            <p>Gerencie armamentos, poções e relíquias.</p>
          </header>

          <div className="crud-top-bar">
            <button className="btn-glyph icon-left" onClick={() => { setShowForm(!showForm); setEditingId(null); setFormData(EMPTY); }}>
              {showForm ? <X size={16} /> : <Plus size={16} />}
              {showForm ? 'Cancelar' : 'Novo Item'}
            </button>
          </div>

          <AnimatePresence>
            {showForm && (
              <motion.div className="static-card crud-form"
                initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
                <h3>{editingId ? 'Editar Item' : 'Novo Item'}</h3>
                <div className="form-grid">
                  <div className="form-field span-2">
                    <label>Nome</label>
                    <input value={formData.name} onChange={e => f('name', e.target.value)} placeholder="Nome do item" />
                  </div>
                  <div className="form-field">
                    <label>Tipo</label>
                    <select value={formData.type} onChange={e => f('type', e.target.value)}>
                      <option value="">Selecione...</option>
                      {TIPOS.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Raridade</label>
                    <select value={formData.rarity} onChange={e => f('rarity', e.target.value)}>
                      <option value="">Selecione...</option>
                      {RARIDADES.map(r => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Peso (kg)</label>
                    <input type="number" min={0} step="0.1" value={formData.weight} onChange={e => f('weight', e.target.value)} placeholder="ex: 1.5" />
                  </div>
                  <div className="form-field">
                    <label>Valor (PO)</label>
                    <input type="number" min={0} value={formData.value} onChange={e => f('value', e.target.value)} placeholder="ex: 500" />
                    {formData.value > 0 && (
                      <span className="field-hint">
                        ≈ {Number(formData.value)*10} PP · {Number(formData.value)*100} PC · {(Number(formData.value)/10).toFixed(2)} PL
                      </span>
                    )}
                  </div>
                  <div className="form-field span-2">
                    <label>Propriedades (separadas por vírgula)</label>
                    <input value={formData.properties} onChange={e => f('properties', e.target.value)} placeholder="ex: Versátil, Arremesso, Mágico" />
                  </div>
                  <div className="form-field span-2">
                    <label>Descrição</label>
                    <textarea rows={3} value={formData.description} onChange={e => f('description', e.target.value)} placeholder="Descreva o item..." />
                  </div>
                  <div className="form-field span-2">
                    <label><Link2 size={14} style={{display:'inline',marginRight:'6px'}} />Vincular a uma Campanha (opcional)</label>
                    <select value={formData.campaignId} onChange={e => f('campaignId', e.target.value)}>
                      <option value="">Sem campanha (visível só para mim)</option>
                      {campaigns.map(m => <option key={m.campaign.id} value={m.campaign.id}>{m.campaign.title}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-actions">
                  <button className="btn-glyph" onClick={handleSave}>{editingId ? 'Salvar Alterações' : 'Criar Item'}</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <section className="list-section">
            <div className="campaign-grid-static">
              {items.length > 0 ? items.map((item, i) => {
                const itemId = item._id || item.id;
                return (
                  <motion.div key={itemId} className="crud-item"
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}>
                    <div className="crud-item-main" onClick={() => setModalItem(item)}>
                      <div className="info">
                        <Shield size={18} color="var(--primary)" />
                        <span className="name">{item.name}</span>
                        <span className="role-tag">{item.type}</span>
                        {item.rarity && (
                          <span className="role-tag" style={{ color: rarityColor(item.rarity), background: `${rarityColor(item.rarity)}18` }}>
                            {item.rarity}
                          </span>
                        )}
                      </div>
                      <div className="right-info">
                        {item.value && <span className="code">{item.value} PO</span>}
                        <button className="icon-action" onClick={e => { e.stopPropagation(); handleEdit(item); }}><Pencil size={15} /></button>
                        <button className="icon-action danger" onClick={e => { e.stopPropagation(); setDeleteTarget(itemId); }}><Trash2 size={15} /></button>
                      </div>
                    </div>
                  </motion.div>
                );
              }) : (
                <p className="empty-msg">Nenhum item encontrado. Forje suas relíquias!</p>
              )}
            </div>
          </section>
        </main>
      </div>
    </AnimatedPage>
  );
};

export default Items;
