# Documentação do Backend - AMOX

## Visão Geral

O backend do sistema AMOX é construído com **NestJS**, um framework Node.js para a criação de aplicações do lado do servidor eficientes e escaláveis. Ele segue uma arquitetura modular, expondo uma API REST para o frontend e gerenciando toda a lógica de negócios e persistência de dados.

## Arquitetura

A aplicação é organizada em módulos, cada um responsável por um domínio específico da aplicação. O `AppModule` é o módulo raiz que importa todos os outros módulos de funcionalidades.

- **`ConfigModule`**: Gerencia as variáveis de ambiente de forma global.
- **`ServeStaticModule`**: Serve os arquivos estáticos do frontend a partir da pasta `public`.

### Módulos de Domínio

1.  **`SessionModule`**: Responsável pela autenticação e geração de tokens.
2.  **`DepartmentsModule`**: Gerencia os setores da empresa.
3.  **`UsersModule`**: Gerencia os usuários e sua associação a setores.
4.  **`ProductsModule`**: Gerencia o cadastro de produtos.
5.  **`EntriesModule`**: Controla o registro de entradas de produtos no estoque.
6.  **`RequestsModule`**: Controla as requisições de produtos feitas pelos usuários.
7.  **`DashboardModule`**: Fornece dados agregados para o painel principal.
8.  **`AuditModule`**: Registra logs de atividades importantes no sistema.

## Endpoints da API

A base da URL para todos os endpoints é `/api`.

| Módulo      | Endpoint                      | Verbo  | Descrição                                        |
| :---------- | :---------------------------- | :----- | :------------------------------------------------- |
| **Session** | `/session/token`              | `POST` | Gera um token de acesso (simulado).                |
| **Health**  | `/health`                     | `GET`  | Verifica o status da API (usado para validar token). |
| **Dashboard**| `/dashboard/statistics`       | `GET`  | Obtém estatísticas para o dashboard.               |
| **Products**| `/products`                   | `GET`  | Lista produtos (com filtros de tipo e estoque).    |
|             | `/products`                   | `POST` | Cria um novo produto.                              |
|             | `/products/{id}`              | `PATCH`| Atualiza um produto existente.                     |
|             | `/products/{id}`              | `DELETE`| Deleta um produto.                                 |
|             | `/products/export`            | `GET`  | Exporta a lista de produtos para CSV.              |
| **Entries** | `/entries`                    | `GET`  | Lista entradas (com filtros de produto e período). |
|             | `/entries`                    | `POST` | Cria uma nova entrada.                             |
|             | `/entries/{id}`               | `PATCH`| Atualiza uma entrada.                              |
|             | `/entries/{id}`               | `DELETE`| Deleta uma entrada.                                |
|             | `/entries/export`             | `GET`  | Exporta a lista de entradas para CSV.              |
| **Requests**| `/requests`                   | `GET`  | Lista requisições (com múltiplos filtros).         |
|             | `/requests`                   | `POST` | Cria uma nova requisição.                          |
|             | `/requests/{id}`              | `PATCH`| Atualiza uma requisição.                           |
|             | `/requests/{id}`              | `DELETE`| Deleta uma requisição.                             |
|             | `/requests/export`            | `GET`  | Exporta a lista de requisições para CSV.           |
| **Users**   | `/users`                      | `GET`  | Lista usuários (com filtro de setor).              |
|             | `/users`                      | `POST` | Cria um novo usuário.                              |
|             | `/users/{id}`                 | `PATCH`| Atualiza um usuário.                               |
|             | `/users/{id}`                 | `DELETE`| Deleta um usuário.                                 |
|             | `/users/export`               | `GET`  | Exporta a lista de usuários para CSV.              |
| **Depts**   | `/departments`                | `GET`  | Lista todos os setores.                            |
|             | `/departments`                | `POST` | Cria um novo setor.                                |
|             | `/departments/{id}`           | `PATCH`| Atualiza um setor.                                 |
|             | `/departments/{id}`           | `DELETE`| Deleta um setor.                                   |
|             | `/departments/export`         | `GET`  | Exporta a lista de setores para CSV.               |
| **Audit**   | `/audit/logs`                 | `GET`  | Lista os logs de auditoria (com filtro de limite). |
