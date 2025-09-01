# AMOX — Backend (NestJS)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **Nota:** Este é um projeto em desenvolvimento ativo. Consulte a seção [Status e Roadmap](#status-e-roadmap) para mais detalhes.

## 🚀 Começando

Siga estas instruções para configurar o projeto localmente para desenvolvimento e teste.

### 📥 Clonando o repositório

```bash
# Clone o repositório
git clone https://github.com/sml-abreu/amoxsys.git

# Acesse a pasta do projeto
cd amoxsys/project
```

### 🔧 Configuração do Ambiente

1. **Instale as dependências**
   ```bash
   npm install
   ```

2. **Configure as variáveis de ambiente**
   Crie um arquivo `.env` na raiz do projeto com as configurações necessárias.

3. **Inicie o servidor de desenvolvimento**
   ```bash
   npm run start:dev
   ```

O servidor estará disponível em `http://localhost:3000` por padrão.

---

Uma API para apoiar o dia a dia do almoxarifado: cadastro e controle de produtos, entradas, requisições, usuários e setores. A proposta é oferecer uma base simples, confiável e fácil de manter para operações de estoque.

Status: Em desenvolvimento (WIP). As funcionalidades, endpoints e regras podem mudar à medida que avançamos.

## Sumário

- Sobre o projeto
- Status e Roadmap
- Visão Geral
- Requisitos
- Como Executar
- Estrutura de Pastas
- Persistência (CSV)
- Autenticação e Segurança
- Validações Globais
- Regras de Negócio
- Endpoints da API (com exemplos)
- Exportação CSV
- Logs e Auditoria
- Scripts NPM, Lint e Formatação
- Licença

## Sobre o projeto

O objetivo é centralizar o controle de materiais, tornando o processo de entrada e saída transparente e auditável. Priorizamos:
- Simplicidade: interface de API clara e sem dependências complexas (usa arquivos CSV para dados).
- Confiabilidade: logs de auditoria para cada ação importante.
- Foco no essencial: primeiro resolver cadastro, estoque e rastreabilidade; integrações e relatórios avançados vêm depois.

Para quem é:
- Equipes de almoxarifado/estoque em pequenas e médias operações.
- Times que precisam iniciar rápido sem configurar banco de dados.

O que este backend não é (por enquanto):
- Um ERP completo ou ferramenta de BI.
- Um sistema com controles de acesso por perfil/permissão.

## Status e Roadmap

Estado atual (parcialmente implementado):
- Sessão (token simples para evitar 2 sessões), Setores, Usuários, Produtos
- Entradas (somam no estoque), Requisições (baixam do estoque)
- Dashboard com estatísticas e atividades recentes
- Auditoria gravada em CSV

Próximos passos planejados:
- Documentação interativa (Swagger)
- Testes automatizados e cobertura
- Integração com frontend (Static)
- Observabilidade (logs estruturados e métricas)

Observação: o escopo e a ordem podem mudar conforme feedback dos usuários.

## Visão Geral

- Framework: NestJS 11 (`@nestjs/*`).
- Linguagem: TypeScript.
- Armazenamento: arquivos CSV na pasta `data/`.
- Módulos: `session`, `departments`, `users`, `products`, `entries`, `requests`, `dashboard`, `audit`.
- Serviços comuns: `CsvService`, `AuditService`, `PendingOperationsService`.
- Autenticação: token de sessão (Bearer) salvo em `data/session.json` e validado em `SessionGuard`.
- CORS habilitado (origem livre) e validação global com `class-validator`/`class-transformer`.
- Servidor padrão: porta 3000.

Arquivos principais:
- `src/main.ts`: bootstrap da aplicação, CORS, pipes globais, recuperação de operações pendentes e start.
- `src/app.module.ts`: composição dos módulos e `ServeStaticModule` (serve `public/` se existir).
- `src/app.controller.ts`: healthcheck `GET /api/health`.

## Requisitos

- Node.js >= 20
- npm >= 10

## Como Executar

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Ambiente (opcional): o projeto carrega `ConfigModule.forRoot()`, mas atualmente não há uso direto de variáveis de ambiente. Porta fixa em 3000.
3. Desenvolvimento (watch):
   ```bash
   npm run start:dev
   ```
4. Produção:
   ```bash
   npm run build
   npm run start:prod
   ```

Após subir, acesse:
- API base: http://localhost:3000/api
- Healthcheck: http://localhost:3000/api/health
- Se houver frontend estático em `public/`, ele será servido em http://localhost:3000

## Estrutura de Pastas

```
project/
├─ data/                      # Arquivos CSV e JSON de sessão/pendências
│  ├─ products.csv
│  ├─ users.csv
│  ├─ departments.csv
│  ├─ entries.csv
│  ├─ requests.csv
│  ├─ audit.csv
│  ├─ session.json
│  └─ pending_operations.json
├─ src/
│  ├─ common/
│  │  ├─ guards/session.guard.ts
│  │  ├─ interfaces/*.ts
│  │  └─ services/{csv,audit,pending-operations}.service.ts
│  ├─ modules/
│  │  ├─ session/
│  │  ├─ departments/
│  │  ├─ users/
│  │  ├─ products/
│  │  ├─ entries/
│  │  ├─ requests/
│  │  ├─ dashboard/
│  │  └─ audit/
│  ├─ app.controller.ts
│  ├─ app.module.ts
│  └─ main.ts
├─ dist/                      # Build compilado (gerado)
├─ package.json
├─ tsconfig*.json
└─ eslint.config.mjs
```

## Persistência (CSV)

- Implementada via `CsvService` (`src/common/services/csv.service.ts`).
- Leitura com `csv-parser` e escritura com `csv-writer`.
- Cabeçalhos são definidos nos serviços de cada domínio e garantem consistência dos CSVs.
- Soft delete por campo `active` (quando aplicável) em `products.csv`, `users.csv`, `departments.csv`.

Arquivos e colunas (principais):
- `products.csv`: `id,description,brand,type,quantity,active,createdAt,updatedAt`
- `users.csv`: `id,name,registration,position,departmentId,active,createdAt,updatedAt`
- `departments.csv`: `id,name,description,active,createdAt,updatedAt`
- `entries.csv`: `id,productId,quantity,entryDate,supplier,createdAt,updatedAt`
- `requests.csv`: `id,productId,userId,departmentId,quantity,requestDate,createdAt,updatedAt`
- `audit.csv`: `id,timestamp,action,entity,entityId,details`

## Autenticação e Segurança

- Fluxo de sessão simples com token UUID:
  - `POST /api/session/token` gera um novo token e grava em `data/session.json`.
  - As rotas protegidas usam `SessionGuard` para validar o header `Authorization: Bearer <token>`.
- Rotas protegidas: todos os controladores sob `/api/*` exceto `/api/health` e `/api/session/token`.
- Mensagens de erro e logs em pt-BR. Ex.: 401 para token ausente/inválido.

Exemplo:
```bash
curl -X POST http://localhost:3000/api/session/token
# => { "token": "<uuid>" }

curl -H "Authorization: Bearer <uuid>" http://localhost:3000/api/health
```

## Validações Globais

Em `main.ts`:
- `ValidationPipe` com `whitelist`, `forbidNonWhitelisted`, `transform` (conversões implícitas).
- DTOs usam `class-validator` e retornam mensagens em pt-BR.

## Regras de Negócio

- Produtos, Setores e Usuários têm soft delete: apenas registros com `active=true` são listados.
- Estoque de Produtos:
  - Ajustado exclusivamente por `entries` (somam) e `requests` (subtraem).
  - Não permite resultado negativo.
  - Atualização direta de `quantity` é bloqueada; use fluxos de entrada/requisição.
- Unicidade:
  - `departments.name` único entre ativos.
  - `users.registration` único entre ativos.
  - `products` devem ser únicos por combinação `description + brand` entre ativos.
- Concorrência/Consistência:
  - `PendingOperationsService` mantém locks por `productId` e registra operações pendentes em `data/pending_operations.json`.
  - Na inicialização, operações pendentes são verificadas e o arquivo é limpo (com warning no log), evitando estados inconsistentes.

## Endpoints da API

Base: `http://localhost:3000/api`

### Health
- `GET /health` — status da API.

### Sessão
- `POST /session/token` — gera e retorna `{ token }`.

### Setores (Departments)
- `POST /departments` — cria setor.
- `GET /departments` — lista ativos.
- `GET /departments/export` — CSV.
- `GET /departments/:id` — detalhe.
- `PATCH /departments/:id` — atualiza nome/descrição.
- `DELETE /departments/:id` — soft delete.

Exemplo (criação):
```bash
curl -X POST http://localhost:3000/api/departments \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Manutenção","description":"Equipe de manutenção"}'
```

### Usuários (Users)
- `POST /users` — cria usuário (verifica `departmentId`).
- `GET /users?departmentId=` — lista por setor (opcional).
- `GET /users/export` — CSV.
- `GET /users/:id` — detalhe.
- `PATCH /users/:id` — atualiza.
- `DELETE /users/:id` — soft delete.

Corpo (create/update):
```json
{
  "name": "Fulano",
  "registration": "A123",
  "position": "Auxiliar",
  "departmentId": "<uuid-department>"
}
```

### Produtos (Products)
- `POST /products` — cria produto (inicia `quantity=0`).
- `GET /products?type=&stock=` — filtros opcionais:
  - `type`: exemplos como `maintenance`, `cleaning`, `ppe`, etc.
  - `stock`: `zero` (0), `low` (1..9) ou `all` (sem filtro)
- `GET /products/export` — CSV.
- `GET /products/:id` — detalhe.
- `PATCH /products/:id` — atualiza descrição/marca/tipo (não altera `quantity`).
- `DELETE /products/:id` — soft delete.

Corpo (create/update):
```json
{
  "description": "Luvas nitrílicas",
  "brand": "Marca X",
  "type": "ppe"
}
```

### Entradas (Entries)
- `POST /entries` — cria entrada e soma no estoque.
- `GET /entries?productId=&period=` — filtros opcionais; `period`: `today|week|month|year`.
- `GET /entries/export` — CSV.
- `GET /entries/:id` — detalhe.
- `PATCH /entries/:id` — atualiza e ajusta estoque pela diferença.
- `DELETE /entries/:id` — remove e subtrai do estoque (não permite negativo).

Corpo (create/update):
```json
{
  "productId": "<uuid-product>",
  "quantity": 10,
  "entryDate": "2025-08-01",
  "supplier": "Fornecedor Y"
}
```

### Requisições (Requests)
- `POST /requests` — cria requisição (verifica estoque) e subtrai do produto.
- `GET /requests?departmentId=&userId=&productId=&period=` — filtros opcionais; `period`: `today|week|month|year`.
- `GET /requests/export` — CSV.
- `GET /requests/:id` — detalhe.
- `PATCH /requests/:id` — atualiza e ajusta estoque pela diferença.
- `DELETE /requests/:id` — exclui e devolve ao estoque.

Corpo (create/update):
```json
{
  "productId": "<uuid-product>",
  "userId": "<uuid-user>",
  "departmentId": "<uuid-department>",
  "quantity": 3,
  "requestDate": "2025-08-02"
}
```

### Dashboard
- `GET /dashboard/statistics` — estatísticas agregadas e atividades recentes.

Resposta (exemplo):
```json
{
  "products": { "total": 42, "lowStock": 5, "zeroStock": 2, "status": "alert" },
  "entries": { "total": 120, "lastMonth": 18 },
  "requests": { "total": 300, "lastWeek": 27 },
  "recentActivities": [
    { "id": "...", "action": "CREATE_PRODUCT", "entity": "Products", "timestamp": "...", "description": "Produto criado" }
  ]
}
```

### Auditoria (Audit)
- `GET /audit/logs?limit=50` — últimas atividades (lidas de `audit.csv`).

## Exportação CSV

- Endpoints `.../export` retornam arquivos com `Content-Type: text/csv; charset=utf-8`.
- Colunas seguem os campos de cada domínio (vide Persistência).

## Logs e Auditoria

- `AuditService` registra ações (create/update/delete e ajustes) em `audit.csv` com detalhes em JSON (`details`).
- `DashboardService` usa estes logs para compor `recentActivities`.

## Scripts NPM, Lint e Formatação

- Scripts:
  - `start`: inicia a API.
  - `start:dev`: inicia com watch.
  - `start:prod`: roda `node dist/main` (após build).
  - `build`: `nest build`.
  - `lint`: ESLint (com Prettier plugin) em `src/`.
  - `format`: Prettier em `src/**/*.ts`.
- ESLint: `eslint.config.mjs` com `typescript-eslint` e regras principais.
- Prettier: executado via `npm run format`.

## Licença

MIT.
