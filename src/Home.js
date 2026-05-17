import "./styles/home.css";
import "./styles/standart.css";
import AnimatedPage from "./AnimatedPage";
import { Database, Layout, Users, Code2, Layers, Cpu, Network, Zap } from "lucide-react";

const techData = [
  {
    name: "PostgreSQL",
    desc: "Banco relacional responsável pelo armazenamento estruturado de usuários e campanhas.",
    icon: <Layers size={26} />
  },
  {
    name: "MongoDB",
    desc: "Armazenamento flexível utilizado para dados variáveis como itens e habilidades.",
    icon: <Database size={26} />
  },
  {
    name: "Neo4j",
    desc: "Banco orientado a grafos utilizado para representar relações entre entidades.",
    icon: <Network size={26} />
  },
  {
    name: "Redis",
    desc: "Sistema de cache de alta performance utilizado para otimização de consultas.",
    icon: <Zap size={26} />
  }
];

const teamMembers = [
  { name: "Breno Queiroga Faustino", ra: "22.124.001-3" },
  { name: "Gabriel de Figueiredo Pereira Engle", ra: "22.225.014-4" },
  { name: "Rafael Levi Ramos Fernandes", ra: "22.124.057-5" },
  { name: "Vinicius Brasileiro Nobre", ra: "22.124.013-8" }
];

export default function Home() {
  return (
    <AnimatedPage>
      <div id="homeContainer">

        {/* HERO */}
        <section className="hero">

          <span className="badge">
            Ciência da Computação • 2026
          </span>

          <h1>
            Plataforma de Gerenciamento de Campanhas
          </h1>

          <p>
            Sistema desenvolvido para centralizar organização de campanhas,
            personagens e sessões em uma única plataforma.
          </p>

        </section>


        {/* FEATURES */}
        <section className="features">

          <div className="featureCard">
            <Layout className="icon" />
            <div>
              <h3>Gestão de Campanhas</h3>
              <p>
                Organização de sessões, personagens e eventos em um sistema
                centralizado e estruturado.
              </p>
            </div>
          </div>

          <div className="featureCard">
            <Cpu className="icon" />
            <div>
              <h3>Arquitetura Poliglota</h3>
              <p>
                Utilização de múltiplos modelos de banco de dados para lidar
                com diferentes tipos de informação.
              </p>
            </div>
          </div>

        </section>


        {/* TECHNOLOGIES */}
        <section className="techSection">

          <h2>Infraestrutura de Dados</h2>

          <div className="techGrid">

            {techData.map((tech) => (

              <div className="techItem" key={tech.name}>

                {tech.icon}

                <span>{tech.name}</span>

                <div className="techTooltip">
                  {tech.desc}
                </div>

              </div>

            ))}

          </div>

        </section>


        {/* TEAM */}
        <section className="teamSection">

          <h2>Equipe de Desenvolvimento</h2>

          <div className="teamGrid">

            {teamMembers.map(member => (

              <div className="memberCard" key={member.ra}>

                <Users size={18} />

                <div>
                  <span className="name">{member.name}</span>
                  <span className="ra">{member.ra}</span>
                </div>

              </div>

            ))}

          </div>

        </section>


        {/* FOOTER */}
        <footer className="footer">

          <Code2 size={18} />

          <p>
            Desenvolvido com React e TypeScript com foco em organização de dados
            e escalabilidade.
          </p>

        </footer>

      </div>
    </AnimatedPage>
  );
}