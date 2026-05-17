import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Users, Shield, User, ArrowRight, Menu, Sword, Wand2, X, LogOut, House, FileText, Star } from 'lucide-react';
import AnimatedPage from "./AnimatedPage";
import Notification from "./components/Notification";

import "./styles/dashboard.css";
import "./styles/standart.css";
import "./styles/campaign.css";

const Campaign = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [campaigns, setCampaigns] = useState([]);
  const [newName, setNewName] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [showSummaryField, setShowSummaryField] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [notify, setNotify] = useState({ message: '', type: '' });
  
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const toggleSidebar = () => setIsOpen(!isOpen);

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate('/Home');
  };

  const loadCampaigns = async () => {
    if (!user?.id) return;
    try {
      const response = await fetch(`http://localhost:3001/user-campaigns/${user.id}`);
      const data = await response.json();
      setCampaigns(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setCampaigns([]);
    }
  };

  useEffect(() => { loadCampaigns(); }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      const response = await fetch("http://localhost:3001/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), userId: user.id, summary: newSummary.trim() || null })
      });
      if (response.ok) {
        setNotify({ message: "Campanha criada!", type: "success" });
        setNewName('');
        setNewSummary('');
        setShowSummaryField(false);
        loadCampaigns();
      }
    } catch (e) { 
      setNotify({ message: "Erro ao criar", type: "error" }); 
    }
  };

  const handleJoin = async () => {
    if (!inviteCode) return;
    try {
      const response = await fetch("http://localhost:3001/campaigns/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: inviteCode.trim(), userId: user.id })
      });
      
      const data = await response.json();

      if (response.ok) {
        setNotify({ message: "Você entrou na jornada!", type: "success" });
        setInviteCode('');
        loadCampaigns();
      } else {
        setNotify({ message: data.error, type: "error" });
      }
    } catch (e) { 
      setNotify({ message: "Servidor fora do ar", type: "error" }); 
    }
  };

  const menuItems = [
    { name: 'Início', icon: <House size={20} />, path: '/Dashboard' },
    { name: 'Personagens', icon: <Users size={20} />, path: '/Characters' },
    { name: 'Itens', icon: <Shield size={20} />, path: '/Items' },
    { name: 'Magias',    icon: <Wand2 size={20} />, path: '/Spells'   },
    { name: 'Talentos', icon: <Star  size={20} />, path: '/Talents' },
  ];

  return (
    <AnimatedPage>
      <Notification 
        message={notify.message} 
        type={notify.type} 
        onClose={() => setNotify({message:'', type:''})} 
      />
      
      <div className="dashboard-wrapper">
        <button className="menu-trigger" onClick={toggleSidebar}>
          <Menu size={28} />
        </button>

        <aside className={`sidebar ${isOpen ? 'active' : ''}`}>
          <div className="sidebar-header">
            <span className="logo-sidebar">Glyph</span>
            <button className="close-btn" onClick={toggleSidebar}><X size={20} /></button>
          </div>
          
          <nav className="sidebar-nav">
            {menuItems.map((item) => (
              <Link 
                key={item.name} 
                to={item.path} 
                className={`nav-item ${item.path === '/Campaign' ? 'active' : ''}`} 
                onClick={toggleSidebar}
              >
                <span className="icon-wrapper">{item.icon}</span>
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="sidebar-footer">
            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={20} />
              Sair da Conta
            </button>
          </div>
        </aside>

        {isOpen && <div className="overlay" onClick={toggleSidebar} />}

        <main className="main-content">
          <header className="hero-dashboard">
            <div className="badge">Painel de Controle</div>
            <h1>Suas Campanhas</h1>
            <p>Gerencie seus grupos e jogadores.</p>
          </header>

          <div className="action-row">
            <div className="static-card">
              <h3>Criar Nova Campanha</h3>
              <div className="input-group-glyph">
                <input 
                  value={newName} 
                  onChange={(e) => setNewName(e.target.value)} 
                  placeholder="Nome da campanha" 
                  onKeyDown={e => e.key === 'Enter' && !showSummaryField && handleCreate()}
                />
                <button 
                  className="btn-glyph btn-outline" 
                  onClick={() => setShowSummaryField(!showSummaryField)}
                  title="Adicionar sumário"
                  style={{ padding: '10px 14px' }}
                >
                  <FileText size={16} />
                </button>
                <button onClick={handleCreate} className="btn-glyph">Criar</button>
              </div>
              {showSummaryField && (
                <textarea
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Sumário da campanha (opcional) — aparece no card da campanha..."
                  className="campaign-summary-input"
                  rows={3}
                />
              )}
            </div>

            <div className="static-card">
              <h3>Entrar em uma Campanha</h3>
              <div className="input-group-glyph">
                <input 
                  value={inviteCode} 
                  onChange={(e) => setInviteCode(e.target.value)} 
                  placeholder="Código de convite" 
                />
                <button onClick={handleJoin} className="btn-glyph">Entrar</button>
              </div>
            </div>
          </div>

          <section className="list-section">
            <div className="campaign-grid-static">
              {campaigns.length > 0 ? (
                campaigns.map(m => (
                  <div 
                    key={m.id} 
                    className="campaign-item-static" 
                    onClick={() => navigate(`/CampaignDetail/${m.campaign.id}`)}
                  >
                    <div className="info">
                      {m.role === "MESTRE" ? <Shield size={18} color="#a855f7" /> : <User size={18} />}
                      <span className="name">{m.campaign.title}</span> 
                      <span className="role-tag">{m.role}</span>
                    </div>
                    {m.campaign.summary && (
                      <p className="campaign-summary-preview">{m.campaign.summary}</p>
                    )}
                    <div className="right-info">
                      <span className="code">{m.campaign.inviteCode}</span>
                      <ArrowRight size={16} />
                    </div>
                  </div>
                ))
              ) : (
                <p className="empty-msg">Nenhuma campanha encontrada.</p>
              )}
            </div>
          </section>
        </main>
      </div>
    </AnimatedPage>
  );
};

export default Campaign;
