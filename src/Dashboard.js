import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Menu, Sword, Users, Shield, Wand2, X, LogOut, House, ArrowRight, User, RefreshCw, Star } from 'lucide-react';
import AnimatedPage from "./AnimatedPage";
import "./styles/dashboard.css";
import "./styles/standart.css";

const API = 'http://localhost:3001';

const Dashboard = () => {
  const [isOpen,   setIsOpen]   = useState(false);
  const [stats,    setStats]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const menuItems = [
    { name: 'Campanhas',   icon: <Sword  size={20} />, path: '/Campaign'   },
    { name: 'Personagens', icon: <Users  size={20} />, path: '/Characters' },
    { name: 'Itens',       icon: <Shield size={20} />, path: '/Items'      },
    { name: 'Magias',      icon: <Wand2  size={20} />, path: '/Spells'     },
    { name: 'Talentos', icon: <Star  size={20} />, path: '/Talents' },
  ];

  const loadStats = useCallback(async (force = false) => {
    if (!user?.id) { navigate('/LogIn'); return; }
    if (force) setRefreshing(true);
    try {
      const url = force ? `${API}/dashboard/${user.id}?force=true` : `${API}/dashboard/${user.id}`;
      const r = await fetch(url);
      const d = await r.json();
      setStats(d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => { loadStats(); }, []);

  const StatCard = ({ label, value, icon, path }) => (
    <Link to={path} className="dash-stat-card">
      <div className="dash-stat-icon">{icon}</div>
      <div className="dash-stat-info">
        <span className="dash-stat-value">{value ?? '—'}</span>
        <span className="dash-stat-label">{label}</span>
      </div>
      <ArrowRight size={16} className="dash-stat-arrow" />
    </Link>
  );

  return (
    <AnimatedPage>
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
            <h1>Bem-vindo, {user?.nick}!</h1>
            <p>Sua jornada continua aqui.</p>
          </header>

          {loading ? (
            <div className="dash-loading">
              <div className="dash-spinner" />
              <p>Carregando seus dados...</p>
            </div>
          ) : (
            <>
              {/* ── Stats ── */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <div />
                <button
                  className="dash-refresh-btn"
                  onClick={() => loadStats(true)}
                  disabled={refreshing}
                  title="Atualizar dados"
                >
                  <RefreshCw size={14} className={refreshing ? 'spinning' : ''} />
                  {refreshing ? 'Atualizando...' : 'Atualizar'}
                </button>
              </div>

              <section className="dash-stats-grid">
                <StatCard label="Campanhas"   value={stats?.campaigns}  icon={<Sword  size={22} color="var(--primary)" />} path="/Campaign"   />
                <StatCard label="Personagens" value={stats?.characters} icon={<Users  size={22} color="#22c55e"        />} path="/Characters" />
                <StatCard label="Itens"       value={stats?.items}      icon={<Shield size={22} color="#3b82f6"        />} path="/Items"      />
                <StatCard label="Magias"      value={stats?.spells}     icon={<Wand2  size={22} color="#f59e0b"        />} path="/Spells"     />
                <StatCard label="Talentos"    value={stats?.talents}    icon={<Star   size={22} color="#a855f7"        />} path="/Talents"    />
              </section>

              {/* ── Campanhas recentes ── */}
              {stats?.recentCampaigns?.length > 0 && (
                <section className="dash-section">
                  <div className="dash-section-header">
                    <h2>Campanhas Recentes</h2>
                    <Link to="/Campaign" className="dash-see-all">Ver todas <ArrowRight size={14} /></Link>
                  </div>
                  <div className="dash-list">
                    {stats.recentCampaigns.map(c => (
                      <div key={c.id} className="dash-list-item" onClick={() => navigate(`/CampaignDetail/${c.id}`)}>
                        <div className="dash-item-left">
                          <Sword size={16} color="var(--primary)" />
                          <span className="dash-item-name">{c.title}</span>
                          <span className="role-tag">{c.role}</span>
                        </div>
                        <div className="dash-item-right">
                          <span className="dash-item-code">{c.inviteCode}</span>
                          <ArrowRight size={14} />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ── Personagens recentes ── */}
              {stats?.recentCharacters?.length > 0 && (
                <section className="dash-section">
                  <div className="dash-section-header">
                    <h2>Personagens Recentes</h2>
                    <Link to="/Characters" className="dash-see-all">Ver todos <ArrowRight size={14} /></Link>
                  </div>
                  <div className="dash-list">
                    {stats.recentCharacters.map(c => (
                      <div key={c.id} className="dash-list-item">
                        <div className="dash-item-left">
                          <User size={16} color="#22c55e" />
                          <span className="dash-item-name">{c.name}</span>
                          <span className="role-tag secondary">{c.race}</span>
                          <span className="role-tag secondary">{c.charClass}</span>
                        </div>
                        <span className="dash-item-code">Nv {c.level}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ── Ações rápidas ── */}
              <section className="dash-section">
                <div className="dash-section-header"><h2>Ações Rápidas</h2></div>
                <div className="dash-quick-actions">
                  {[
                    { label: 'Nova Campanha',   icon: <Sword  size={18} />, path: '/Campaign'   },
                    { label: 'Novo Personagem', icon: <User   size={18} />, path: '/Characters' },
                    { label: 'Novo Item',       icon: <Shield size={18} />, path: '/Items'      },
                    { label: 'Nova Magia',      icon: <Wand2  size={18} />, path: '/Spells'     },
                  ].map(a => (
                    <Link key={a.label} to={a.path} className="dash-quick-btn">
                      <span className="icon-wrapper">{a.icon}</span>
                      {a.label}
                    </Link>
                  ))}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </AnimatedPage>
  );
};

export default Dashboard;
