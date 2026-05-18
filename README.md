# Glyph 🎲

Plataforma de gerenciamento de campanhas de RPG de mesa focada em D&D 5e.

---

## 1. Tema do Projeto

**Glyph** é um sistema web para grupos de RPG organizarem e acompanharem suas campanhas de mesa. O sistema permite que jogadores e mestres gerenciem todos os elementos de uma aventura em um só lugar.

O **Mestre** cria a campanha e convida jogadores via código. Dentro de cada campanha há seis áreas:

- **Painel** — visão geral da mesa e o Mundo Revelado (grafo público de NPCs, lugares e criaturas que o Mestre decidiu tornar visíveis)
- **História** — narrativa da campanha, editável pelo Mestre
- **Conteúdo** — personagens, itens e magias vinculados à campanha
- **Notas** — bloco de anotações privado por jogador com formatação rica (negrito, itálico, cores, tamanhos)
- **Moedas** — conversor entre as cinco moedas do D&D (PO, PP, PC, PL, PE)
- **Mundo** — área exclusiva do Mestre para criar e conectar NPCs, Bosses, Criaturas e Lugares via grafo Neo4j

Fora das campanhas, cada usuário mantém sua própria biblioteca de **personagens** (com ficha completa de atributos), **itens** (com raridade, peso e conversão de moedas) e **magias** (com escola, alcance, componentes e área de efeito). Qualquer um desses elementos pode ser vinculado a uma campanha.

---

## 2. Justificativa dos Bancos e Implementação do Backend

O backend é uma API REST construída com **Node.js + Express** (`index.js` na raiz do projeto). Ele recebe todas as requisições do frontend React e distribui as operações entre os quatro bancos conforme a natureza dos dados.

### PostgreSQL — Prisma ORM

**Usado para:** Usuários, campanhas, membros, personagens e notas.

Esses dados possuem estrutura fixa e relacionamentos bem definidos: um usuário pertence a várias campanhas, uma campanha tem vários membros, um personagem pertence a um usuário. O modelo relacional é ideal para garantir integridade referencial com chaves estrangeiras. O Prisma fornece type-safety nas queries e gerenciamento de migrations.

Modelos: `User`, `Campaign`, `Membership`, `Character`, `CampaignNote`.

### MongoDB — Driver oficial Node.js

**Usado para:** Itens e Magias.

Itens e magias têm campos que variam conforme o tipo. Uma arma tem `dano` e `alcance`, uma poção tem `duração` e `efeito`, uma magia de área tem `areaType` e `areaSize` enquanto uma de alvo único não. O armazenamento em documentos JSON do MongoDB permite que cada registro tenha exatamente os campos que fazem sentido para ele, sem colunas nulas ou tabelas de extensão artificiais.

Coleções: `items`, `spells` (banco: `glyph`).

### Redis — Cliente oficial Node.js

**Usado para:** Sessões de login e histórico de chat das campanhas.

Sessões têm TTL curto (24h) e precisam de leitura muito rápida a cada requisição autenticada — o Redis resolve isso com acesso em memória em O(1). O chat das campanhas exige que mensagens apareçam instantaneamente para todos os membros e não precisam de persistência longa; o Redis armazena até 200 mensagens por campanha com TTL de 30 dias, sem sobrecarregar o banco relacional com escritas frequentes.

Chaves: `session:{userId}`, `chat:{campaignId}`.

### Neo4j — Driver oficial Node.js

**Usado para:** Elementos do Mundo — NPCs, Bosses, Criaturas, Lugares e suas relações.

Um mundo de RPG é naturalmente um grafo: um NPC *conhece* outro, um Boss *comanda* uma criatura, uma criatura *mora em* um lugar. Representar isso em tabelas relacionais exigiria tabelas de junção genéricas e queries complexas para navegar nas relações. No Neo4j, cada entidade é um nó e cada relação é uma aresta direta — percorrer o grafo para renderizar o mapa do mundo é uma query Cypher simples. O Mestre pode marcar nós como públicos; esses aparecem para todos os jogadores no Painel como "Mundo Revelado".

Tipos de nó: `NPC`, `Boss`, `Criatura`, `Lugar`.
Tipos de relação: `CONHECE`, `MORA_EM`, `PROTEGE`, `INIMIGO_DE`, `ALIADO_DE`, `PERTENCE_A`, `LOCALIZADO_EM`, `COMANDA`.

---

## 3. Como Executar o Projeto

### Pré-requisitos

- [Node.js](https://nodejs.org) v18 ou superior
- Conta gratuita no [Prisma Data Platform](https://console.prisma.io) (PostgreSQL + Accelerate)
- Conta gratuita no [MongoDB Atlas](https://mongodb.com/atlas)
- Conta gratuita no [Redis Cloud](https://redis.com/try-free)
- Conta gratuita no [Neo4j Aura](https://neo4j.com/cloud/aura-free)

---

### Passo 1 — Instalar dependências

```bash
npm install --legacy-peer-deps
```

---

### Passo 2 — Configurar o PostgreSQL (Prisma Data Platform)

1. Acesse [console.prisma.io](https://console.prisma.io) e crie um projeto
2. Na seção **Database**, crie um banco PostgreSQL (ele provisiona automaticamente via Prisma Postgres)
3. Copie as duas URLs exibidas:
   - **DATABASE_URL** — começa com `prisma+postgres://accelerate.prisma-data.net/...`
   - **DIRECT_URL** — começa com `postgres://...@db.prisma.io:5432/...`

---

### Passo 3 — Configurar o MongoDB Atlas

1. Acesse [mongodb.com/atlas](https://mongodb.com/atlas) e crie um projeto e um cluster gratuito (M0)
2. Em **Database Access**, crie um usuário com senha
3. Em **Network Access**, adicione `0.0.0.0/0`
4. Em **Connect → Drivers**, copie a connection string e substitua `<password>` pela senha criada

A connection string terá o formato:
```
mongodb+srv://usuario:senha@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

> As coleções `items` e `spells` são criadas automaticamente na primeira inserção.

---

### Passo 4 — Configurar o Redis Cloud

1. Acesse [redis.com/try-free](https://redis.com/try-free) e crie um banco gratuito
2. No painel do banco, clique em **Connect** e copie o comando `redis-cli -u ...`
3. A URL de conexão está embutida nesse comando, no formato:
```
redis://default:SENHA@redis-XXXXX.região.ec2.cloud.redislabs.com:PORTA
```

---

### Passo 5 — Configurar o Neo4j Aura

1. Acesse [neo4j.com/cloud/aura-free](https://neo4j.com/cloud/aura-free) e crie uma instância gratuita
2. **Salve a senha gerada** — ela é exibida apenas uma vez
3. Copie a **Connection URI** (formato `neo4j+s://xxxxxxxx.databases.neo4j.io`)

---

### Passo 6 — Criar o arquivo `.env`

Crie um arquivo chamado `.env` na raiz do projeto com o seguinte conteúdo, substituindo pelos valores obtidos nos passos anteriores:

```env
# PostgreSQL via Prisma Accelerate
DATABASE_URL="prisma+postgres://accelerate.prisma-data.net/?api_key=SEU_API_KEY"
DIRECT_URL="postgres://USUARIO:SENHA@db.prisma.io:5432/postgres?sslmode=require"

# MongoDB Atlas
MONGO_URI="mongodb+srv://usuario:senha@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority"

# Redis Cloud
REDIS_URL="redis://default:SENHA@redis-XXXXX.regiao.ec2.cloud.redislabs.com:PORTA"

# Neo4j Aura
NEO4J_URI="neo4j+s://xxxxxxxx.databases.neo4j.io"
NEO4J_USER="neo4j"
NEO4J_PASSWORD="sua_senha_neo4j"
```

---

### Passo 7 — Aplicar o schema no banco PostgreSQL

```bash
npx prisma migrate deploy
npx prisma generate
```

---

### Passo 8 — Iniciar o projeto

Abra **dois terminais** na raiz do projeto:

```bash
# Terminal 1 — Backend (porta 3001)
node index.js

# Terminal 2 — Frontend (porta 3000)
npm start
```

Acesse [http://localhost:3000](http://localhost:3000) no navegador.

---

### Resumo dos serviços utilizados

| Serviço | Plano gratuito | O que provisiona |
|---|---|---|
| [Prisma Data Platform](https://console.prisma.io) | Sim | PostgreSQL + Prisma Accelerate |
| [MongoDB Atlas](https://mongodb.com/atlas) | Sim (M0, 512MB) | Cluster MongoDB |
| [Redis Cloud](https://redis.com/try-free) | Sim (30MB) | Banco Redis |
| [Neo4j Aura](https://neo4j.com/cloud/aura-free) | Sim (AuraFree) | Instância Neo4j |
