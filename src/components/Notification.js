import { useEffect } from 'react';
import '../styles/notification.css';

export default function Notification({ message, type, onClose }) {
  
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        onClose();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div className={`notification-container ${type}`}>
      <div className="notification-content">
        {type === 'success' ? <span className="check-icon">✔</span> : <span className="error-icon">✖</span>}
        <p>{message}</p>
      </div>
      <button onClick={onClose} className="close-btn">×</button>
    </div>
  );
}