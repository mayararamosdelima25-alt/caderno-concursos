# Caderno de Concursos

Aplicativo de estudo para concursos (TJSP · Oficial de Justiça, ANPD e outros), com:

- **Ciclo de estudos** por fases e blocos, cronômetro e registro de sessões.
- **Teoria**: resumos por disciplina e a Constituição pesquisável (lei seca).
- **Questões**: banco com cerca de 9.500 questões de provas, por matéria e tema, mais questões originais.
- **Flashcards** no estilo Anki (algoritmo SM-2), com baralhos prontos, importação e exportação em texto compatível com o Anki.
- **Caderno de erros** com motivo do erro, revisão espaçada e conversão em flashcard.
- **Discursiva**: guias de método, regras do edital do TJSP, casos e questões com espelho de correção e resposta-modelo, e autoavaliação.
- **Simulados e provas anteriores**.
- **Concursos e edital**: edital do TJSP 01/2026 (com as retificações) e o pré-edital da ANPD.
- **Sincronização** opcional entre aparelhos (Supabase) e backup em arquivo.

Funciona **offline**. Os dados ficam no aparelho (IndexedDB).

## Como instalar no tablet Android

1. Abra a página **Releases** deste repositório no tablet e baixe `caderno-concursos.apk`.
2. Toque no arquivo. Se o Android pedir, permita "instalar apps desconhecidos" para o navegador.
3. Para atualizar, instale o APK novo por cima: os dados são mantidos.

Também há a versão web (GitHub Pages), que pode ser instalada pelo Chrome em "Adicionar à tela inicial".

## Para trazer os dados do caderno antigo (HTML do claude.ai)

No caderno antigo: aba **Histórico** › **Copiar backup**. No app: **Ajustes** › **Restaurar colando o texto**.

## Estrutura

```
www/            o aplicativo (HTML, CSS e JavaScript, sem etapa de build)
  js/           questoes-base, nucleo, armazenamento (IndexedDB + sincronização),
                telas, flashcards, ajustes, inicio
  data/         teoria, discursiva, flashcards prontos, Constituição, prova MPES
  q/            banco de questões por matéria
android/        projeto Android gerado pelo Capacitor
.github/        compila o APK e publica a versão web a cada push na main
```

Desenvolvimento local: `npm install`, `npm run serve` (abre em http://localhost:8080) e `npm run apk` (requer Android SDK).
