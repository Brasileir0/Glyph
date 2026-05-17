import { useState } from 'react';
import { useNavigate } from "react-router-dom";
import "./styles/signin.css";
import "./styles/standart.css";
import AnimatedPage from "./AnimatedPage";
import userIcon from "./assets/user.png"; 
import Notification from "./components/Notification";

export default function SignIn() {
  const navigate = useNavigate();
  const [notify, setNotify] = useState({ message: '', type: '' });
  
  const [formData, setFormData] = useState({
    name: '',
    nick: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  
  const handleCadastro = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setNotify({ message: "As senhas não coincidem!", type: 'error' });
      return;
    }

    try {
      const response = await fetch("http://localhost:3001/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          nick: formData.nick,
          email: formData.email,
          password: formData.password
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setNotify({ message: "Cadastro realizado com sucesso!", type: 'success' });
        
        // Pequeno delay para exibir o feedback visual
        setTimeout(() => navigate("/Dashboard"), 1500);
      } else {
        setNotify({ message: data.error || "Erro ao cadastrar.", type: 'error' });
      }
    } catch (error) {
      setNotify({ message: "Erro ao conectar ao servidor.", type: 'error' });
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
          <h1>Cadastrar sua conta</h1>
          <form id="signarea" onSubmit={handleCadastro}>
            <img src={userIcon} alt="Ícone de Usuário" id="user"/>
            <div id="inputarea">
              <input 
                type="text" 
                placeholder="Insira seu nome" 
                required
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
              <input 
                type="text" 
                placeholder="Insira seu nick" 
                required
                onChange={(e) => setFormData({...formData, nick: e.target.value})}
              />
              <input 
                type="email" 
                placeholder="Insira seu email" 
                required
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
              <input 
                type="password" 
                placeholder="Insira sua senha" 
                required
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
              <input 
                type="password" 
                placeholder="Confirme sua senha" 
                required
                onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
              />
              <button type="submit" className="btn-cadastro">Cadastrar</button>
            </div>
          </form>
        </div>
      </div>
    </AnimatedPage>
  );
}