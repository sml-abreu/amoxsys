# Resumo do Projeto: AMOX - Sistema de Almoxarifado

## 1. Visão Geral

O AMOX é um sistema de gestão de almoxarifado projetado para simplificar e automatizar o controle de inventário. A aplicação web oferece uma interface intuitiva para que os usuários possam gerenciar produtos, registrar entradas e saídas, e monitorar o fluxo de itens de forma centralizada.

## 2. Problema Resolvido

A principal finalidade do AMOX é solucionar a falta de controle automatizado e centralizado sobre o estoque. Ele combate problemas comuns como:
- Erros em registros manuais.
- Falta de visibilidade em tempo real sobre a quantidade de itens.
- Dificuldade em rastrear a movimentação de produtos.
- Ineficiência na gestão de requisições e reposições.

## 3. Público-Alvo

O sistema é destinado a pequenas e médias empresas ou departamentos que necessitam de uma ferramenta simples e eficaz para gerenciar seu almoxarifado, sem a complexidade e o custo de sistemas ERP de grande porte.

## 4. Funcionalidades Principais

- **Gestão de Produtos:** Cadastro e categorização de todos os itens do estoque.
- **Controle de Entradas:** Registro de novas mercadorias que chegam ao almoxarifado.
- **Gestão de Requisições:** Fluxo de solicitação, aprovação e retirada de produtos.
- **Dashboard:** Painel visual com estatísticas rápidas sobre o estado do inventário.
- **Controle de Acesso:** Gerenciamento de usuários e permissões por departamento.
- **Auditoria:** Rastreamento de todas as operações importantes realizadas no sistema para garantir a conformidade e segurança.

## 5. Arquitetura e Tecnologias

- **Backend:** Desenvolvido com **NestJS (Node.js)** e **TypeScript**, seguindo uma arquitetura modular para garantir escalabilidade e manutenção.
- **Frontend:** Uma **Single Page Application (SPA)** construída com **HTML5, CSS3 e JavaScript (Vanilla)**, focada em performance e simplicidade.
- **Comunicação:** A comunicação entre frontend e backend é feita através de uma **API RESTful**.