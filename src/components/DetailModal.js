import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pencil, Trash2 } from 'lucide-react';
import '../styles/detailModal.css';

const DetailModal = ({ title, subtitle, sections, onClose, onEdit, onDelete }) => {
  const [tab, setTab] = useState(0);

  // Fecha com ESC
  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <AnimatePresence>
      <motion.div className="dmodal-overlay" onClick={onClose}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <motion.div className="dmodal-box" onClick={e => e.stopPropagation()}
          initial={{ opacity: 0, scale: 0.93, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 24 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}>

          {/* Header */}
          <div className="dmodal-header">
            <div>
              <h2 className="dmodal-title">{title}</h2>
              {subtitle && <p className="dmodal-subtitle">{subtitle}</p>}
            </div>
            <div className="dmodal-header-actions">
              {onEdit   && <button className="dmodal-btn edit"   onClick={onEdit}>  <Pencil  size={15} /></button>}
              {onDelete && <button className="dmodal-btn delete" onClick={onDelete}><Trash2  size={15} /></button>}
              <button className="dmodal-btn close" onClick={onClose}><X size={18} /></button>
            </div>
          </div>

          {/* Tabs (se tiver mais de uma seção) */}
          {sections.length > 1 && (
            <div className="dmodal-tabs">
              {sections.map((s, i) => (
                <button key={i} className={`dmodal-tab ${tab === i ? 'active' : ''}`} onClick={() => setTab(i)}>
                  {s.title}
                </button>
              ))}
            </div>
          )}

          {/* Content */}
          <div className="dmodal-body">
            <AnimatePresence mode="wait">
              <motion.div key={tab}
                initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.15 }}>
                {sections[tab]?.content}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DetailModal;
