-- Script de inicialização do banco PostgreSQL
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY,
  matricula VARCHAR(20) UNIQUE NOT NULL,
  nome VARCHAR(100) NOT NULL,
  tipo VARCHAR(20) NOT NULL,
  senha VARCHAR(100) NOT NULL,
  setor VARCHAR(50),
  disponivel BOOLEAN,
  localizacao VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS solicitacoes (
  id UUID PRIMARY KEY,
  enfermeiro_id UUID REFERENCES usuarios(id),
  paciente VARCHAR(100) NOT NULL,
  situacao TEXT,
  recursos TEXT,
  urgencia VARCHAR(20),
  local_origem VARCHAR(100),
  local_destino VARCHAR(100),
  status VARCHAR(20),
  criada_em TIMESTAMP,
  atribuida_em TIMESTAMP,
  aceita_em TIMESTAMP,
  finalizada_em TIMESTAMP,
  maqueiro_id UUID REFERENCES usuarios(id)
);

-- Usuários de exemplo
INSERT INTO usuarios (id, matricula, nome, tipo, senha, setor, disponivel, localizacao)
VALUES
  ('11111111-1111-1111-1111-111111111111', '12345', 'João Enfermeiro', 'enfermeiro', '$2a$10$9Z1Z1Z1Z1Z1Z1Z1Z1Z1Z1O', 'UTI', NULL, NULL),
  ('22222222-2222-2222-2222-222222222222', '67890', 'Maria Maqueiro', 'maqueiro', '$2a$10$9Z1Z1Z1Z1Z1Z1Z1Z1Z1Z1O', NULL, TRUE, 'Andar 1');
