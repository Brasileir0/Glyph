import { useState } from 'react';
import { useNavigate } from "react-router-dom";
import "./styles/signin.css";
import "./styles/standart.css";
import AnimatedPage from "./AnimatedPage";
import userIcon from "./assets/user.png"; 
import Notification from "./components/Notification";

export default function LogIn() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [notify, setNotify] = useState({ message: '', type: '' });

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("http://localhost:3001/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("user", JSON.stringify(data));
        setNotify({ message: `Bem-vindo de volta, ${data.nick}!`, type: 'success' });
        
        setTimeout(() => navigate("/Dashboard"), 1500);
      } else {
        setNotify({ message: data.error || "E-mail ou senha incorretos.", type: 'error' });
      }
    } catch (error) {
      setNotify({ message: "Servidor offline. Verifique o terminal!", type: 'error' });
    }
  };

  return (
    <AnimatedPage>
      <Notification 
        message={notify.message} 
        type={notify.type} 
        onClose={() => setNotify({ message: '', type: '' })} 
      />
      <div id="mainContainer">
        <div id="content">
          <h1>Acessar sua conta</h1>
          <form id="signarea" onSubmit={handleLogin}>
            <img src={userIcon} alt="Ícone de Usuário" id="user"/>
            <div id="inputarea">
              <input 
                type="email" 
                placeholder="Insira seu email" 
                required 
                onChange={(e) => setEmail(e.target.value)}
              />
              <input 
                type="password" 
                placeholder="Insira sua senha" 
                required 
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="submit" className="btn-cadastro">Entrar</button>
            </div>
          </form>
        </div>
      </div>
    </AnimatedPage>
  );
}