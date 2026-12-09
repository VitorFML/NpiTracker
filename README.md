# Material Tracker Frontend

Tela em React + Vite para controle de itens/material/componentes por modelo.

## Como executar

```bash
npm install
npm run dev
```

Abra no navegador:

```txt
http://localhost:5173
```

## Backend futuro

As rotas HTTP já estão separadas em:

```txt
src/services/materialTrackerApi.js
```

Por padrão, o projeto usa dados mockados para permitir teste sem backend.

Para conectar no backend:

1. Crie um arquivo `.env` na raiz do projeto.
2. Configure:

```env
VITE_USE_MOCK=false
VITE_API_BASE_URL=http://localhost:1880/api/material-tracker
```

## Rotas previstas

```txt
GET    /models
GET    /models/:modelId/items
POST   /models
PUT    /models/:modelId/image
PUT    /models/:modelId/client
POST   /items
PUT    /items/:itemId
DELETE /items/:itemId
```
