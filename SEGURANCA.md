# Segurança

O Farejo traz o **Guardião** (bloqueio de IP e navegador, armadilhas, prova de pessoa, sessões copiadas). O painel está em `/guardiao`, só para o dono.

## Revisão de 28/12/2026
Método: modo de revisão de alterações da skill de auditoria da Cloudflare (`security-audit-skill`), sobre a ligação ao TikTok, o funil nos cartões, as capas e o enchimento automático. Foi feita por quem escreveu o código, não por um auditor de fora.

| Gravidade | O que era | Correção |
|---|---|---|
| Média | Um membro podia gastar o limite diário do TikTok de todos em `/api/encher` | Só o dono |
| Baixa | Pesquisas ao vivo sem limite por conta | 90 por hora |
| Baixa | Renovar vídeos caducados sem limite | 3 por anúncio e por hora |
| Baixa | Guardar capas e pedir fichas sem limite | 600 e 60 por hora |
| Baixa | Nome de rede vindo de fora comparado com `in`, que aceita nomes internos do JavaScript | `Object.hasOwn` |

## Segunda revisão de 28/12/2026
Sobre as contas, as permissões, a recolha automática e o funil novo. Mesmo método, outra vez feita por quem escreveu o código.

| Gravidade | O que era | Correção |
|---|---|---|
| Alta | Uma página de venda feita de propósito podia encravar a leitura do funil durante minutos (expressões sem limite sobre 900 KB) | Leitura sempre para a frente e com limites, com teste |
| Média | Esconder um botão não chega para tirar uma função a um membro | Cada rota, cada página e a extensão confirmam a permissão no servidor |
| Média | Eliminar uma conta perdia tudo com um clique | Dois passos, e 30 dias para recuperar |
| Baixa | `/api/pulso` é público, para o GitHub o poder chamar | Não lê nem devolve dados. Uma volta de quatro em quatro minutos, em toda a base |
| Baixa | Limites por conta podiam ser passados com dois pedidos ao mesmo tempo | Contam-se na base, numa só ida |

Provas em `testes/contas.py` (43) e `testes/novo.test.ts`.

## Limites conhecidos
- Um membro convidado pode ser o primeiro a guardar a capa de um vídeo que ainda não a tem. Nunca troca uma que já exista.
- A biblioteca é partilhada por todas as contas do mesmo sistema.
