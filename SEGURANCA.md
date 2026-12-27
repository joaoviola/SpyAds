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

## Limites conhecidos
- Um membro convidado pode ser o primeiro a guardar a capa de um vídeo que ainda não a tem. Nunca troca uma que já exista.
- A biblioteca é partilhada por todas as contas do mesmo sistema.
