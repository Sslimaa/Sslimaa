# CicloMaceió

Aplicação web interativa para localizar ciclovias e ciclofaixas de **Maceió/AL** e traçar as melhores rotas de bicicleta entre um ponto de partida e um ponto de chegada.

## Funcionalidades

- **Mapa interativo (Leaflet + OpenStreetMap)** com os principais trechos de Maceió:
  - Ciclovias exclusivas (Orla de Pajuçara, Ponta Verde, Jatiúca, Cruz das Almas, Jacarecica, Avenida da Paz, Pontal da Barra, Lagoa Mundaú, Corredor Vera Arruda, Av. Fernandes Lima, Av. Durval de Góes Monteiro, Josefa de Melo, Rota do Mar e Av. Márcio Canuto).
  - Ciclofaixas sinalizadas (Sandoval Arroxelas, Siqueira Campos, Juca Sampaio, Via Expressa e acessos).
  - Ligações urbanas compartilhadas entre bairros e pontos de interesse.
- **Planejador de rotas (Dijkstra ponderado)** com 3 modos:
  - **Mais segura**: prioriza ciclovias exclusivas e evita vias compartilhadas.
  - **Mais rápida**: minimiza a distância total.
  - **Orla / Lazer**: prioriza a orla marítima, orla lagunar e o Corredor Vera Arruda.
- **Seleção flexível de partida e chegada**:
  - Busca com autocomplete por ponto de referência ou bairro.
  - Clique direto no mapa ou nos marcadores de pontos de interesse.
  - Botão de inversão (`⇅`) e opção de usar a localização atual (GPS).
- **Resumo detalhado**: distância, tempo estimado (~15 km/h), percentual em ciclovia/ciclofaixa, barra de composição e lista passo a passo dos trechos.
- **Carregamento opcional do OpenStreetMap**: consulta ao vivo via Overpass API para exibir trechos extras mapeados pela comunidade em Maceió.

## Como executar

Basta abrir o arquivo `index.html` no navegador ou iniciar um servidor estático local:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.
