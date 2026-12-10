# Yoofy

Workspace mobile-first para GitHub e Vercel.

## Como usar

1. Cria um Personal Access Token no GitHub com scopes `repo` + `delete_repo`
2. Cola o token na tela inicial e clica Conectar GitHub
3. Opcional: no tab Vercel, cola o token Vercel (Full Account) para importar e fazer deploy

## Funcionalidades

- Dashboard, repositorios (listar/criar/eliminar/navegar), editor com highlighting e commit
- Upload de imagens/videos ate 50 MB via Git Data API (sem conflito SHA)
- Historico de commits, Vercel (importar/deploy/estado/preview/copiar link)
- Aplicar JSON (summary + files) com commit automatico

## Deploy

O projeto usa `vercel-build.mjs` com process.exit(0) para evitar hang no Vercel.
