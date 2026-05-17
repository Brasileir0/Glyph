const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const { withAccelerate } = require('@prisma/extension-accelerate');
const { MongoClient, ObjectId } = require('mongodb');

// ── Prisma (PostgreSQL via Prisma) ─────────────────────────
const prisma = new PrismaClient({
  accelerateUrl: process.env.ACCELERATE_URL
}).$extends(withAccelerate());

// ── MongoDB ───────────────────────────────────────────────────────────────
function requireMongo(res) {
  if (!mongoDB) {
    res.status(503).json({ error: 'MongoDB indisponível no momento' });
    return false;
  }
  return true;
}

const mongoUri = process.env.MONGO_URI;
if (!mongoUri) {
  console.error('❌ MONGO_URI não definida no .env');
  process.exit(1);
}

const mongoClient = new MongoClient(mongoUri, {
  tls: true,
  retryWrites: true,
  serverSelectionTimeoutMS: 10000,
  connectTimeoutMS: 10000,
});
let mongoDB;

// ── Redis ─────────────────────────────────────────────────────────────────
const { createClient } = require('redis');
const redis = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
redis.on('error', err => console.error('Redis error:', err));

const app = express();
app.use(cors());
app.use(express.json());

// ══════════════════════════════════════════════════════════════════════════
//  AUTH — PostgreSQL
// ══════════════════════════════════════════════════════════════════════════

app.get('/', (req, res) => res.send('Servidor do Glyph rodando!'));

app.post('/signup', async (req, res) => {
  const { name, nick, email, password } = req.body;
  try {
    const newUser = await prisma.user.create({ data: { name, nick, email, password } });
    console.log('Usuário cadastrado:', newUser.nick);
    res.status(201).json(newUser);
  } catch (error) {
    if (error.code === 'P2002') res.status(400).json({ error: 'Email ou Nick já em uso!' });
    else { console.error(error); res.status(500).json({ error: 'Erro interno' }); }
  }
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.password !== password)
      return res.status(401).json({ error: 'E-mail ou senha incorretos' });

    // ── Salva sessão no Redis ──
    const sessionKey = `session:${user.id}`;
    await redis.setEx(sessionKey, 86400, JSON.stringify({ id: user.id, nick: user.nick, loginAt: new Date().toISOString() }));

    const { password: _, ...userData } = user;
    res.json(userData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro no servidor' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  CAMPAIGNS — PostgreSQL
// ══════════════════════════════════════════════════════════════════════════

app.post('/campaigns', async (req, res) => {
  const { name, userId, summary } = req.body;
  const inviteCode = `GLYPH-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  try {
    const campaign = await prisma.campaign.create({
      data: {
        title: name,
        inviteCode,
        summary: summary || null,
        creatorId: userId,
        members: { create: { userId, role: 'MESTRE' } }
      }
    });
    // Invalida cache do dashboard
    await redis.del(`dashboard:${userId}`);
    res.json(campaign);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao criar campanha' });
  }
});

app.get('/user-campaigns/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const memberships = await prisma.membership.findMany({
      where: { userId },
      include: { campaign: true }
    });
    res.json(memberships || []);
  } catch (error) {
    console.error(error);
    res.status(500).json([]);
  }
});

app.post('/campaigns/join', async (req, res) => {
  const { inviteCode, userId } = req.body;
  try {
    const campaign = await prisma.campaign.findUnique({ where: { inviteCode: inviteCode.trim() } });
    if (!campaign) return res.status(404).json({ error: 'Código de convite inválido ou expirado.' });

    const existing = await prisma.membership.findFirst({ where: { campaignId: campaign.id, userId } });
    if (existing) return res.status(400).json({ error: 'Você já faz parte desta campanha!' });

    await prisma.membership.create({ data: { userId, campaignId: campaign.id, role: 'JOGADOR' } });
    // Invalida cache do dashboard
    await redis.del(`dashboard:${userId}`);
    res.status(200).json({ message: 'Sucesso!', campaignId: campaign.id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao processar entrada na jornada.' });
  }
});

app.get('/campaigns/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: { members: { include: { user: true } } }
    });
    if (!campaign) return res.status(404).json({ error: 'Não encontrada' });
    res.json({ campaign, members: campaign.members });
  } catch (error) {
    res.status(500).json({ error: 'Erro interno' });
  }
});

// PATCH /campaigns/:id — atualiza sumário e/ou história da campanha
app.patch('/campaigns/:id', async (req, res) => {
  const { id } = req.params;
  const { summary, story } = req.body;
  try {
    const data = {};
    if (summary !== undefined) data.summary = summary;
    if (story !== undefined) data.story = story;
    const updated = await prisma.campaign.update({ where: { id }, data });
    res.json(updated);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao atualizar campanha' });
  }
});

app.delete('/campaigns/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // Busca membros antes para invalidar caches
    const memberships = await prisma.membership.findMany({ where: { campaignId: id }, select: { userId: true } });
    // Deleta notas antes (FK constraint)
    await prisma.campaignNote.deleteMany({ where: { campaignId: id } });
    await prisma.membership.deleteMany({ where: { campaignId: id } });
    await prisma.campaign.delete({ where: { id } });
    // Invalida cache de todos os membros
    for (const m of memberships) {
      await redis.del(`dashboard:${m.userId}`);
    }
    res.json({ message: 'Deletada com sucesso' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao deletar' });
  }
});

app.patch('/memberships/:id', async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  try {
    const updated = await prisma.membership.update({ where: { id }, data: { role } });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar cargo' });
  }
});

app.delete('/memberships/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const membership = await prisma.membership.findUnique({ where: { id } });
    await prisma.membership.delete({ where: { id } });
    if (membership) await redis.del(`dashboard:${membership.userId}`);
    res.json({ message: 'Membro removido' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  CHAT DA CAMPANHA — Redis (PRIORIDADE)
//  Chave: chat:{campaignId}  →  lista de mensagens (JSON array, max 200)
// ══════════════════════════════════════════════════════════════════════════

// GET /chat/:campaignId — busca histórico do chat
app.get('/chat/:campaignId', async (req, res) => {
  const { campaignId } = req.params;
  try {
    const key = `chat:${campaignId}`;
    const raw = await redis.get(key);
    res.json(raw ? JSON.parse(raw) : []);
  } catch (e) {
    console.error(e);
    res.json([]);
  }
});

// POST /chat/:campaignId — envia mensagem e salva no Redis
app.post('/chat/:campaignId', async (req, res) => {
  const { campaignId } = req.params;
  const { nick, text } = req.body;
  if (!nick || !text) return res.status(400).json({ error: 'nick e text são obrigatórios' });

  try {
    const key = `chat:${campaignId}`;
    const raw = await redis.get(key);
    const messages = raw ? JSON.parse(raw) : [];

    const newMsg = {
      id: Date.now(),
      nick,
      text: text.trim(),
      time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      createdAt: new Date().toISOString()
    };

    messages.push(newMsg);
    // Mantém apenas as últimas 200 mensagens
    if (messages.length > 200) messages.splice(0, messages.length - 200);

    // Expira em 30 dias
    await redis.setEx(key, 60 * 60 * 24 * 30, JSON.stringify(messages));
    res.status(201).json(newMsg);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao salvar mensagem' });
  }
});

// DELETE /chat/:campaignId — limpa o chat (somente mestre)
app.delete('/chat/:campaignId', async (req, res) => {
  const { campaignId } = req.params;
  try {
    await redis.del(`chat:${campaignId}`);
    res.json({ message: 'Chat limpo' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao limpar chat' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  ANOTAÇÕES DA CAMPANHA — Prisma (PostgreSQL)
// ══════════════════════════════════════════════════════════════════════════

// GET /notes/:campaignId/:userId
app.get('/notes/:campaignId/:userId', async (req, res) => {
  const { campaignId, userId } = req.params;
  try {
    const note = await prisma.campaignNote.findUnique({
      where: { campaignId_userId: { campaignId, userId } }
    });
    res.json({ content: note?.content || '' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao buscar anotações' });
  }
});

// PUT /notes/:campaignId/:userId
app.put('/notes/:campaignId/:userId', async (req, res) => {
  const { campaignId, userId } = req.params;
  const { content } = req.body;
  try {
    const note = await prisma.campaignNote.upsert({
      where: { campaignId_userId: { campaignId, userId } },
      update: { content, updatedAt: new Date() },
      create: { campaignId, userId, content }
    });
    res.json(note);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao salvar anotações' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  CHARACTERS — PostgreSQL (via Prisma)
// ══════════════════════════════════════════════════════════════════════════

app.get('/characters', async (req, res) => {
  const { userId, campaignId } = req.query;
  if (!userId) return res.status(400).json({ error: 'userId obrigatório' });
  try {
    const where = { userId };
    if (campaignId) where.campaignId = campaignId;
    const characters = await prisma.character.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });
    res.json(characters);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao buscar personagens' });
  }
});

// GET /campaign-characters/:campaignId — todos personagens de uma campanha
app.get('/campaign-characters/:campaignId', async (req, res) => {
  const { campaignId } = req.params;
  try {
    const characters = await prisma.character.findMany({
      where: { campaignId },
      include: { user: { select: { nick: true, name: true } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json(characters);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao buscar personagens da campanha' });
  }
});

app.post('/characters', async (req, res) => {
  const { userId, name, race, charClass, level, hp,
          strength, dexterity, constitution, intelligence, wisdom, charisma, backstory, campaignId } = req.body;
  if (!userId || !name || !race || !charClass)
    return res.status(400).json({ error: 'Campos obrigatórios: userId, name, race, charClass' });
  try {
    const character = await prisma.character.create({
      data: {
        userId, name, race, charClass,
        level: Number(level) || 1,
        hp: hp ? Number(hp) : null,
        strength: strength ? Number(strength) : null,
        dexterity: dexterity ? Number(dexterity) : null,
        constitution: constitution ? Number(constitution) : null,
        intelligence: intelligence ? Number(intelligence) : null,
        wisdom: wisdom ? Number(wisdom) : null,
        charisma: charisma ? Number(charisma) : null,
        backstory: backstory || null,
        campaignId: campaignId || null,
      }
    });
    // Invalida cache do dashboard
    await redis.del(`dashboard:${userId}`);
    res.status(201).json(character);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao criar personagem' });
  }
});

app.put('/characters/:id', async (req, res) => {
  const { id } = req.params;
  const { name, race, charClass, level, hp,
          strength, dexterity, constitution, intelligence, wisdom, charisma, backstory, campaignId } = req.body;
  try {
    const character = await prisma.character.update({
      where: { id },
      data: {
        name, race, charClass,
        level: Number(level) || 1,
        hp: hp ? Number(hp) : null,
        strength: strength ? Number(strength) : null,
        dexterity: dexterity ? Number(dexterity) : null,
        constitution: constitution ? Number(constitution) : null,
        intelligence: intelligence ? Number(intelligence) : null,
        wisdom: wisdom ? Number(wisdom) : null,
        charisma: charisma ? Number(charisma) : null,
        backstory: backstory || null,
        campaignId: campaignId || null,
      }
    });
    res.json(character);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao atualizar personagem' });
  }
});

app.delete('/characters/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const char = await prisma.character.findUnique({ where: { id } });
    await prisma.character.delete({ where: { id } });
    if (char) await redis.del(`dashboard:${char.userId}`);
    res.json({ message: 'Personagem deletado' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao deletar personagem' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  ITEMS — MongoDB
// ══════════════════════════════════════════════════════════════════════════

app.get('/items', async (req, res) => {
  if (!requireMongo(res)) return;
  const { userId, campaignId } = req.query;
  if (!userId) return res.status(400).json({ error: 'userId obrigatório' });
  try {
    let query;
    if (campaignId) {
      query = { campaignId };
    } else {
      const memberships = await prisma.membership.findMany({
        where: { userId }, select: { campaignId: true }
      });
      const campaignIds = memberships.map(m => m.campaignId);
      query = { $or: [{ userId }, { campaignId: { $in: campaignIds } }] };
    }
    const items = await mongoDB.collection('items').find(query).sort({ createdAt: -1 }).toArray();
    res.json(items);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao buscar itens' });
  }
});

app.post('/items', async (req, res) => {
  if (!requireMongo(res)) return;
  const { userId, name, type, ...rest } = req.body;
  if (!userId || !name || !type)
    return res.status(400).json({ error: 'Campos obrigatórios: userId, name, type' });
  try {
    const result = await mongoDB.collection('items').insertOne({
      userId, name, type, ...rest, createdAt: new Date()
    });
    await redis.del(`dashboard:${userId}`);
    res.status(201).json({ _id: result.insertedId, userId, name, type, ...rest });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao criar item' });
  }
});

app.put('/items/:id', async (req, res) => {
  if (!requireMongo(res)) return;
  const { id } = req.params;
  const { _id, ...data } = req.body;
  try {
    await mongoDB.collection('items').updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...data, updatedAt: new Date() } }
    );
    res.json({ message: 'Item atualizado' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao atualizar item' });
  }
});

app.delete('/items/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await mongoDB.collection('items').deleteOne({ _id: new ObjectId(id) });
    res.json({ message: 'Item deletado' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao deletar item' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  SPELLS — MongoDB
// ══════════════════════════════════════════════════════════════════════════

app.get('/spells', async (req, res) => {
  if (!requireMongo(res)) return;
  const { userId, campaignId } = req.query;
  if (!userId) return res.status(400).json({ error: 'userId obrigatório' });
  try {
    let query;
    if (campaignId) {
      query = { campaignId };
    } else {
      const memberships = await prisma.membership.findMany({
        where: { userId }, select: { campaignId: true }
      });
      const campaignIds = memberships.map(m => m.campaignId);
      query = { $or: [{ userId }, { campaignId: { $in: campaignIds } }] };
    }
    const spells = await mongoDB.collection('spells').find(query).sort({ level: 1, name: 1 }).toArray();
    res.json(spells);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao buscar magias' });
  }
});

app.post('/spells', async (req, res) => {
  if (!requireMongo(res)) return;
  const { userId, name, school, ...rest } = req.body;
  if (!userId || !name || !school)
    return res.status(400).json({ error: 'Campos obrigatórios: userId, name, school' });
  try {
    const result = await mongoDB.collection('spells').insertOne({
      userId, name, school, ...rest, createdAt: new Date()
    });
    await redis.del(`dashboard:${userId}`);
    res.status(201).json({ _id: result.insertedId, userId, name, school, ...rest });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao criar magia' });
  }
});

app.put('/spells/:id', async (req, res) => {
  if (!requireMongo(res)) return;
  const { id } = req.params;
  const { _id, ...data } = req.body;
  try {
    await mongoDB.collection('spells').updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...data, updatedAt: new Date() } }
    );
    res.json({ message: 'Magia atualizada' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao atualizar magia' });
  }
});

app.delete('/spells/:id', async (req, res) => {
  if (!requireMongo(res)) return;
  const { id } = req.params;
  try {
    await mongoDB.collection('spells').deleteOne({ _id: new ObjectId(id) });
    res.json({ message: 'Magia deletada' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao deletar magia' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  TALENTOS — MongoDB
// ══════════════════════════════════════════════════════════════════════════

app.get('/talents', async (req, res) => {
  if (!requireMongo(res)) return;
  const { userId, campaignId } = req.query;
  if (!userId) return res.status(400).json({ error: 'userId obrigatório' });
  try {
    let query;
    if (campaignId) {
      query = { campaignId };
    } else {
      const memberships = await prisma.membership.findMany({
        where: { userId }, select: { campaignId: true }
      });
      const campaignIds = memberships.map(m => m.campaignId);
      query = { $or: [{ userId }, { campaignId: { $in: campaignIds } }] };
    }
    const talents = await mongoDB.collection('talents').find(query).sort({ createdAt: -1 }).toArray();
    res.json(talents);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao buscar talentos' });
  }
});

app.post('/talents', async (req, res) => {
  if (!requireMongo(res)) return;
  const { userId, name, type, ...rest } = req.body;
  if (!userId || !name || !type)
    return res.status(400).json({ error: 'Campos obrigatórios: userId, name, type' });
  try {
    const result = await mongoDB.collection('talents').insertOne({
      userId, name, type, ...rest, createdAt: new Date()
    });
    await redis.del(`dashboard:${userId}`);
    res.status(201).json({ _id: result.insertedId, userId, name, type, ...rest });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao criar talento' });
  }
});

app.put('/talents/:id', async (req, res) => {
  if (!requireMongo(res)) return;
  const { id } = req.params;
  const { _id, ...data } = req.body;
  try {
    await mongoDB.collection('talents').updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...data, updatedAt: new Date() } }
    );
    res.json({ message: 'Talento atualizado' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao atualizar talento' });
  }
});

app.delete('/talents/:id', async (req, res) => {
  if (!requireMongo(res)) return;
  const { id } = req.params;
  try {
    await mongoDB.collection('talents').deleteOne({ _id: new ObjectId(id) });
    res.json({ message: 'Talento deletado' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao deletar talento' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  DASHBOARD STATS — Redis cache + PostgreSQL + MongoDB
//  FIX: invalida cache após mutações; TTL reduzido para 60s
// ══════════════════════════════════════════════════════════════════════════

app.get('/dashboard/:userId', async (req, res) => {
  const { userId } = req.params;
  const { force } = req.query; // ?force=true para forçar atualização
  const cacheKey = `dashboard:${userId}`;

  try {
    // Tenta cache Redis primeiro (somente se não for forçado)
    if (!force) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json({ ...JSON.parse(cached), cached: true });
    }

    // Busca dados frescos
    const [memberships, characters] = await Promise.all([
      prisma.membership.findMany({ where: { userId }, include: { campaign: true } }),
      prisma.character.findMany({ where: { userId } }),
    ]);

    const [itemsCount, spellsCount, talentsCount] = await Promise.all([
      mongoDB.collection('items').countDocuments({ userId }),
      mongoDB.collection('spells').countDocuments({ userId }),
      mongoDB.collection('talents').countDocuments({ userId }),
    ]);

    const stats = {
      campaigns: memberships.length,
      mastering: memberships.filter(m => m.role === 'MESTRE').length,
      characters: characters.length,
      items: itemsCount,
      spells: spellsCount,
      talents: talentsCount,
      recentCampaigns: memberships.slice(0, 3).map(m => ({
        id: m.campaign.id,
        title: m.campaign.title,
        role: m.role,
        inviteCode: m.campaign.inviteCode,
      })),
      recentCharacters: characters.slice(0, 3),
    };

    // Salva no Redis por 60 segundos (era 5 minutos — muito longo)
    await redis.setEx(cacheKey, 60, JSON.stringify(stats));
    res.json({ ...stats, cached: false });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao carregar dashboard' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
//  NEO4J — NPCs, Criaturas, Lugares, Bosses (vinculados à campanha)
//  Somente o MESTRE pode criar/editar/deletar nós.
//  Tipos: NPC | Criatura | Lugar | Boss
//  Campos comuns: campaignId, name, description (texto grande), type
//  Campos extras por tipo:
//    NPC     → role (função/ocupação)
//    Boss    → difficulty (Fácil/Médio/Difícil/Lendário)
//    Criatura→ cr (challenge rating)
//    Lugar   → locationType (Cidade/Casa/Estabelecimento/Dungeon/Floresta/Outro)
// ══════════════════════════════════════════════════════════════════════════

let neo4jDriver = null;
if (process.env.NEO4J_URI) {
  const neo4j = require('neo4j-driver');
  neo4jDriver = neo4j.driver(
    process.env.NEO4J_URI,
    neo4j.auth.basic(process.env.NEO4J_USER || 'neo4j', process.env.NEO4J_PASSWORD || '')
  );
  console.log('✅ Neo4j driver inicializado');
}

// Helper: verifica se usuário é mestre da campanha
async function isMaster(userId, campaignId) {
  const m = await prisma.membership.findFirst({
    where: { userId, campaignId, role: 'MESTRE' }
  });
  return !!m;
}

// GET /neo/:campaignId — todos os nós e arestas da campanha
app.get('/neo/:campaignId', async (req, res) => {
  if (!neo4jDriver) return res.json({ nodes: [], links: [] });
  const { campaignId } = req.params;
  const { type } = req.query; // filtro opcional por tipo
  const session = neo4jDriver.session();
  try {
    let query, params;
    if (type) {
      query = `
        MATCH (n:${type} {campaignId: $campaignId})
        OPTIONAL MATCH (n)-[r]->(m {campaignId: $campaignId})
        RETURN n, r, m
      `;
      params = { campaignId };
    } else {
      query = `
        MATCH (n {campaignId: $campaignId})
        OPTIONAL MATCH (n)-[r]->(m {campaignId: $campaignId})
        RETURN n, r, m
      `;
      params = { campaignId };
    }
    const result = await session.run(query, params);
    const nodes = new Map();
    const links = [];
    result.records.forEach(record => {
      const n = record.get('n');
      const m = record.get('m');
      const r = record.get('r');
      if (n) nodes.set(n.identity.toString(), {
        id: n.identity.toString(),
        label: n.labels[0],
        ...n.properties
      });
      if (m) nodes.set(m.identity.toString(), {
        id: m.identity.toString(),
        label: m.labels[0],
        ...m.properties
      });
      if (r) links.push({
        source: r.start.toString(),
        target: r.end.toString(),
        type: r.type
      });
    });
    res.json({ nodes: Array.from(nodes.values()), links });
  } catch (e) {
    console.error(e);
    res.json({ nodes: [], links: [] });
  } finally {
    await session.close();
  }
});

// POST /neo — cria nó (somente mestre)
// Body: { campaignId, userId, type: 'NPC'|'Criatura'|'Lugar'|'Boss', name, description, ...extras }
app.post('/neo', async (req, res) => {
  if (!neo4jDriver) return res.status(503).json({ error: 'Neo4j não configurado' });
  const { campaignId, userId, type, name, description, ...extras } = req.body;

  if (!['NPC', 'Criatura', 'Lugar', 'Boss'].includes(type))
    return res.status(400).json({ error: 'Tipo inválido. Use: NPC, Criatura, Lugar ou Boss' });
  if (!campaignId || !userId || !name)
    return res.status(400).json({ error: 'campaignId, userId e name são obrigatórios' });

  const master = await isMaster(userId, campaignId);
  if (!master) return res.status(403).json({ error: 'Somente o Mestre pode criar elementos.' });

  const session = neo4jDriver.session();
  try {
    const props = { campaignId, name, description: description || '', ...extras, createdAt: new Date().toISOString() };
    const result = await session.run(
      `CREATE (n:${type} $props) RETURN n`,
      { props }
    );
    const node = result.records[0].get('n');
    res.status(201).json({ id: node.identity.toString(), label: type, ...node.properties });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao criar nó' });
  } finally {
    await session.close();
  }
});

// PUT /neo/:nodeId — edita nó (somente mestre)
app.put('/neo/:nodeId', async (req, res) => {
  if (!neo4jDriver) return res.status(503).json({ error: 'Neo4j não configurado' });
  const { nodeId } = req.params;
  const { userId, campaignId, ...updates } = req.body;

  const master = await isMaster(userId, campaignId);
  if (!master) return res.status(403).json({ error: 'Somente o Mestre pode editar elementos.' });

  const session = neo4jDriver.session();
  try {
    const setClause = Object.keys(updates).map(k => `n.${k} = $${k}`).join(', ');
    const result = await session.run(
      `MATCH (n) WHERE id(n) = toInteger($nodeId) SET ${setClause} RETURN n`,
      { nodeId, ...updates }
    );
    const node = result.records[0]?.get('n');
    if (!node) return res.status(404).json({ error: 'Nó não encontrado' });
    res.json({ id: nodeId, label: node.labels[0], ...node.properties });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao editar nó' });
  } finally {
    await session.close();
  }
});

// POST /neo/link — cria relação entre nós (somente mestre)
// Body: { userId, campaignId, sourceId, targetId, relType }
// relTypes sugeridos: CONHECE, MORA_EM, PROTEGE, INIMIGO_DE, ALIADO_DE, PERTENCE_A, LOCALIZADO_EM
app.post('/neo/link', async (req, res) => {
  if (!neo4jDriver) return res.status(503).json({ error: 'Neo4j não configurado' });
  const { userId, campaignId, sourceId, targetId, relType } = req.body;

  const master = await isMaster(userId, campaignId);
  if (!master) return res.status(403).json({ error: 'Somente o Mestre pode criar relações.' });

  const session = neo4jDriver.session();
  try {
    await session.run(
      `MATCH (a) WHERE id(a) = toInteger($sourceId)
       MATCH (b) WHERE id(b) = toInteger($targetId)
       MERGE (a)-[r:${relType}]->(b) RETURN r`,
      { sourceId, targetId }
    );
    res.json({ message: 'Relação criada' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao criar relação' });
  } finally {
    await session.close();
  }
});

// DELETE /neo/link — remove relação (somente mestre)
app.delete('/neo/link', async (req, res) => {
  if (!neo4jDriver) return res.status(503).json({ error: 'Neo4j não configurado' });
  const { userId, campaignId, sourceId, targetId, relType } = req.body;

  const master = await isMaster(userId, campaignId);
  if (!master) return res.status(403).json({ error: 'Somente o Mestre pode remover relações.' });

  const session = neo4jDriver.session();
  try {
    await session.run(
      `MATCH (a)-[r:${relType}]->(b) WHERE id(a) = toInteger($sourceId) AND id(b) = toInteger($targetId) DELETE r`,
      { sourceId, targetId }
    );
    res.json({ message: 'Relação removida' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao remover relação' });
  } finally {
    await session.close();
  }
});

// DELETE /neo/:nodeId — remove nó e suas relações (somente mestre)
app.delete('/neo/:nodeId', async (req, res) => {
  if (!neo4jDriver) return res.status(503).json({ error: 'Neo4j não configurado' });
  const { nodeId } = req.params;
  const { userId, campaignId } = req.body;

  const master = await isMaster(userId, campaignId);
  if (!master) return res.status(403).json({ error: 'Somente o Mestre pode deletar elementos.' });

  const session = neo4jDriver.session();
  try {
    await session.run(
      `MATCH (n) WHERE id(n) = toInteger($nodeId) DETACH DELETE n`,
      { nodeId }
    );
    res.json({ message: 'Nó removido' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao remover nó' });
  } finally {
    await session.close();
  }
});

// ── Visibilidade pública do Mundo (Mestre escolhe quais nós ficam visíveis) ──
// PUT /neo/:nodeId/visibility — toggle visível para todos
// Body: { userId, campaignId, publicVisible: true|false }
app.put('/neo/:nodeId/visibility', async (req, res) => {
  if (!neo4jDriver) return res.status(503).json({ error: 'Neo4j não configurado' });
  const { nodeId } = req.params;
  const { userId, campaignId, publicVisible } = req.body;

  const master = await isMaster(userId, campaignId);
  if (!master) return res.status(403).json({ error: 'Somente o Mestre pode alterar visibilidade.' });

  const session = neo4jDriver.session();
  try {
    const result = await session.run(
      `MATCH (n) WHERE id(n) = toInteger($nodeId) SET n.publicVisible = $publicVisible RETURN n`,
      { nodeId, publicVisible: publicVisible ? true : false }
    );
    const node = result.records[0]?.get('n');
    res.json({ id: nodeId, ...node?.properties });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao atualizar visibilidade' });
  } finally {
    await session.close();
  }
});

// GET /neo-public/:campaignId — nós marcados como públicos (para jogadores)
app.get('/neo-public/:campaignId', async (req, res) => {
  if (!neo4jDriver) return res.json({ nodes: [], links: [] });
  const { campaignId } = req.params;
  const session = neo4jDriver.session();
  try {
    const result = await session.run(
      `MATCH (n {campaignId: $campaignId, publicVisible: true})
       OPTIONAL MATCH (n)-[r]->(m {campaignId: $campaignId, publicVisible: true})
       RETURN n, r, m`,
      { campaignId }
    );
    const nodes = new Map();
    const links = [];
    result.records.forEach(record => {
      const n = record.get('n');
      const m = record.get('m');
      const r = record.get('r');
      if (n) nodes.set(n.identity.toString(), { id: n.identity.toString(), label: n.labels[0], ...n.properties });
      if (m) nodes.set(m.identity.toString(), { id: m.identity.toString(), label: m.labels[0], ...m.properties });
      if (r) links.push({ source: r.start.toString(), target: r.end.toString(), type: r.type });
    });
    res.json({ nodes: Array.from(nodes.values()), links });
  } catch (e) {
    console.error(e);
    res.json({ nodes: [], links: [] });
  } finally {
    await session.close();
  }
});

// Mantém rotas antigas /relations para retrocompatibilidade
app.get('/relations/:campaignId', (req, res) => res.redirect(`/neo/${req.params.campaignId}`));

// ══════════════════════════════════════════════════════════════════════════
//  START — conecta MongoDB e Redis antes de ouvir
// ══════════════════════════════════════════════════════════════════════════
const PORT = process.env.PORT || 3001;

async function start() {
  try {
    // MongoDB — opcional, não derruba o servidor se falhar
    try {
      await mongoClient.connect();
      mongoDB = mongoClient.db('glyph');
      console.log('✅ MongoDB conectado');
    } catch (mongoErr) {
      console.warn('⚠️  MongoDB não conectado — rotas de items/spells/talents indisponíveis');
      console.warn('   Erro:', mongoErr.message);
      mongoDB = null;
    }

    await redis.connect();
    console.log('✅ Redis conectado');

    app.listen(PORT, () => {
      console.log(`🚀 Back-end rodando em http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Erro ao inicializar:', err);
    process.exit(1);
  }
}

start();
