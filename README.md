# Glyph 🎲

Plataforma de gerenciamento de campanhas de RPG (focada em D&D 5e), com suporte a múltiplos jogadores, chat em tempo real, grafo de relações do mundo, anotações ricas e muito mais.

---

## Stack Tecnológica

| Camada       | Tecnologia                              | Uso                                              |
|--------------|-----------------------------------------|--------------------------------------------------|
| Frontend     | React 18, React Router, Lucide React    | SPA com roteamento, ícones                        |
| Backend      | Node.js + Express                       | API REST                                          |
| Banco SQL    | PostgreSQL via **Prisma ORM**           | Usuários, campanhas, memberships, notas           |
| Cache / Chat | **Redis**                               | Sessões, cache do dashboard, histórico do chat    |
| Banco NoSQL  | **MongoDB**                             | Itens e magias                                    |
| Banco Grafo  | **Neo4j**                               | NPCs, Criaturas, Lugares, Bosses e suas relações  |

---

## Funcionalidades

### Autenticação
- Cadastro e login com sessão salva no Redis (TTL 24h)

### Campanhas
- Criar campanha com **nome** e **sumário** (descrição curta, visível nos cards)
- Entrar via código de convite `GLYPH-XXXXXX`
- O Mestre pode editar o sumário dentro das Configurações da Mesa
- Cada campanha tem **6 abas**:

| Aba       | Descrição                                                                  |
|-----------|----------------------------------------------------------------------------|
| Painel    | Visão geral, ações rápidas, Mundo Revelado (grafo público)                 |
| História  | Narrativa da campanha (todos leem, só Mestre/Criador edita)                |
| Conteúdo  | Personagens, Itens e Magias da campanha; dono ou Mestre pode ver/excluir   |
| Notas     | Bloco de notas **privado** por usuário com formatação rica                 |
| Moedas    | Conversor entre PO, PP, PC, PL e PE                                        |
| Mundo     | Área exclusiva do Mestre — gerencia elementos no Neo4j                     |

### Chat da Mesa
- Histórico persistido no **Redis** (até 200 mensagens, TTL 30 dias)
- Mestre pode limpar o chat

### Notas Ricas
- Formatação: **negrito**, *itálico*, sublinhado
- Tamanhos: S, M, L, XL
- Cores de texto: vermelho, dourado, verde, roxo, normal
- Listas, alinhamento, limpar formatação
- Auto-save a cada 1.5s após edição
- Área ocupa toda a tela disponível — sem resize handle

### Mundo (Neo4j) — exclusivo do Mestre
| Tipo     | Campos extras                                    |
|----------|--------------------------------------------------|
| NPC      | Função/ocupação                                  |
| Boss     | Dificuldade (Fácil/Médio/Difícil/Lendário)       |
| Criatura | CR (challenge rating)                            |
| Lugar    | Tipo (Cidade/Vila/Casa/Estabelecimento/Dungeon…) |

- Relações: CONHECE, MORA_EM, PROTEGE, INIMIGO_DE, ALIADO_DE, PERTENCE_A, LOCALIZADO_EM, COMANDA
- **Visibilidade pública**: Mestre marca elementos como públicos — aparecem para todos no Painel como "Mundo Revelado"
- Grafo SVG visual: completo (Mestre) e público filtrado (jogadores)

### Permissões

| Ação                              | Quem pode              |
|-----------------------------------|------------------------|
| Criar/editar/deletar no Mundo     | Mestre                 |
| Marcar elementos como públicos    | Mestre                 |
| Editar História e Sumário         | Mestre ou Criador      |
| Ver detalhes / excluir conteúdo   | Dono do item ou Mestre |
| Limpar chat / deletar campanha    | Mestre                 |
| Anotações                         | Cada usuário (privado) |

---

## Estrutura de Arquivos

```
glyph/
├── index.js                          # Backend Express — todos os endpoints
├── prisma/
│   ├── schema.prisma                 # User, Campaign, Membership, Character, CampaignNote
│   └── migrations/
│       ├── 20260316192854_criacao_inicial/
│       └── 20260502000000_add_summary_story_notes/
├── src/
│   ├── App.js
│   ├── Dashboard.js                  # Stats + cache fix + botão atualizar
│   ├── Campaign.js                   # Lista e criação com sumário
│   ├── CampaignDetail.js             # 6 abas completas
│   ├── Characters.js
│   ├── Items.js
│   ├── Spells.js
│   ├── components/
│   │   ├── Notification.js
│   │   └── Confirm.js
│   └── styles/
│       ├── campaignDetail.css
│       ├── campaign.css
│       ├── dashboard.css
│       └── ...
└── README.md
```

---

## Variáveis de Ambiente (`.env`)

```env
DATABASE_URL="postgresql://user:pass@host:5432/glyph"
ACCELERATE_URL="prisma+postgres://..."   # opcional

MONGO_URI="mongodb://localhost:27017"
REDIS_URL="redis://localhost:6379"

NEO4J_URI="bolt://localhost:7687"
NEO4J_USER="neo4j"
NEO4J_PASSWORD="sua_senha"

PORT=3001
```

---

## Setup

```bash
npm install --legacy-peer-deps
npx prisma migrate deploy
npx prisma generate

# Backend
node index.js

# Frontend (outro terminal)
npm start
```

---

## Endpoints Principais

### Campanhas
```
POST   /campaigns                   Criar (name, userId, summary)
GET    /user-campaigns/:userId      Campanhas do usuário
GET    /campaigns/:id               Detalhes + membros
PATCH  /campaigns/:id               Editar summary e/ou story
DELETE /campaigns/:id               Deletar
POST   /campaigns/join              Entrar via código
```

### Chat (Redis)
```
GET    /chat/:campaignId            Histórico
POST   /chat/:campaignId            Enviar mensagem
DELETE /chat/:campaignId            Limpar (mestre)
```

### Notas (Prisma)
```
GET    /notes/:campaignId/:userId   Buscar
PUT    /notes/:campaignId/:userId   Salvar (HTML rico)
```

### Personagens (Prisma)
```
GET    /characters?userId=&campaignId=
GET    /campaign-characters/:campaignId
POST   /characters
PUT    /characters/:id
DELETE /characters/:id
```

### Itens e Magias (MongoDB)
```
GET/POST/PUT/DELETE /items
GET/POST/PUT/DELETE /spells
```

### Dashboard
```
GET    /dashboard/:userId           Stats (cache 60s)
GET    /dashboard/:userId?force=1   Forçar atualização
```

### Mundo / Neo4j
```
GET    /neo/:campaignId             Todos os nós (mestre)
GET    /neo/:campaignId?type=NPC    Filtrado por tipo
GET    /neo-public/:campaignId      Nós públicos (jogadores)
POST   /neo                         Criar nó
PUT    /neo/:nodeId                 Editar nó
PUT    /neo/:nodeId/visibility      Alternar visibilidade pública
DELETE /neo/:nodeId                 Remover nó
POST   /neo/link                    Criar relação
DELETE /neo/link                    Remover relação
```
