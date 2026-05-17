import React from 'react';
import { Link } from "react-router-dom";
import logo from "../assets/logo.png"; 

import "../styles/navbar.css";
import "../styles/fonts.css";

function Navbar() {
  return (
    <nav className="navbar">
      <div className="nav-left">
        <Link to='/Home' className="logo-container">
          <img src={logo} alt="Glyph Logo" className="nav-logo-img"/>
          <span className="logo-text">Glyph</span>
        </Link>
      </div>

      <div className="signIn">
        <Link to="/LogIn" className="login-link">Entrar</Link>
        <Link to="/SignIn">
          <button className="nav-btn">Criar Conta</button>
        </Link>
      </div>
    </nav>
  );
}

export default Navbar;