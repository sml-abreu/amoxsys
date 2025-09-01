# Documentação do Frontend - AMOX

## Visão Geral

O frontend do AMOX é uma **Single Page Application (SPA)** construída com HTML, CSS e JavaScript puro. A aplicação é projetada para ser reativa e eficiente, comunicando-se com o backend através de uma API REST para buscar e manipular dados.

## Estrutura de Arquivos

A pasta `public` contém todos os arquivos do frontend:

-   `index.html`: O ponto de entrada da aplicação. Contém a estrutura HTML de todas as telas e o contêiner para modais e notificações.
-   `css/`: Contém os arquivos de estilização, divididos em:
    -   `reset.css`: Normalização de estilos.
    -   `variables.css`: Variáveis CSS para cores, fontes, etc.
    -   `components.css`: Estilos para componentes reutilizáveis (botões, modais, tabelas).
    -   `layout.css`: Estilos para o layout principal (sidebar, header, etc.).
    -   `pages.css`: Estilos específicos para cada página.
    -   `responsive.css`: Media queries para responsividade.
-   `js/`: Contém a lógica da aplicação, dividida em:
    -   `app.js`: O arquivo principal que inicializa a aplicação, gerencia a navegação e o estado geral.
    -   `api.js`: Uma classe `ApiService` que encapsula todas as chamadas à API do backend.
    -   `config.js`: Contém a configuração global (`CONFIG`) e o estado da aplicação (`STATE`).
    -   `utils.js`: Funções utilitárias (formatação de data, manipulação de storage, etc.).
    -   `components.js`: Lógica para componentes de UI, como modais e toasts.
    -   `pages/`: Contém um arquivo JS para cada página, responsável por carregar dados e manipular o DOM da respectiva página (ex: `dashboard.js`, `products.js`).

## Gerenciamento de Estado

O estado global da aplicação é gerenciado por um objeto `STATE` definido em `public/js/config.js`. Este objeto centraliza informações importantes, como:

-   `token`: O token de autenticação JWT.
-   `currentPage`: A página atualmente ativa.
-   `data`: Um cache dos dados recebidos da API (produtos, usuários, etc.).
-   `filters`: O estado atual dos filtros de cada página.

## Fluxo da Aplicação

1.  **Inicialização (`app.js`)**: Ao carregar o DOM, a classe `App` é instanciada.
2.  **Autenticação**: O sistema verifica se existe um token no `localStorage`. Se sim, valida-o com o endpoint `/health`. Se não, exibe a tela de login.
3.  **Login**: Ao clicar em "Acessar Sistema", o frontend solicita um novo token ao backend (`/api/session/token`) e o armazena.
4.  **Carregamento Inicial**: Após o login, a aplicação carrega os dados essenciais (produtos, usuários, setores) e os armazena no objeto `STATE`.
5.  **Navegação**: A navegação é baseada em hashes na URL (ex: `/#products`). O `app.js` escuta as mudanças de hash, atualiza a UI e chama o método de carregamento da página correspondente (ex: `productsPage.load()`).
6.  **Interação com Páginas**: Cada arquivo em `js/pages/` exporta um objeto que controla a lógica da sua página, como carregar dados da API, renderizar tabelas, e manipular eventos de formulários e botões.

## Comunicação com a API

Toda a comunicação com o backend é centralizada na classe `ApiService` (`api.js`).

-   Ela adiciona automaticamente o `Bearer Token` nos cabeçalhos das requisições.
-   Possui métodos específicos para cada endpoint da API (ex: `getProducts()`, `createRequest()`).
-   Trata erros de forma centralizada, incluindo a invalidação de token (status 401/403), que aciona o logout automático.