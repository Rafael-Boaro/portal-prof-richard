# CONTEXTO.md — Portal Prof. Richard
> Documento gerado na Etapa 0 da modernização. Base para todas as decisões de design, texto e funcionalidade.

---

## 1. Quem é o dono e o que ele oferece

**Prof. Richard** é um professor de **Matemática e Física** com longa carreira acadêmica:

- Mestre em Educação (UNIARA, 2018)
- Especializações em Educação (IFSP, 2022), Matemática (UNIFEG, 2000) e Administração/Finanças (UNINTER, 2015)
- Licenciaturas em **Matemática**, **Pedagogia** e **Física**
- Professor desde **2001** (Ensino Fundamental, Médio, Técnico e Superior)
- Leciona atualmente na **Universidade Paulista** e no **Centro Paula Souza (Etec)**
- **Autor de livros** nas áreas de Matemática, Física e Educação — com obras publicadas na Amazon Brasil

**O que o portal oferece:**
| Tipo de conteúdo | Exemplo |
|---|---|
| PDFs de **listas de exercícios** | Cinemática, Dinâmica, Funções, PA/PG, Estatística… |
| PDFs de **material teórico** | Notas de aula, revisões para provas |
| **Cursos gratuitos** recomendados | Links para Khan Academy, YouTube, MAXIMA |
| **Livros autorais** (vitrine + link de compra) | 9 títulos na Amazon, coleção MAXIMA |
| **Matemágicas** (curiosidades) | Truques algébricos, paradoxos, divulgação matemática |
| **Bibliografias** de cientistas | Einstein, Newton, Hawking, Galileu |

---

## 2. Público-alvo

**Alunos de Ensino Médio** (1º, 2º e 3º ano), especificamente os que:
- Estudam nas **ETecs do Centro Paula Souza** (confirmado no footer original: "Etec Prof. Rodolpho José Del Guerra")
- Frequentam aulas presenciais do Prof. Richard e usam o portal como repositório de materiais
- Buscam preparação para **vestibulares e Prova Paulista** (mencionado explicitamente nos livros e cursos)
- Idade aproximada: **14 a 18 anos**
- Nível: Ensino Médio regular; a disciplina "Estudos Avançados" aponta também para **turmas técnicas ou cursos preparatórios**

**Perfil de comportamento digital:**
- Acesso predominantemente via **celular** (alunos de escola pública/técnica)
- Precisam **localizar e baixar PDFs rapidamente**, filtrar por série e disciplina
- Sem necessidade de criar conta — o material é livre para todos

---

## 3. Tom de voz da marca

| Atributo | Descrição |
|---|---|
| **Tom geral** | Educativo, encorajador, direto; levemente informal sem perder autoridade |
| **Linguagem** | Português brasileiro claro; sem jargões técnicos excessivos |
| **Personalidade** | Professor acessível, apaixonado por matemática, que mistura rigor acadêmico com curiosidade ("Matemágicas") |
| **Referências visuais originais** | Gradiente azul ciano-escuro (`#11d1f3` → `#041647`), navbar preta, ícone da logo roxa/azul |
| **Diferencial** | Autor de livros próprios sobre MAXIMA (software de álgebra computacional) — nicho bastante específico e valorizado |

---

## 4. O que o aluno precisa fazer no site

Fluxo principal de uso (em ordem de frequência esperada):

1. **Acessar materiais por série e disciplina** → página Ensino Médio → botão "Lista de exercícios" ou "Material teórico" → download do PDF
2. **Encontrar material de revisão** antes de provas (busca por assunto)
3. **Explorar curiosidades** (Matemágicas) como complemento lúdico
4. **Ver livros** do professor e acessar links de compra (Amazon)
5. **Acessar cursos gratuitos** recomendados (links externos)
6. **Conhecer o professor** (página Bibliografias/Sobre)

---

## 5. Mapeamento completo do banco de dados existente

| Tabela | Função atual | Destino na modernização |
|---|---|---|
| `pdf_insert` | Listas de exercícios (PDF + metadados) | → `attachments` (tipo `lista`) |
| `pdf_teorico` | Material teórico (PDF + metadados) | → `attachments` (tipo `teorico`) |
| `livro_insert` | Vitrine de livros (capa + link Amazon/YouTube) | → `posts` (categoria `livros`) ou tabela própria |
| `cursos` | Links de cursos gratuitos recomendados | → `posts` (categoria `cursos`) |
| `matemagicas` | Curiosidades matemáticas (FAQ expansível) | → `posts` (categoria `curiosidades`) |
| `materias` | Disciplinas por série (Matemática, Física, Estudos Avançados) | → `categories` |
| `mensagens` | Chat entre usuários logados | ❌ **Remover** (funcionalidade de usuário comum) |
| `usuarios_profr` | Alunos + admins misturados na mesma tabela | → Dividir: somente admins ficam em `admins`; alunos removidos |

**Conteúdo a preservar obrigatoriamente:**
- 27 PDFs de listas de exercícios
- 17 PDFs de material teórico
- 9 livros autorais (com capa e link)
- 5 cursos recomendados
- 12 Matemágicas
- 9 matérias/disciplinas (3 séries × 3 disciplinas)

---

## 6. Perfis administrativos no banco legado (`cargo = 1`)

O banco legado misturava contas de alunos e administradores na mesma tabela (`usuarios_profr`). Na modernização, os perfis administrativos foram separados na tabela dedicada `admins`, removendo o cadastro público de alunos e concentrando o acesso administrativo apenas nas contas autorizadas pelo professor.

---

## 7. Funcionalidades existentes a remover (Etapa 1)

- Sistema de **cadastro de alunos** (`cadastro.php`, confirmação por e-mail via PHPMailer)
- Sistema de **login de alunos** (`login/login.php`, `logout.php`)
- **Gestão de usuários comuns** (consultar, banir, promover — `consulta.php`, `alterar.php`, `excluir.php`)
- **Chat** (`Ensino_Médio/chat/chat.php`) — requer login de usuário
- **Tabela `mensagens`** do banco (não há conteúdo relevante a migrar)
- **Tabela `usuarios_profr`** — apenas os admins (cargo=1) migram para nova tabela `admins`
- Botões "Entrar" e "Cadastrar" da navbar pública
- Plugin **VLibras** (acessibilidade de Libras) — avaliar: pode ser mantido se não impactar segurança

---

## 8. Suposições registradas

| # | Suposição | Justificativa |
|---|---|---|
| S1 | O chat não será migrado nem substituído | Requer autenticação de usuário; sem usuários comuns, perde o sentido |
| S2 | Os PDFs estão armazenados no servidor sob `Ensino_Médio/arquivos_lista/` e `arquivos_material_teorico/` | Confirmado pelos caminhos no banco |
| S3 | A identidade visual do site usa gradiente azul-ciano (#11d1f3 → #041647) como cor primária | Confirmado nos CSS de múltiplas páginas |
| S4 | "Estudos Avançados" é uma disciplina de turmas técnicas ou preparatórias, não padrão do EM regular | Pelo conteúdo (Eletrodinâmica com foco em ENEM) |
| S5 | O projeto "Richard_refatorado" com Laravel API é uma tentativa alternativa, não o sistema em produção | Contém apenas back-end API sem front completo integrado |
| S6 | O domínio em produção é hospedado em hospedagem compartilhada (PHP + MySQL/MariaDB) | Restrição da infraestrutura de produção |
| S7 | O site deve continuar em PHP puro + MySQL, sem migrar para Laravel | Hospedagem compartilhada Hostinger; troca de plataforma exigiria mudança de hospedagem |

---

## 9. Perguntas em aberto (máximo 3)

> Se estas informações não estiverem disponíveis, as suposições S1–S7 acima serão adotadas.

1. **Os PDFs físicos estão no servidor de hospedagem ou precisam ser re-uploaded?** _(impacta a estratégia de migração de arquivos)_
2. **O VLibras (plugin de Libras) deve ser mantido?** _(acessibilidade — pode ser mantido sem impacto na segurança)_
3. **A seção de contato com o professor deve ser mantida?** _(existe `contato.php` mas sem implementação visível de envio)_
