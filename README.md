# Projeto Horizon — MVP

Protótipo front-end responsivo para registrar caminhadas e corridas, acompanhar metas e consultar a própria evolução.

## Como executar
1. Extraia a pasta `med-app`.
2. Abra `index.html` no navegador. Para desenvolver, você também pode usar o Live Server do VS Code.
3. As atividades, a meta e as informações básicas do perfil ficam salvas no `localStorage` do navegador.

## O que está disponível
- Resumo semanal com distância, tempo, quantidade de atividades e calorias estimadas.
- Gráfico simples com a distância registrada em cada dia da semana.
- Registro de caminhada ou corrida, com cronômetro opcional.
- Meta semanal de distância e pequenas conquistas.
- Histórico e perfil local, com nome e peso opcionais.
- Layout adaptado para computador e celular.

## Estrutura
- `index.html` — telas e conteúdo.
- `style.css` — identidade visual e responsividade.
- `app.js` — navegação, cronômetro, registros, metas e armazenamento local.
- `docs/` — documentos e referências originais do projeto.

## Limites desta versão
O registro da distância continua manual; o cronômetro mede apenas o tempo. As calorias são uma estimativa simples, não uma medição. Não há GPS, conta online, sincronização entre dispositivos ou autenticação segura. Os dados permanecem apenas no navegador em que foram registrados.
