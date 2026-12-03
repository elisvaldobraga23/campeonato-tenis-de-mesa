
# 🏓 Campeonato de Tênis de Mesa

Sistema web para gerenciamento e acompanhamento de campeonatos de tênis de mesa. A aplicação permite organizar jogadores, criar grupos, gerenciar partidas, registrar resultados e acompanhar o chaveamento até a final.

## 🚀 Funcionalidades

### 🔐 Administração
- Login de administrador com autenticação pelo Firebase.
- Acesso restrito à área de gerenciamento.
- Gerenciamento das categorias do campeonato.

### 👥 Gerenciamento de grupos
- Criação e organização de grupos.
- Cadastro e gerenciamento de jogadores.
- Organização das partidas da fase de grupos.

### 🏆 Chaveamento
- Geração automática do chaveamento eliminatório.
- Suporte às fases de oitavas de final, quartas de final, semifinal e final.
- Avanço automático dos vencedores para a próxima fase.
- Tratamento de BYE (folga) quando necessário.

### 📊 Resultados e classificação
- Registro dos resultados das partidas.
- Atualização automática do chaveamento conforme os resultados.
- Acompanhamento das partidas por categoria.

### 🌐 Tabela pública
- Página pública para acompanhar o campeonato.
- Visualização dos jogos e resultados.
- Exibição do pódio com campeão, vice-campeão e dois terceiros colocados após a conclusão das partidas necessárias.

## 🛠️ Tecnologias utilizadas

- **Vue 3** — construção da interface.
- **Vite** — ferramenta de desenvolvimento e build.
- **Vue Router** — gerenciamento de rotas.
- **Firebase Authentication** — autenticação do administrador.
- **Cloud Firestore** — armazenamento e sincronização dos dados.
- **Iconify** — biblioteca de ícones.
- **CSS3** — estilização e responsividade.

## 📂 Estrutura do projeto

```text
src/
├── assets/
│
├── components/
│   ├── Chaveamento.vue
│   ├── CriarGrupo.vue
│   ├── GerarChaveamento.vue
│   ├── GerenciarGrupos.vue
│   ├── ListaJogos.vue
│   ├── RegistrarResultado.vue
│   ├── SeletorCategoria.vue
│   └── TabelaGrupo.vue
│
├── composables/
│   └── useCampeonato.js
│
├── router/
│
├── services/
│   └── firebase.js
│
├── views/
│   ├── ControleView.vue
│   ├── LoginView.vue
│   └── TabelaPublicaView.vue
│
├── App.vue
└── main.js
```

## ⚙️ Como executar o projeto

### 1. Clone o repositório

```bash
git clone https://github.com/elisvaldobraga23/campeonato-tenis-de-mesa.git
```

### 2. Entre na pasta

```bash
cd campeonato-tenis-de-mesa
```

### 3. Instale as dependências

```bash
npm install
```

### 4. Configure o Firebase

Crie um projeto no Firebase e configure o Authentication e o Cloud Firestore.

Crie um arquivo `.env` na raiz do projeto com as variáveis necessárias:

```env
VITE_FIREBASE_API_KEY=sua_api_key
VITE_FIREBASE_AUTH_DOMAIN=seu_auth_domain
VITE_FIREBASE_PROJECT_ID=seu_project_id
VITE_FIREBASE_STORAGE_BUCKET=seu_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
VITE_FIREBASE_APP_ID=seu_app_id
VITE_ADMIN_UID=uid_do_administrador
```

> Não compartilhe suas credenciais privadas. Configure também as regras de segurança do Firestore para permitir somente as operações autorizadas.

### 5. Execute o projeto

```bash
npm run dev
```

O Vite disponibilizará um endereço local para acessar a aplicação.

### 6. Gere a versão de produção

```bash
npm run build
```

## 📌 Categorias

Atualmente, o sistema trabalha com as seguintes categorias:

- Iniciante I
- Iniciante II

## 👨‍💻 Desenvolvedor

**Elisvaldo Braga Monteiro**

Desenvolvedor Front-end e FullStack em formação.

- GitHub: [@elisvaldobraga23](https://github.com/elisvaldobraga23)
- LinkedIn: [Elisvaldo Braga](https://www.linkedin.com/in/elisvaldo-braga/)

---

Desenvolvido para facilitar a organização, o gerenciamento e o acompanhamento de campeonatos de tênis de mesa. 🏓
