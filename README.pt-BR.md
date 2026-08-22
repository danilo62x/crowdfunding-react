# Financiamento coletivo / React

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Grátis](https://img.shields.io/badge/pre%C3%A7o-gr%C3%A1tis-brightgreen)

Uma plataforma de financiamento coletivo com os dois lados, feita em React 19, TypeScript, Vite 6 e Tailwind CSS v4: o site onde se apoia e a área onde o criador conduz. Quem apoia encontra descoberta por categoria, página da campanha com a história em blocos, barra de meta, recompensas com estoque de verdade e um fluxo de apoio que confere o mínimo, aceita valor livre acima dele e só pede endereço quando a recompensa é física. O criador tem editor em blocos, CRUD de recompensas, apoiadores exportáveis em CSV, novidades com público e agendamento, e prestação de contas por rubrica. Arrecadado, número de apoiadores e percentual da meta são derivados dos apoios confirmados — um estorno muda os números na hora — e o desfecho respeita o modelo, tudo-ou-nada ou flexível. Oito campanhas e cento e oitenta apoios vêm como dados de exemplo, persistidos em `localStorage`, sem backend nenhum.

Prévia ao vivo: https://template.dev.br/preview/crowdfunding-react/

## Telas incluídas

15 telas, cobrindo o site público e a área autenticada:

- Início: campanha em destaque com a barra de meta, campanhas em alta, categorias, projetos quase lá, últimas novidades e como funciona
- Descobrir: grade com filtros por categoria, status e prazo, e ordenação por em alta, quase lá, recém-lançadas ou encerrando
- Campanha: capa, história em blocos, barra de meta com valor, apoiadores e dias restantes, recompensas com estoque, novidades, perguntas e apoiadores recentes
- Apoiar: escolher a recompensa, valor livre acima do mínimo, dados de entrega quando a recompensa é física, e o resumo
- Categoria: as campanhas dela e quanto a categoria já arrecadou
- Como funciona: tudo-ou-nada versus flexível, taxas, prazos e um FAQ em acordeão
- Login e Registro: telas de autenticação em layout próprio
- Visão geral: arrecadado, apoiadores, percentual da meta, dias restantes, gráfico de arrecadação por dia, recompensas mais escolhidas e últimos apoios
- Campanhas: lista por status — rascunho, em análise, no ar, encerrada — com o progresso
- Editor da campanha: quatro abas — história, meta e prazo, recompensas e publicação
- Apoiadores: tabela com valor, recompensa, situação do pagamento e endereço de entrega, exportável em CSV
- Novidades: posts para os apoiadores, com público e agendamento
- Prestação de contas: onde o dinheiro foi usado, por rubrica, com percentuais
- Configurações: perfil, criador, recebimento, tema e idioma
- Não encontrado: página 404

## Stack

- React 19 com react-dom 19 e TypeScript 5.7 (strict)
- Tailwind CSS v4 configurado em CSS (`@tailwindcss/vite`)
- Vite 6 com `vite-plugin-pwa` (PWA instalável, cache offline)
- React Router 7 com um `RequireAuth` nas rotas da área logada
- Zustand 5 com o middleware `persist`
- i18next + react-i18next + detector de idioma do navegador (en, es, pt-BR)
- ApexCharts 5 via react-apexcharts
- Validação de formulário com Formik + Yup

## Requisitos

- Node.js 18 ou mais novo
- npm

## Como rodar

```bash
npm install
npm run dev
```

O Vite sobe um servidor de desenvolvimento com hot reload. A autenticação é simulada no store de auth (Zustand), então não há backend. Credenciais de demonstração:

- `criador@vaquinha.com` / `demo123`

Qualquer e-mail e senha não vazios entram; o par acima é a conta sugerida na tela de login e a dona dos dados de exemplo.

## Build de produção

```bash
npm run build
```

Roda a checagem de tipos e escreve o bundle de produção em `dist/`. Para ver localmente: `npm run preview`.

## Estrutura do projeto

```
src/
├── components/{app,layout,cf,ui}/
├── data/              types.ts, mock.ts, query.ts
├── i18n/locales/      en.json, es.json, pt-BR.json
├── pages/{public,app}/
└── stores/            auth.ts, ui.ts, crowd.ts, pledge.ts (Zustand + persist)
```

## Tema e customização

O Tailwind CSS v4 é configurado em CSS, não em arquivo de configuração JavaScript. A folha de estilo importa o Tailwind, declara a variante dark e define os tokens dentro de `@theme`: a fonte Outfit, breakpoints extras e a rampa de cor da marca (`--color-brand-25` até `--color-brand-950`). Os tokens semânticos de superfície usam o prefixo `--tx-`. O dark mode é uma classe no elemento raiz, alternada em runtime e persistida. A cor e o ícone da categoria são dados, então acrescentar uma categoria é mudança de dado, não de template.

## Internacionalização

O template vem com três idiomas: inglês, espanhol e português do Brasil. O idioma do navegador é detectado no primeiro acesso e o seletor do cabeçalho guarda a escolha. Os plurais seguem as regras CLDR do idioma ativo, então as contagens saem certas nos três. Datas, moeda e durações são formatadas por idioma.

## O mesmo sistema em outras tecnologias

O mesmo sistema existe em cinco tecnologias, com as mesmas telas e a mesma identidade visual, e todas são gratuitas:

- Vue 3.5: https://github.com/danilo62x/crowdfunding-vue3
- Angular 19: https://github.com/danilo62x/crowdfunding-angular
- Laravel 11 + Blade: https://github.com/danilo62x/crowdfunding-laravel
- HTML estático: https://github.com/danilo62x/crowdfunding-html

O catálogo completo, de templates grátis e pagos, está em https://template.dev.br

## Apoie este projeto

Este template é gratuito e licenciado sob MIT. Se ele te poupou tempo, você pode apoiar o trabalho com uma doação em https://template.dev.br/doar?template=crowdfunding-react

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
