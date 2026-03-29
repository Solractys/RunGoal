# RunGoal — Plano de Desenvolvimento

## Visão Geral

App web de geração de treinos de corrida personalizados, 100% frontend, sem backend.

**Stack:** React + TypeScript + Vite · Tailwind CSS · shadcn/ui · js-cookie · lucide-react

---

## Fase 0 — Scaffold e Configuração

**Objetivo:** Ambiente de desenvolvimento pronto e funcional.

- [ ] `npm create vite@latest` com template `react-ts`
- [ ] Instalar e configurar Tailwind CSS v3
- [ ] Instalar e configurar shadcn/ui (init + tema escuro)
- [ ] Instalar dependências: `js-cookie`, `@types/js-cookie`, `lucide-react`
- [ ] Definir paleta de cores no `tailwind.config.ts` (tons escuros + acento laranja/verde-limão)
- [ ] Estrutura de pastas:
  ```
  src/
    components/      # Componentes de UI
    pages/           # Telas/etapas do fluxo
    engine/          # Lógica de geração de treinos
    hooks/           # Custom hooks
    types/           # Interfaces e tipos TypeScript
    utils/           # Helpers (formatação de pace, etc.)
    store/           # Estado global (Context ou Zustand)
  ```
- [ ] Configurar `tsconfig.json` com `strict: true` e path aliases (`@/`)

**Entregável:** App rodando em `localhost:5173` com Hello World estilizado.

---

## Fase 1 — Tipos e Engine de Treinos

**Objetivo:** Núcleo da lógica de negócio, testável de forma isolada.

### 1.1 Definição de Tipos (`src/types/`)

```typescript
// Tipos principais a implementar
UserGoal        // distância, pace, prazo, dias/semana
FitnessLevel    // 'beginner' | 'intermediate' | 'advanced'
WorkoutType     // 'easy' | 'fartlek' | 'intervals' | 'strength' | 'long'
WorkoutSession  // nome, tipo, distância, pace(s), descrição, duração estimada
WeeklyPlan      // semana n, array de WorkoutSession
```

### 1.2 Utilitários de Pace (`src/utils/pace.ts`)

- `parsePace(str: string): number` — converte `"5:30"` → segundos por km
- `formatPace(seconds: number): string` — converte segundos → `"5:30"`
- `addPaceOffset(pace: number, offsetSeconds: number): number`
- `estimateDuration(distanceKm: number, paceSeconds: number): string`

### 1.3 Engine de Geração (`src/engine/workoutEngine.ts`)

- Recebe `UserGoal` + `FitnessLevel`
- Calcula paces derivados (leve, fartlek, tiros, longo) com base no pace alvo e nível
- Aplica multiplicadores de volume por nível (60–70% / 75–85% / 85–100%)
- Gera array de `WorkoutSession` para a semana (3, 4 ou 5 dias)
- Inclui progressão por semana (`weekNumber` como parâmetro opcional)
- Gera descrição textual completa de cada treino (aquecimento, bloco principal, volta à calma)

**Entregável:** Engine exportado e funcionando via console/teste manual.

---

## Fase 2 — Estado Global e Persistência

**Objetivo:** Gerenciar estado da aplicação e persistir dados com cookies.

### 2.1 Context / Store (`src/store/`)

- `AppContext` ou hook `useAppStore` com:
  - `goal: UserGoal | null`
  - `level: FitnessLevel | null`
  - `weeklyPlan: WeeklyPlan | null`
  - `currentWeek: number`
  - Ações: `setGoal`, `setLevel`, `generatePlan`, `resetAll`

### 2.2 Hook de Persistência (`src/hooks/useCookieStorage.ts`)

- Salva `goal` e `level` em cookies via `js-cookie` (expiração: 90 dias)
- Ao inicializar o app, tenta carregar dados salvos e re-gera o plano automaticamente
- `clearStorage()` para o botão de reset

**Entregável:** Estado persiste entre reloads do navegador.

---

## Fase 3 — Fluxo de Onboarding (Etapas 1 e 2)

**Objetivo:** Formulário multi-etapas para coleta de dados do usuário.

### 3.1 Etapa 1 — Meta Principal (`src/pages/GoalSetup.tsx`)

Campos:
- Distância alvo: Select ou Input numérico (opções sugeridas: 5 km, 10 km, 21 km, 42 km + custom)
- Pace alvo: Input no formato `mm:ss` com validação
- Prazo em semanas: Slider ou Select (4, 6, 8, 12, 16 semanas)
- Dias disponíveis: Toggle group (3, 4 ou 5)

### 3.2 Etapa 2 — Nível de Condicionamento (`src/pages/LevelSetup.tsx`)

- Tabela de referência (Iniciante / Intermediário / Avançado)
- Cards clicáveis para seleção de nível
- Highlight visual no nível selecionado

### 3.3 Navegação entre etapas

- Barra de progresso no topo (Etapa 1 de 2 → Etapa 2 de 2 → Plano)
- Validação antes de avançar
- Botão Voltar entre etapas

**Entregável:** Fluxo completo de onboarding com validação.

---

## Fase 4 — Visualização do Plano Semanal

**Objetivo:** Tela principal com calendário de treinos.

### 4.1 Calendário Semanal (`src/pages/WeeklyPlan.tsx`)

- Grid responsivo de cards por dia de treino
- Cada card exibe:
  - Nome do treino
  - Badge de tipo (leve / qualidade / força / longo) com cor distinta
  - Distância total
  - Pace alvo ou range
  - Ícone lucide-react (ex: `Zap` para qualidade, `Heart` para leve)

### 4.2 Modal de Detalhes (`src/components/WorkoutDetail.tsx`)

- Abre ao clicar no card (shadcn `Dialog` ou `Sheet`)
- Exibe descrição completa do treino
- Seções: Aquecimento · Bloco Principal · Volta à Calma
- Estimativa de tempo total
- Pace detalhado por fase

### 4.3 Controles da tela principal

- Botão "Gerar nova semana" (avança `currentWeek + 1`)
- Navegação entre semanas (anterior / próxima)
- Botão "Editar meta" (volta ao onboarding)
- Botão "Limpar dados / Redefinir" (limpa cookies + reseta estado)

**Entregável:** Tela principal funcional com modal de detalhes.

---

## Fase 5 — Polimento Visual e Responsividade

**Objetivo:** Interface final alinhada ao design spec do planejamento.

- [ ] Tema escuro como padrão, com acentos laranja (`#F97316`) ou verde-limão (`#84CC16`)
- [ ] Layout mobile-first com breakpoints para tablet e desktop
- [ ] Animações suaves em transições de etapas (Framer Motion ou CSS transitions)
- [ ] Skeleton loaders nos cards enquanto o plano é gerado
- [ ] Empty states e mensagens de erro amigáveis
- [ ] Tipografia esportiva (fonte Inter ou Space Grotesk via Google Fonts)
- [ ] Favicon e meta tags (PWA-ready: `manifest.json` + `service worker` básico para offline)

**Entregável:** App com visual finalizado, responsivo e offline-capable.

---

## Fase 6 — QA e Entrega

- [ ] Testar todos os fluxos: 3, 4 e 5 dias × 3 níveis × diferentes paces
- [ ] Validar formatação de pace em casos extremos (ex: pace > 10:00, distâncias longas)
- [ ] Testar persistência em cookies (reload, fechar aba, abrir em nova aba)
- [ ] Testar responsividade (mobile 375px, tablet 768px, desktop 1280px)
- [ ] Build de produção: `npm run build` + checar bundle size
- [ ] Deploy (Vercel / GitHub Pages / Netlify — a definir)

---

## Questões em Aberto

> Aguardando resposta do usuário antes de começar o desenvolvimento:

1. **Scaffold:** Vite puro ou Next.js?
2. **UI Library:** shadcn/ui apenas, MUI apenas, ou ambos?
3. **Idioma da UI:** Confirmar português brasileiro.
4. **Semanas múltiplas:** Apenas "próxima semana" ou plano completo com todas as semanas até o prazo?
5. **Nome do diretório:** Usar `my_training_gen` existente ou criar `rungoal`?

---

## Estimativa de Complexidade por Fase

| Fase | Complexidade | Dependências |
|------|-------------|--------------|
| 0 — Scaffold | Baixa | — |
| 1 — Engine | Alta | Fase 0 |
| 2 — Estado/Cookies | Média | Fase 1 |
| 3 — Onboarding | Média | Fase 2 |
| 4 — Plano Semanal | Alta | Fases 1, 2, 3 |
| 5 — Polimento | Média | Fase 4 |
| 6 — QA | Baixa | Fase 5 |
