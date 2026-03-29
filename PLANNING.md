Crie um app web chamado **RunGoal** — um gerador de treinos de corrida personalizado com base em uma meta principal do usuário.

---

## Stack

- React + TypeScript
- Tailwind CSS
- shadcn/ui + Material UI
- Cookies do navegador (js-cookie) para persistência local
- Sem backend

---

## Fluxo do App

### Etapa 1 — Definir a Meta Principal
O usuário preenche:
- Distância alvo (ex: 5 km, 10 km, 21 km)
- Pace alvo em min/km (ex: 5:30, 6:00)
- Prazo para atingir a meta (ex: 8 semanas)
- Dias disponíveis por semana para treinar (3, 4 ou 5 dias)

### Etapa 2 — Definir o Nível de Condicionamento
O usuário escolhe entre três níveis: Iniciante, Intermediário ou Avançado.

Exibir uma tabela de referência clara para ajudar o usuário a se identificar:

| Nível         | Descrição                                                                 | Prova de referência                          |
|---------------|---------------------------------------------------------------------------|----------------------------------------------|
| Iniciante     | Nunca correu ou corre há menos de 6 meses, sem regularidade               | Consegue correr até 2 km sem parar           |
| Intermediário | Corre com regularidade há pelo menos 6 meses, completa 5 km sem dificuldade | Consegue correr 5 km em até 40 minutos      |
| Avançado      | Treina há mais de 1 ano com consistência, já completou provas organizadas  | Consegue correr 10 km em menos de 60 minutos |

### Etapa 3 — Gerar Plano Semanal
Após preencher os dados, gerar automaticamente a semana de treinos com base nos parâmetros informados.

---

## Lógica de Geração dos Treinos

### Tipos de treino por dias disponíveis na semana:

**3 dias:**
- Dia 1: Treino leve (rodagem)
- Dia 2: Treino de qualidade (fartlek ou intervalado)
- Dia 3: Treino longo (objetivo de progredir em direção à meta)

**4 dias:**
- Dia 1: Treino leve
- Dia 2: Treino de qualidade (fartlek)
- Dia 3: Treino de força/resistência (tiros curtos + fortalecimento)
- Dia 4: Treino longo

**5 dias:**
- Dia 1: Treino leve
- Dia 2: Treino de qualidade (fartlek)
- Dia 3: Treino de força/resistência
- Dia 4: Treino leve regenerativo
- Dia 5: Treino longo

### Cálculo de paces por treino (baseado no pace alvo e nível):

- **Treino leve / regenerativo:** pace alvo + 1:30 a 2:00 min/km
- **Fartlek:** alternar entre pace alvo - 0:30 min/km (rápido) e pace alvo + 1:00 min/km (recuperação)
- **Intervalado / tiros:** repetições a pace alvo - 0:20 a - 0:40 min/km com descanso ativo
- **Treino longo:** pace alvo + 0:45 a + 1:15 min/km (confortável), distância progressiva por semana
- **Aplicar multiplicadores por nível:**
  - Iniciante: volume 60–70% do alvo, progressão lenta
  - Intermediário: volume 75–85% do alvo, progressão moderada
  - Avançado: volume 85–100% do alvo, progressão mais agressiva

### Estrutura de cada treino deve conter:
- Nome do treino (ex: "Fartlek de Qualidade")
- Tipo (leve / qualidade / força / longo)
- Distância total sugerida
- Pace ou range de pace para cada fase
- Descrição detalhada em texto corrido (aquecimento, bloco principal, volta à calma)
- Estimativa de tempo total

---

## Interface

### Visão principal após gerar: Calendário semanal
- Cards por dia (ex: Segunda, Quarta, Sexta)
- Cada card mostra: nome do treino, tipo, distância, pace alvo
- Ao clicar no card, abrir um modal/drawer com os detalhes completos do treino
- Botão "Gerar nova semana" para atualizar o plano

### Design
- Visual moderno, clean, com tema esportivo (preferência por tons escuros com acentos em laranja ou verde-limão)
- Responsivo (mobile-first)
- Usar componentes shadcn/ui para inputs, selects, modais e cards
- Ícones esportivos onde aplicável (lucide-react)

---

## Persistência (Cookies)
- Salvar com js-cookie os dados da meta e nível do usuário
- Ao reabrir o app, carregar os dados salvos e exibir o plano gerado anteriormente
- Botão "Limpar dados / Redefinir meta" visível na interface

---

## Observações importantes
- Todo o cálculo de treino deve ser feito no frontend (sem chamadas externas)
- Paces sempre exibidos no formato min:ss /km
- Distâncias sempre em km com uma casa decimal
- O app deve funcionar offline após o primeiro carregamento
- Código em TypeScript estrito, sem any sempre que possível
- Componentizar bem: separar lógica de geração dos treinos em um hook ou utilitário próprio (ex: useWorkoutGenerator.ts ou workoutEngine.ts)
