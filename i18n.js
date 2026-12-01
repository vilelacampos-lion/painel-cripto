// Idioma da página: português (Brasil) por padrão, inglês (EUA) e espanhol.
// Traduz os textos da página na hora, inclusive os que o app.js escreve depois, e devolve o original ao voltar para o português.
(function () {
  "use strict";
  // [português, inglês, espanhol]
  var D = [
    // Cabeçalho e controles
    ["Ao vivo · dados públicos no seu navegador", "Live · public data in your browser", "En vivo · datos públicos en tu navegador"],
    ["Painel cripto — leitura de mercado", "Crypto dashboard — market reading", "Panel cripto — lectura de mercado"],
    ["Painel cripto", "Crypto dashboard", "Panel cripto"],
    ["leitura de mercado", "market reading", "lectura de mercado"],
    ["Moeda", "Coin", "Moneda"], ["Período", "Timeframe", "Período"],
    ["Diário", "Daily", "Diario"], ["Semanal", "Weekly", "Semanal"], ["Mensal", "Monthly", "Mensual"],
    ["Atualizar", "Refresh", "Actualizar"], ["Carregando dados…", "Loading data…", "Cargando datos…"],
    ["Carregando ", "Loading ", "Cargando "], ["Atualizado às ", "Updated at ", "Actualizado a las "], [" (Brasília).", " (Brasília time).", " (hora de Brasilia)."],
    [" Não carregou: ", " Failed to load: ", " No cargó: "], ["Erro ao carregar: ", "Error loading: ", "Error al cargar: "],
    ["Leitura combinada", "Combined reading", "Lectura combinada"], ["leitura combinada", "combined reading", "lectura combinada"],
    ["· gráfico", "· chart", "· gráfico"], ["gráfico", "chart", "gráfico"],
    ["Viés Curto Prazo", "Short-Term Bias", "Sesgo de Corto Plazo"], ["Viés Médio/Longo Prazo", "Medium/Long-Term Bias", "Sesgo de Medio/Largo Plazo"],
    ["Negativo", "Negative", "Negativo"], ["Neutro", "Neutral", "Neutral"], ["Positivo", "Positive", "Positivo"],
    ["negativo", "negative", "negativo"], ["neutro", "neutral", "neutral"], ["positivo", "positive", "positivo"],
    ["descontado", "discounted", "con descuento"], ["esticado", "stretched", "estirado"], ["inconclusivo, só sentimento", "inconclusive, sentiment only", "no concluyente, solo sentimiento"],
    ["sem dado", "no data", "sin datos"], ["Sem dado", "No data", "Sin datos"],
    // Preço e vieses
    ["Preço do", "Price of", "Precio de"], ["No ano", "YTD", "En el año"],
    ["Em reais pelo dólar comercial de", "In BRL at the commercial dollar rate of", "En reales al dólar comercial de"],
    ["(AwesomeAPI). Preço da Coinbase; variações da CoinGecko.", "(AwesomeAPI). Price from Coinbase; changes from CoinGecko.", "(AwesomeAPI). Precio de Coinbase; variaciones de CoinGecko."],
    ["Média de", "Average of", "Promedio de"], ["blocos, gráfico", "blocks, chart", "bloques, gráfico"],
    ["(−1 negativo, +1 positivo). Horizonte de semanas.", "(−1 negative, +1 positive). Horizon of weeks.", "(−1 negativo, +1 positivo). Horizonte de semanas."],
    [". Horizonte de 3 anos ou mais.", ". Horizon of 3 years or more.", ". Horizonte de 3 años o más."],
    ["sentimento, valuation on-chain e ciclo", "sentiment, on-chain valuation and cycle", "sentimiento, valuación on-chain y ciclo"],
    ["sentimento e ciclo", "sentiment and cycle", "sentimiento y ciclo"], ["sentimento", "sentiment", "sentimiento"], ["valuation on-chain", "on-chain valuation", "valuación on-chain"], ["ciclo", "cycle", "ciclo"],
    // Leitura combinada
    ["Cruza o Viés Curto Prazo (tendência, semanas) com o Viés Médio/Longo Prazo (valor, 3 anos ou mais) e descreve o padrão histórico de cada combinação. Não é recomendação de compra ou venda.",
      "Crosses the Short-Term Bias (trend, weeks) with the Medium/Long-Term Bias (value, 3 years or more) and describes the historical pattern of each combination. Not a buy or sell recommendation.",
      "Cruza el Sesgo de Corto Plazo (tendencia, semanas) con el Sesgo de Medio/Largo Plazo (valor, 3 años o más) y describe el patrón histórico de cada combinación. No es una recomendación de compra o venta."],
    ["Preço descontado, tendência ainda negativa", "Discounted price, trend still negative", "Precio con descuento, tendencia aún negativa"],
    ["Preço descontado, tendência indefinida", "Discounted price, undefined trend", "Precio con descuento, tendencia indefinida"],
    ["Tendência e preço a favor", "Trend and price in favor", "Tendencia y precio a favor"],
    ["Tendência a favor, preço justo", "Trend in favor, fair price", "Tendencia a favor, precio justo"],
    ["Tendência negativa, preço justo", "Negative trend, fair price", "Tendencia negativa, precio justo"],
    ["Tendência a favor, preço esticado", "Trend in favor, stretched price", "Tendencia a favor, precio estirado"],
    ["Preço esticado sem tendência a favor", "Stretched price without a favorable trend", "Precio estirado sin tendencia a favor"],
    ["Sem vantagem clara de momento", "No clear timing edge", "Sin ventaja clara de momento"],
    ["Sem leitura de valor confiável", "No reliable value reading", "Sin lectura de valor confiable"],
    ["Historicamente, fase de acumulação; a tendência de curto prazo ainda não confirma virada.", "Historically, an accumulation phase; the short-term trend has not yet confirmed a reversal.", "Históricamente, fase de acumulación; la tendencia de corto plazo aún no confirma un giro."],
    ["Historicamente, fase de acumulação gradual, com risco de novas quedas no curto prazo.", "Historically, a gradual accumulation phase, with risk of further short-term declines.", "Históricamente, fase de acumulación gradual, con riesgo de nuevas caídas en el corto plazo."],
    ["Combinação que, historicamente, antecedeu os melhores retornos de longo prazo.", "A combination that historically preceded the best long-term returns.", "Combinación que históricamente antecedió los mejores retornos de largo plazo."],
    ["Sem desconto relevante; a tendência de curto prazo é positiva.", "No meaningful discount; the short-term trend is positive.", "Sin descuento relevante; la tendencia de corto plazo es positiva."],
    ["Nem desconto relevante nem tendência definida.", "Neither a meaningful discount nor a defined trend.", "Ni descuento relevante ni tendencia definida."],
    ["Sem desconto relevante e com tendência de curto prazo negativa.", "No meaningful discount and a negative short-term trend.", "Sin descuento relevante y con tendencia de corto plazo negativa."],
    ["Historicamente, risco de correção elevado.", "Historically, high correction risk.", "Históricamente, riesgo de corrección elevado."],
    ["Historicamente, combinação desfavorável.", "Historically, an unfavorable combination.", "Históricamente, combinación desfavorable."],
    ["Só a tendência de curto prazo tem base aqui.", "Only the short-term trend has a basis here.", "Solo la tendencia de corto plazo tiene base aquí."],
    // Dominância
    ["Dominância do BTC", "BTC Dominance", "Dominancia de BTC"], ["Agora", "Now", "Ahora"], ["Há 1 semana", "1 week ago", "Hace 1 semana"], ["Há 1 mês", "1 month ago", "Hace 1 mes"],
    ["Há 3 meses: ", "3 months ago: ", "Hace 3 meses: "], ["Há 3 meses", "3 months ago", "Hace 3 meses"], ["desde ontem", "since yesterday", "desde ayer"], ["até hoje", "through today", "hasta hoy"],
    ["Participação do BTC no valor de mercado total (CoinMarketCap, leitura diária). As setas mostram quanto a dominância andou de cada data até agora, em pontos percentuais. Subindo, costuma indicar fuga para o BTC e altcoins mais fracas; caindo, apetite maior por risco.",
      "BTC's share of total market value (CoinMarketCap, daily reading). The arrows show how much dominance moved from each date until now, in percentage points. Rising usually signals a flight to BTC and weaker altcoins; falling, a greater appetite for risk.",
      "Participación de BTC en el valor total del mercado (CoinMarketCap, lectura diaria). Las flechas muestran cuánto se movió la dominancia desde cada fecha hasta ahora, en puntos porcentuales. Al subir suele indicar refugio en BTC y altcoins más débiles; al bajar, mayor apetito por riesgo."],
    ["valor aproximado da Mudrex (fim de ago/2026), até o site completar 90 dias de leituras diárias do CoinMarketCap", "approximate value from Mudrex (end of Aug/2026), until the site accumulates 90 days of daily CoinMarketCap readings", "valor aproximado de Mudrex (fin de ago/2026), hasta que el sitio acumule 90 días de lecturas diarias de CoinMarketCap"],
    ["CoinMarketCap (leitura diária guardada pelo site)", "CoinMarketCap (daily reading stored by the site)", "CoinMarketCap (lectura diaria guardada por el sitio)"],
    ["Não entra no placar.", "Not included in the scoreboard.", "No entra en el marcador."],
    // Placar
    ["Placar por bloco", "Scoreboard by block", "Marcador por bloque"], ["Bloco", "Block", "Bloque"], ["Sinal", "Signal", "Señal"], ["Leitura agora", "Reading now", "Lectura ahora"], ["Válido para", "Valid for", "Válido para"],
    ["Os dois blocos técnicos seguem o período escolhido. Bloco sem dado para a moeda fica fora da média. Regras em “Como o placar é calculado”.", "Both technical blocks follow the selected timeframe. A block with no data for the coin is left out of the average. Rules under “How the scoreboard is calculated”.", "Los dos bloques técnicos siguen el período elegido. Un bloque sin datos para la moneda queda fuera del promedio. Reglas en “Cómo se calcula el marcador”."],
    ["Curto e médio/longo prazo", "Short and medium/long term", "Corto y medio/largo plazo"], ["Médio/longo prazo", "Medium/long term", "Medio/largo plazo"], ["Curto prazo", "Short term", "Corto plazo"],
    ["Técnico (", "Technical (", "Técnico ("], ["Técnico (gráfico", "Technical (chart", "Técnico (gráfico"], ["Derivativos", "Derivatives", "Derivados"], ["Demanda nos EUA", "US demand", "Demanda en EE. UU."],
    ["Sentimento (contrário)", "Sentiment (contrarian)", "Sentimiento (contrario)"], ["Valuation on-chain", "On-chain valuation", "Valuación on-chain"], ["Ciclo (médias e modelos)", "Cycle (averages and models)", "Ciclo (promedios y modelos)"],
    ["Preço abaixo da média simples de ", "Price below the simple moving average of ", "Precio por debajo de la media simple de "], ["Preço acima da média simples de ", "Price above the simple moving average of ", "Precio por encima de la media simple de "],
    ["Preço acima da EMA de ", "Price above the EMA of ", "Precio por encima de la EMA de "], ["EMA de ", "EMA of ", "EMA de "], [" da média simples de ", " the simple moving average of ", " de la media simple de "],
    ["Média simples de ", "Simple moving average of ", "Media simple de "], ["Histórico insuficiente para a média de ", "Not enough history for the average of ", "Historial insuficiente para el promedio de "],
    [", sobrevendido", ", oversold", ", sobrevendido"], [", sobrecomprado", ", overbought", ", sobrecomprado"], ["Histograma MACD (", "MACD histogram (", "Histograma MACD ("], ["Histograma MACD", "MACD histogram", "Histograma MACD"],
    ["Vendidos pressionando", "Shorts pressing", "Vendedores presionando"], ["Comprados saindo", "Longs exiting", "Compradores saliendo"], ["Vendidos recomprando", "Shorts covering", "Vendedores recomprando"], ["Comprados entrando", "Longs entering", "Compradores entrando"],
    [" e open interest ", " and open interest ", " y open interest "], [" em 7 dias", " over 7 days", " en 7 días"], ["% por período (Bybit)", "% per period (Bybit)", "% por período (Bybit)"], ["Sem dado de derivativos", "No derivatives data", "Sin datos de derivados"],
    ["Prêmio Coinbase de ", "Coinbase premium of ", "Prima de Coinbase de "], ["Compradores dos EUA pagando menos que o resto do mercado", "US buyers paying less than the rest of the market", "Compradores de EE. UU. pagando menos que el resto del mercado"],
    ["Compradores dos EUA pagando mais que o resto do mercado", "US buyers paying more than the rest of the market", "Compradores de EE. UU. pagando más que el resto del mercado"], ["Sem diferença relevante", "No meaningful difference", "Sin diferencia relevante"],
    ["Fear & Greed do CoinMarketCap em ", "CoinMarketCap Fear & Greed at ", "Fear & Greed de CoinMarketCap en "], ["), leitura de ", "), reading from ", "), lectura del "], ["Há um mês: ", "One month ago: ", "Hace un mes: "],
    ["Medo extremo", "Extreme fear", "Miedo extremo"], ["Medo", "Fear", "Miedo"], ["Ganância extrema", "Extreme greed", "Codicia extrema"], ["Ganância", "Greed", "Codicia"],
    ["MVRV acompanhado só para o BTC; fora da média", "MVRV tracked for BTC only; left out of the average", "MVRV seguido solo para BTC; fuera del promedio"],
    ["Mayer Multiple ", "Mayer Multiple ", "Mayer Multiple "], ["Média de 2 anos: preço ", "2-year average: price ", "Promedio de 2 años: precio "], ["% do corredor, ", "% of the corridor, ", "% del corredor, "], [" do valor justo", " the fair value", " del valor justo"],
    ["Média de 2 anos, Pi Cycle, Arco-Íris e Power Law só para o BTC", "2-year average, Pi Cycle, Rainbow and Power Law for BTC only", "Promedio de 2 años, Pi Cycle, Arcoíris y Power Law solo para BTC"],
    ["abaixo da média de 200 dias", "below the 200-day average", "por debajo del promedio de 200 días"], ["abaixo da média de 2 anos", "below the 2-year average", "por debajo del promedio de 2 años"], ["acima de 5× a média", "above 5× the average", "por encima de 5× el promedio"],
    ["metade de baixo do canal", "lower half of the channel", "mitad inferior del canal"], ["metade de cima do canal", "upper half of the channel", "mitad superior del canal"],
    ["historicamente barato", "historically cheap", "históricamente barato"], ["sobreaquecido", "overheated", "sobrecalentado"], ["aquecido", "heated", "caliente"],
    ["longe do sinal de topo", "far from the top signal", "lejos de la señal de techo"], ["perto do sinal de topo", "near the top signal", "cerca de la señal de techo"], ["acionado (sinal de topo)", "triggered (top signal)", "activado (señal de techo)"],
    ["Liquidação total", "Fire sale", "Liquidación total"], ["Ainda barato", "Still cheap", "Todavía barato"], ["Isso é uma bolha?", "Is this a bubble?", "¿Es una burbuja?"], ["FOMO aumentando", "FOMO intensifies", "FOMO aumentando"], ["Bolha máxima", "Maximum bubble", "Burbuja máxima"],
    ["Acumular", "Accumulate", "Acumular"], ["Compra", "Buy", "Compra"], ["Venda", "Sell", "Venta"],
    // Topos, ouro, ciclo, modelos
    ["Topo histórico: quanto falta", "All-time high: how far", "Máximo histórico: cuánto falta"], ["Topo em US$", "High in US$", "Máximo en US$"], ["Topo em R$", "High in R$", "Máximo en R$"],
    ["Distância do topo em US$", "Distance from high in US$", "Distancia al máximo en US$"], ["Distância do topo em R$", "Distance from high in R$", "Distancia al máximo en R$"],
    ["Falta até o topo em US$", "Gap to the high in US$", "Falta para el máximo en US$"], ["Falta até o topo em R$", "Gap to the high in R$", "Falta para el máximo en R$"],
    ["Alta necessária em US$", "Rise needed in US$", "Subida necesaria en US$"], ["Alta necessária em R$", "Rise needed in R$", "Subida necesaria en R$"], ["Alta necessária para isso", "Rise needed for that", "Subida necesaria para eso"],
    ["Topos intradiários do CoinGecko. Em reais o topo é outro, porque o dólar também varia.", "Intraday highs from CoinGecko. In BRL the high is different, because the dollar also moves.", "Máximos intradía de CoinGecko. En reales el máximo es otro, porque el dólar también varía."],
    ["Ouro e BTC medido em ouro (US$)", "Gold and BTC priced in gold (US$)", "Oro y BTC medido en oro (US$)"], ["BTC em onças de ouro", "BTC in ounces of gold", "BTC en onzas de oro"], ["Recorde em ouro (", "Record in gold (", "Récord en oro ("],
    ["Distância do recorde em ouro", "Distance from the gold record", "Distancia al récord en oro"], ["BTC no recorde em ouro, ao ouro de hoje", "BTC at the gold record, at today's gold price", "BTC en el récord en oro, al oro de hoy"],
    ["Ouro, 1 onça (PAXG)", "Gold, 1 ounce (PAXG)", "Oro, 1 onza (PAXG)"], ["Topo do ouro", "Gold high", "Máximo del oro"], ["Ouro: distância do topo", "Gold: distance from high", "Oro: distancia al máximo"], ["Ouro (oz)", "Gold (oz)", "Oro (oz)"],
    ["Ouro pelo PAX Gold (1 PAXG = 1 onça troy), em dólar. “BTC no recorde em ouro” é quanto o BTC valeria se voltasse a comprar as mesmas onças do recorde, com o ouro no preço de hoje.",
      "Gold via PAX Gold (1 PAXG = 1 troy ounce), in dollars. “BTC at the gold record” is what BTC would be worth if it bought the same ounces as at the record again, with gold at today's price.",
      "Oro vía PAX Gold (1 PAXG = 1 onza troy), en dólares. “BTC en el récord en oro” es cuánto valdría BTC si volviera a comprar las mismas onzas del récord, con el oro al precio de hoy."],
    ["A relação com o ouro é acompanhada só para o BTC; o ouro aparece como referência.", "The gold ratio is tracked for BTC only; gold is shown as a reference.", "La relación con el oro se sigue solo para BTC; el oro aparece como referencia."],
    ["Ciclo: Mayer, média de 2 anos e Pi Cycle", "Cycle: Mayer, 2-year average and Pi Cycle", "Ciclo: Mayer, promedio de 2 años y Pi Cycle"], ["Zona do Mayer", "Mayer zone", "Zona de Mayer"],
    ["Média simples de 200 dias", "200-day simple moving average", "Media simple de 200 días"], ["Preço ÷ média de 2 anos", "Price ÷ 2-year average", "Precio ÷ promedio de 2 años"], ["Média de 2 anos (730 dias)", "2-year average (730 days)", "Promedio de 2 años (730 días)"],
    ["5× a média de 2 anos", "5× the 2-year average", "5× el promedio de 2 años"], ["Pi Cycle: média de 111 dias", "Pi Cycle: 111-day average", "Pi Cycle: promedio de 111 días"], ["Pi Cycle: 2× média de 350 dias", "Pi Cycle: 2× 350-day average", "Pi Cycle: 2× promedio de 350 días"],
    ["Mayer: abaixo de 0,8 historicamente barato; acima de 2,4 sobreaquecido.", "Mayer: below 0.8 historically cheap; above 2.4 overheated.", "Mayer: por debajo de 0,8 históricamente barato; por encima de 2,4 sobrecalentado."],
    [" Média de 2 anos: abaixo dela, zona historicamente barata; acima de 5×, zona de topo. Pi Cycle: sinal de topo quando a média de 111 dias cruza para cima de 2× a de 350; não sinaliza fundo.", " 2-year average: below it, a historically cheap zone; above 5×, a top zone. Pi Cycle: top signal when the 111-day average crosses above 2× the 350-day; it does not signal bottoms.", " Promedio de 2 años: por debajo, zona históricamente barata; por encima de 5×, zona de techo. Pi Cycle: señal de techo cuando el promedio de 111 días cruza por encima de 2× el de 350; no señala suelos."],
    [" Média de 2 anos e Pi Cycle só para o BTC.", " 2-year average and Pi Cycle for BTC only.", " Promedio de 2 años y Pi Cycle solo para BTC."],
    ["Modelos de longo prazo: Arco-Íris e Power Law", "Long-term models: Rainbow and Power Law", "Modelos de largo plazo: Arcoíris y Power Law"],
    ["Arco-Íris: faixa “", "Rainbow: band “", "Arcoíris: franja “"], ["Arco-Íris: faixa", "Rainbow: band", "Arcoíris: franja"], ["Distância da linha do Arco-Íris", "Distance from the Rainbow line", "Distancia a la línea del Arcoíris"],
    ["Linha do Arco-Íris hoje", "Rainbow line today", "Línea del Arcoíris hoy"], ["Power Law: valor justo", "Power Law: fair value", "Power Law: valor justo"], ["Distância do valor justo", "Distance from fair value", "Distancia al valor justo"],
    ["Posição no corredor", "Position in the corridor", "Posición en el corredor"], ["Power Law: suporte", "Power Law: support", "Power Law: soporte"], ["Power Law: resistência", "Power Law: resistance", "Power Law: resistencia"],
    ["Arco-Íris: linha valia este preço em", "Rainbow: the line was worth this price in", "Arcoíris: la línea valía este precio en"],
    ["Os dois modelos dividem o peso no placar. Power Law de Giovanni Santostasi (suporte e resistência proporcionais aos do Bitbo); preço abaixo do suporte invalidaria o modelo. Arco-Íris com calibração própria. Preço perto do piso dos dois pode ser fundo histórico ou sinal de que os modelos estão perdendo aderência.",
      "Both models split the weight in the scoreboard. Power Law by Giovanni Santostasi (support and resistance proportional to Bitbo's); a price below support would invalidate the model. Rainbow with its own calibration. A price near the floor of both may be a historical bottom or a sign that the models are losing fit.",
      "Los dos modelos dividen el peso en el marcador. Power Law de Giovanni Santostasi (soporte y resistencia proporcionales a los de Bitbo); un precio por debajo del soporte invalidaría el modelo. Arcoíris con calibración propia. Un precio cerca del piso de ambos puede ser un suelo histórico o señal de que los modelos están perdiendo ajuste."],
    ["Arco-Íris e Power Law existem só para o BTC.", "Rainbow and Power Law exist for BTC only.", "Arcoíris y Power Law existen solo para BTC."],
    // Gráfico, gatilhos e níveis
    ["Preço e médias simples", "Price and simple moving averages", "Precio y medias simples"], ["Escala logarítmica no semanal e no mensal. As etiquetas à direita mostram o último valor de cada linha.", "Log scale on weekly and monthly. The labels on the right show the last value of each line.", "Escala logarítmica en semanal y mensual. Las etiquetas a la derecha muestran el último valor de cada línea."],
    ["Preço: ", "Price: ", "Precio: "], ["Preço atual", "Current price", "Precio actual"], ["Preço", "Price", "Precio"],
    ["Gatilhos: o que mudaria a leitura", "Triggers: what would change the reading", "Disparadores: qué cambiaría la lectura"], ["Comparados com o preço agora, nas médias do período escolhido. Para valer, confirme no fechamento do candle.", "Compared with the current price, on the averages of the selected timeframe. To count, confirm on the candle close.", "Comparados con el precio actual, en los promedios del período elegido. Para valer, confirma en el cierre de la vela."],
    ["Tipo", "Type", "Tipo"], ["Gatilho", "Trigger", "Disparador"], ["Nível", "Level", "Nivel"], ["Alta", "Bullish", "Alza"], ["Baixa", "Bearish", "Baja"], ["Oportunidade", "Opportunity", "Oportunidad"], ["Ativo", "Active", "Activo"], ["Não", "No", "No"],
    ["Preço acima do custo dos holders de curto prazo (STH-MVRV > 1)", "Price above short-term holder cost (STH-MVRV > 1)", "Precio por encima del costo de los holders de corto plazo (STH-MVRV > 1)"],
    ["Prêmio Coinbase positivo (demanda dos EUA)", "Positive Coinbase premium (US demand)", "Prima de Coinbase positiva (demanda de EE. UU.)"], ["Preço abaixo do fechamento de 30/06/2026 (fundo do ano)", "Price below the 06/30/2026 close (year low)", "Precio por debajo del cierre del 30/06/2026 (mínimo del año)"],
    ["Preço abaixo da média de 2 anos", "Price below the 2-year average", "Precio por debajo del promedio de 2 años"], ["Power Law: preço nos 20% de baixo do corredor", "Power Law: price in the bottom 20% of the corridor", "Power Law: precio en el 20% inferior del corredor"],
    ["Preço abaixo do suporte do Power Law (modelo invalidado)", "Price below Power Law support (model invalidated)", "Precio por debajo del soporte del Power Law (modelo invalidado)"],
    ["Pi Cycle Top acionado (média de 111 dias acima de 2× a de 350)", "Pi Cycle Top triggered (111-day average above 2× the 350-day)", "Pi Cycle Top activado (promedio de 111 días por encima de 2× el de 350)"],
    ["Arco-Íris nas faixas “Compra” ou “Liquidação total”", "Rainbow in the “Buy” or “Fire sale” bands", "Arcoíris en las franjas “Compra” o “Liquidación total”"], ["Mayer Multiple abaixo de 0,8", "Mayer Multiple below 0.8", "Mayer Multiple por debajo de 0,8"],
    ["MVRV abaixo de 1 (preço abaixo do Realized Price)", "MVRV below 1 (price below the Realized Price)", "MVRV por debajo de 1 (precio por debajo del Realized Price)"], ["Preço abaixo do custo dos holders de longo prazo", "Price below long-term holder cost", "Precio por debajo del costo de los holders de largo plazo"],
    [") abaixo de 30", ") below 30", ") por debajo de 30"],
    ["Mapa de níveis: distância do preço atual", "Level map: distance from the current price", "Mapa de niveles: distancia al precio actual"], ["À esquerda, abaixo do preço; à direita, acima. Passe o mouse ou toque para ver fonte e data.", "Left, below the price; right, above. Hover or tap to see source and date.", "A la izquierda, por debajo del precio; a la derecha, por encima. Pasa el mouse o toca para ver fuente y fecha."],
    ["Topo histórico", "All-time high", "Máximo histórico"], ["Arco-Íris: linha de tendência", "Rainbow: trend line", "Arcoíris: línea de tendencia"], ["Arco-Íris: topo da faixa “", "Rainbow: top of the band “", "Arcoíris: techo de la franja “"],
    ["Power Law: ", "Power Law: ", "Power Law: "], ["Pi Cycle: ", "Pi Cycle: ", "Pi Cycle: "], ["Máxima de ", "High of ", "Máximo de "], ["Mínima de ", "Low of ", "Mínimo de "],
    ["True Market Mean (estimado)", "True Market Mean (estimated)", "True Market Mean (estimado)"], ["Custo médio holders de curto prazo (<155d)", "Short-term holder cost basis (<155d)", "Costo medio holders de corto plazo (<155d)"],
    ["Custo médio holders de longo prazo (>155d)", "Long-term holder cost basis (>155d)", "Costo medio holders de largo plazo (>155d)"], ["Realized Price (custo médio de toda a oferta)", "Realized Price (average cost of the whole supply)", "Realized Price (costo medio de toda la oferta)"],
    ["Fechamento de 30/06 (menor fechamento do ano)", "06/30 close (lowest close of the year)", "Cierre del 30/06 (menor cierre del año)"], ["Equivalente ao fundo de 2020 (aplicado ao RP)", "2020 bottom equivalent (applied to RP)", "Equivalente al suelo de 2020 (aplicado al RP)"],
    ["Equivalente ao fundo de 2022 (aplicado ao RP)", "2022 bottom equivalent (applied to RP)", "Equivalente al suelo de 2022 (aplicado al RP)"], ["Equivalente ao fundo de 2018 (aplicado ao RP)", "2018 bottom equivalent (applied to RP)", "Equivalente al suelo de 2018 (aplicado al RP)"],
    ["Calculado: Binance (histórico) e Coinbase (ao vivo)", "Calculated: Binance (history) and Coinbase (live)", "Calculado: Binance (histórico) y Coinbase (en vivo)"], ["Regressão logarítmica do painel", "Dashboard's log regression", "Regresión logarítmica del panel"], ["Modelo de Santostasi", "Santostasi model", "Modelo de Santostasi"], ["Base do Mayer Multiple", "Basis of the Mayer Multiple", "Base del Mayer Multiple"],
    // Blocos de indicadores
    ["RSI 14 (", "RSI 14 (", "RSI 14 ("], ["Preço ÷ média curta", "Price ÷ short average", "Precio ÷ promedio corto"], ["Derivativos, demanda e sentimento", "Derivatives, demand and sentiment", "Derivados, demanda y sentimiento"], ["Posicionamento em perpétuos", "Perpetuals positioning", "Posicionamiento en perpetuos"],
    ["Open interest em 7 dias", "Open interest over 7 days", "Open interest en 7 días"], ["Funding por período", "Funding per period", "Funding por período"], ["Prêmio Coinbase", "Coinbase premium", "Prima de Coinbase"], ["Fear & Greed há 1 mês", "Fear & Greed 1 month ago", "Fear & Greed hace 1 mes"],
    ["Open interest e funding da Bybit (contrato perpétuo em USDT). Prêmio Coinbase: preço na Coinbase (US$) contra a OKX (USDT).", "Open interest and funding from Bybit (USDT perpetual). Coinbase premium: Coinbase price (US$) versus OKX (USDT).", "Open interest y funding de Bybit (perpetuo en USDT). Prima de Coinbase: precio en Coinbase (US$) frente a OKX (USDT)."],
    ["On-chain (só BTC)", "On-chain (BTC only)", "On-chain (solo BTC)"], ["MVRV (preço ÷ Realized Price)", "MVRV (price ÷ Realized Price)", "MVRV (precio ÷ Realized Price)"], ["STH-MVRV (holders curtos)", "STH-MVRV (short-term holders)", "STH-MVRV (holders de corto plazo)"], ["LTH-MVRV (holders longos)", "LTH-MVRV (long-term holders)", "LTH-MVRV (holders de largo plazo)"],
    ["Distância do Realized Price", "Distance from Realized Price", "Distancia al Realized Price"], ["Oferta parada há mais de 1 ano", "Supply dormant for more than 1 year", "Oferta inmóvil hace más de 1 año"], ["Oferta em prejuízo", "Supply at a loss", "Oferta en pérdida"],
    ["Custos on-chain da referência de ", "On-chain costs from the reference of ", "Costos on-chain de la referencia del "], [", atualizada semanalmente; os MVRV usam o preço ao vivo.", ", updated weekly; MVRVs use the live price.", ", actualizada semanalmente; los MVRV usan el precio en vivo."],
    ["MVRV e custos on-chain acompanhados só para o BTC. Para esta moeda, o Viés Médio/Longo Prazo usa sentimento e Mayer Multiple.", "MVRV and on-chain costs tracked for BTC only. For this coin, the Medium/Long-Term Bias uses sentiment and the Mayer Multiple.", "MVRV y costos on-chain seguidos solo para BTC. Para esta moneda, el Sesgo de Medio/Largo Plazo usa sentimiento y Mayer Multiple."],
    // Método e fontes
    ["Como o placar é calculado", "How the scoreboard is calculated", "Cómo se calcula el marcador"], ["Fontes", "Sources", "Fuentes"],
    ["Técnico (média curta):", "Technical (short average):", "Técnico (promedio corto):"], ["Técnico (média longa):", "Technical (long average):", "Técnico (promedio largo):"],
    ["−1 com o preço abaixo da média simples e da EMA curtas do período (200 dias, 200 semanas ou 20 meses); +1 acima das duas; 0 entre elas.", "−1 with the price below the short simple average and EMA of the timeframe (200 days, 200 weeks or 20 months); +1 above both; 0 between them.", "−1 con el precio por debajo de la media simple y la EMA cortas del período (200 días, 200 semanas o 20 meses); +1 por encima de ambas; 0 entre ellas."],
    ["mesma regra com 300 dias, 300 semanas ou 50 meses.", "same rule with 300 days, 300 weeks or 50 months.", "misma regla con 300 días, 300 semanas o 50 meses."], ["Derivativos:", "Derivatives:", "Derivados:"],
    ["compara a variação de 7 dias do preço e do open interest. Preço caindo com open interest subindo (vendidos pressionando) ou caindo (comprados saindo): −1. Preço subindo com open interest caindo (vendidos recomprando) ou subindo (comprados entrando): +1.", "compares the 7-day change in price and open interest. Price falling with open interest rising (shorts pressing) or falling (longs exiting): −1. Price rising with open interest falling (shorts covering) or rising (longs entering): +1.", "compara la variación de 7 días del precio y del open interest. Precio cayendo con open interest subiendo (vendedores presionando) o cayendo (compradores saliendo): −1. Precio subiendo con open interest cayendo (vendedores recomprando) o subiendo (compradores entrando): +1."],
    ["Demanda nos EUA:", "US demand:", "Demanda en EE. UU.:"], ["prêmio da Coinbase sobre a OKX. Acima de +0,02%: +1; abaixo de −0,02%: −1; entre os dois: 0.", "Coinbase premium over OKX. Above +0.02%: +1; below −0.02%: −1; in between: 0.", "prima de Coinbase sobre OKX. Por encima de +0,02%: +1; por debajo de −0,02%: −1; entre ambos: 0."],
    ["Sentimento (contrário):", "Sentiment (contrarian):", "Sentimiento (contrario):"], ["Fear & Greed do CoinMarketCap (leitura diária). 20 ou menos: +1; 80 ou mais: −1; entre os dois: 0.", "CoinMarketCap Fear & Greed (daily reading). 20 or less: +1; 80 or more: −1; in between: 0.", "Fear & Greed de CoinMarketCap (lectura diaria). 20 o menos: +1; 80 o más: −1; entre ambos: 0."],
    ["Valuation on-chain (só BTC):", "On-chain valuation (BTC only):", "Valuación on-chain (solo BTC):"], ["MVRV abaixo de 1: +1; STH-MVRV abaixo de 0,9: +0,5; STH-MVRV acima de 1,3: −0,5; MVRV acima de 2,5: −1; demais: 0. Usa o preço ao vivo e custos on-chain de uma referência datada.", "MVRV below 1: +1; STH-MVRV below 0.9: +0.5; STH-MVRV above 1.3: −0.5; MVRV above 2.5: −1; otherwise: 0. Uses the live price and on-chain costs from a dated reference.", "MVRV por debajo de 1: +1; STH-MVRV por debajo de 0,9: +0,5; STH-MVRV por encima de 1,3: −0,5; MVRV por encima de 2,5: −1; demás: 0. Usa el precio en vivo y costos on-chain de una referencia fechada."],
    ["Ciclo (médias e modelos):", "Cycle (averages and models):", "Ciclo (promedios y modelos):"],
    ["média das notas disponíveis. Mayer Multiple (preço ÷ média de 200 dias): +1 abaixo de 0,8; +0,5 abaixo de 1; 0 até 1,5; −0,5 até 2,4; −1 acima. Só BTC: média de 2 anos (+1 abaixo dela; 0 na metade de baixo do canal até 5×; −0,5 na metade de cima; −1 acima de 5×); modelos de longo prazo, média de Arco-Íris e Power Law (Arco-Íris: +1 em “Liquidação total” e “Compra”, +0,5 em “Acumular”, 0 em “Ainda barato” e “HODL”, −0,5 em “Isso é uma bolha?” e “FOMO aumentando”, −1 em “Venda” e “Bolha máxima”; Power Law pela posição no corredor: +1 abaixo de 20%, +0,5 até 40%, 0 até 60%, −0,5 até 80%, −1 acima); Pi Cycle só entra perto do sinal de topo (−0,5 acima de 0,9; −1 acionado).",
      "average of the available scores. Mayer Multiple (price ÷ 200-day average): +1 below 0.8; +0.5 below 1; 0 up to 1.5; −0.5 up to 2.4; −1 above. BTC only: 2-year average (+1 below it; 0 in the lower half of the channel up to 5×; −0.5 in the upper half; −1 above 5×); long-term models, average of Rainbow and Power Law (Rainbow: +1 in “Fire sale” and “Buy”, +0.5 in “Accumulate”, 0 in “Still cheap” and “HODL”, −0.5 in “Is this a bubble?” and “FOMO intensifies”, −1 in “Sell” and “Maximum bubble”; Power Law by position in the corridor: +1 below 20%, +0.5 up to 40%, 0 up to 60%, −0.5 up to 80%, −1 above); Pi Cycle only counts near the top signal (−0.5 above 0.9; −1 triggered).",
      "promedio de las notas disponibles. Mayer Multiple (precio ÷ promedio de 200 días): +1 por debajo de 0,8; +0,5 por debajo de 1; 0 hasta 1,5; −0,5 hasta 2,4; −1 por encima. Solo BTC: promedio de 2 años (+1 por debajo; 0 en la mitad inferior del canal hasta 5×; −0,5 en la mitad superior; −1 por encima de 5×); modelos de largo plazo, promedio de Arcoíris y Power Law (Arcoíris: +1 en “Liquidación total” y “Compra”, +0,5 en “Acumular”, 0 en “Todavía barato” y “HODL”, −0,5 en “¿Es una burbuja?” y “FOMO aumentando”, −1 en “Venta” y “Burbuja máxima”; Power Law por la posición en el corredor: +1 por debajo de 20%, +0,5 hasta 40%, 0 hasta 60%, −0,5 hasta 80%, −1 por encima); Pi Cycle solo entra cerca de la señal de techo (−0,5 por encima de 0,9; −1 activado)."],
    ["Power Law:", "Power Law:", "Power Law:"], ["valor justo = 1,0117×10⁻¹⁷ × (dias desde 03/01/2009)^5,82 (Giovanni Santostasi); suporte em 0,355× e resistência em 3,61× o valor justo, as razões do Bitbo. Posição no corredor em escala logarítmica.", "fair value = 1.0117×10⁻¹⁷ × (days since 01/03/2009)^5.82 (Giovanni Santostasi); support at 0.355× and resistance at 3.61× fair value, Bitbo's ratios. Position in the corridor on a log scale.", "valor justo = 1,0117×10⁻¹⁷ × (días desde 03/01/2009)^5,82 (Giovanni Santostasi); soporte en 0,355× y resistencia en 3,61× el valor justo, las razones de Bitbo. Posición en el corredor en escala logarítmica."],
    ["Arco-Íris:", "Rainbow:", "Arcoíris:"], ["linha de tendência log10(preço) = 2,6521 × ln(dias desde 09/01/2009) − 18,163, com 9 faixas de 0,15 em log10 ao redor dela. Calibração própria, parecida com a do Blockchain Center, cujos parâmetros não são publicados.", "trend line log10(price) = 2.6521 × ln(days since 01/09/2009) − 18.163, with 9 bands of 0.15 in log10 around it. Own calibration, similar to Blockchain Center's, whose parameters are not published.", "línea de tendencia log10(precio) = 2,6521 × ln(días desde 09/01/2009) − 18,163, con 9 franjas de 0,15 en log10 a su alrededor. Calibración propia, parecida a la de Blockchain Center, cuyos parámetros no se publican."],
    ["é a média dos blocos de curto prazo com dado;", "is the average of the short-term blocks with data;", "es el promedio de los bloques de corto plazo con datos;"], ["é a média de sentimento, valuation on-chain e ciclo (sem on-chain fora do BTC). A", "is the average of sentiment, on-chain valuation and cycle (no on-chain outside BTC). The", "es el promedio de sentimiento, valuación on-chain y ciclo (sin on-chain fuera de BTC). La"],
    ["cruza os dois. Faixas: até −0,33 negativo; entre −0,33 e +0,33 neutro; acima de +0,33 positivo. No médio/longo prazo, a partir de +0,5: descontado; abaixo de 0: esticado.", "crosses both. Bands: up to −0.33 negative; between −0.33 and +0.33 neutral; above +0.33 positive. In the medium/long term, from +0.5: discounted; below 0: stretched.", "cruza ambos. Franjas: hasta −0,33 negativo; entre −0,33 y +0,33 neutral; por encima de +0,33 positivo. En el medio/largo plazo, desde +0,5: con descuento; por debajo de 0: estirado."],
    ["Médias:", "Averages:", "Promedios:"], ["histórico semanal e mensal da Binance (até nov/2026) e candles diários ao vivo da Coinbase; a semana começa na segunda (UTC). As EMAs partem da média simples dos primeiros candles. O candle em formação entra com o preço atual.", "weekly and monthly history from Binance (through Nov/2026) and live daily candles from Coinbase; the week starts on Monday (UTC). EMAs are seeded with the simple average of the first candles. The forming candle uses the current price.", "histórico semanal y mensual de Binance (hasta nov/2026) y velas diarias en vivo de Coinbase; la semana empieza el lunes (UTC). Las EMAs parten del promedio simple de las primeras velas. La vela en formación entra con el precio actual."],
    ["Coinbase Exchange: preço e candles diários. OKX: preço em USDT para o prêmio Coinbase.", "Coinbase Exchange: price and daily candles. OKX: USDT price for the Coinbase premium.", "Coinbase Exchange: precio y velas diarias. OKX: precio en USDT para la prima de Coinbase."],
    ["CoinGecko: variações de 24 horas, 7 e 30 dias, preço do ouro (PAX Gold) e topos históricos (cópia de 01/12/2026; o site passa a usar o preço atual se ele superar o topo).", "CoinGecko: 24-hour, 7- and 30-day changes, gold price (PAX Gold) and all-time highs (copy from 12/01/2026; the site switches to the current price if it beats the high).", "CoinGecko: variaciones de 24 horas, 7 y 30 días, precio del oro (PAX Gold) y máximos históricos (copia del 01/12/2026; el sitio pasa a usar el precio actual si supera el máximo)."],
    ["Bybit: open interest e funding dos perpétuos.", "Bybit: perpetuals open interest and funding.", "Bybit: open interest y funding de los perpetuos."], ["CoinMarketCap: índice Fear & Greed e dominância do BTC, copiados uma vez por dia para o site.", "CoinMarketCap: Fear & Greed index and BTC dominance, copied to the site once a day.", "CoinMarketCap: índice Fear & Greed y dominancia de BTC, copiados al sitio una vez al día."],
    ["AwesomeAPI: dólar comercial em reais.", "AwesomeAPI: commercial dollar in BRL.", "AwesomeAPI: dólar comercial en reales."], ["Binance: histórico semanal e mensal (cópia de 30/11/2026).", "Binance: weekly and monthly history (copy from 11/30/2026).", "Binance: histórico semanal y mensual (copia del 30/11/2026)."],
    ["On-chain do BTC (Realized Price, custos de holders, oferta): Glassnode, MacroMicro e Maketo, em referência datada e atualizada semanalmente.", "BTC on-chain (Realized Price, holder costs, supply): Glassnode, MacroMicro and Maketo, in a dated reference updated weekly.", "On-chain de BTC (Realized Price, costos de holders, oferta): Glassnode, MacroMicro y Maketo, en una referencia fechada y actualizada semanalmente."],
    ["Os dados ao vivo são buscados pelo seu próprio navegador, direto nas fontes; o Fear & Greed e a referência on-chain vêm de arquivos do próprio site, atualizados automaticamente. Nenhum dado seu é coletado.", "Live data is fetched by your own browser, directly from the sources; Fear & Greed and the on-chain reference come from the site's own files, updated automatically. None of your data is collected.", "Los datos en vivo los busca tu propio navegador, directo en las fuentes; el Fear & Greed y la referencia on-chain vienen de archivos del propio sitio, actualizados automáticamente. No se recopila ningún dato tuyo."],
    ["Preço e candles da Coinbase. Euro e real pelo câmbio comercial da AwesomeAPI (US$ 1 = ", "Price and candles from Coinbase. Euro and real at AwesomeAPI's commercial rate (US$ 1 = ", "Precio y velas de Coinbase. Euro y real al cambio comercial de AwesomeAPI (US$ 1 = "],
    ["). D = 24 horas, S = 7 dias, M = 30 dias, YTD = desde 31/12.", "). 1D = 24 hours, 1W = 7 days, 1M = 30 days, YTD = since Dec 31.", "). D = 24 horas, S = 7 días, M = 30 días, YTD = desde el 31/12."],
    ["Rede Bitcoin ao vivo", "Bitcoin network live", "Red Bitcoin en vivo"], ["último bloco", "latest block", "último bloque"], ["minerado há", "mined", "minado hace"],
    ["Próximo halving", "Next halving", "Próximo halving"], ["bloco", "block", "bloque"], ["faltam", "remaining", "faltan"], ["blocos", "blocks", "bloques"], ["dias e", "days and", "días y"], ["horas", "hours", "horas"], ["hora", "hour", "hora"], ["dia e", "day and", "día y"], ["previsão", "estimate", "previsión"], ["da época concluída", "of the epoch done", "de la época completada"], ["recompensa", "reward", "recompensa"],
    ["ranking", "rank", "ranking"], ["horizonte de semanas", "weeks horizon", "horizonte de semanas"], ["horizonte de 3 anos ou mais", "3+ years horizon", "horizonte de 3 años o más"], ["curto × médio/longo", "short × medium/long", "corto × medio/largo"], ["do mercado total de cripto", "of the total crypto market", "del mercado cripto total"], ["mercado total", "total market", "mercado total"], ["fonte: CoinGecko", "source: CoinGecko", "fuente: CoinGecko"], ["tri", "T", "bill."], ["bi", "B", "mil M"],
    ["Transações deste bloco", "Transactions in this block", "Transacciones de este bloque"], ["anterior", "prev", "anterior"], ["Bloco", "Block", "Bloque"],
    // Rodapé
    ["Não é recomendação de investimento.", "Not investment advice.", "No es una recomendación de inversión."], ["Termos de uso e privacidade", "Terms of use and privacy", "Términos de uso y privacidad"], ["Fale conosco", "Contact us", "Contáctenos"], ["Dados de mercado fornecidos por", "Market data provided by", "Datos de mercado proporcionados por"],
    ["© 2026 Rafael Vilela. Todos os direitos reservados. É proibida a reprodução, total ou parcial, do código, do layout, dos textos e das regras deste painel sem autorização prévia e por escrito (Leis 9.610/98 e 9.609/98).", "© 2026 Rafael Vilela. All rights reserved. Reproduction of this dashboard's code, layout, text or rules, in whole or in part, is prohibited without prior written permission (Brazilian Laws No. 9610/98 and 9609/98).", "© 2026 Rafael Vilela. Todos los derechos reservados. Se prohíbe la reproducción, total o parcial, del código, el diseño, los textos y las reglas de este panel sin autorización previa y por escrito (Leyes brasileñas 9.610/98 y 9.609/98)."],
    ["Leitura de dados públicos por regras fixas, para estudo. Criptoativos são voláteis e podem perder valor rapidamente; decida com base no seu perfil e, se for o caso, com um profissional.", "A reading of public data using fixed rules, for study. Crypto assets are volatile and can lose value quickly; decide based on your own profile and, if needed, with a professional.", "Lectura de datos públicos con reglas fijas, para estudio. Los criptoactivos son volátiles y pueden perder valor rápidamente; decide según tu perfil y, si corresponde, con un profesional."],
    ["Leitura informativa baseada em regras fixas e dados públicos; não constitui recomendação, oferta ou análise de valores mobiliários.", "Informational reading based on fixed rules and public data; it does not constitute a recommendation, offer or securities analysis.", "Lectura informativa basada en reglas fijas y datos públicos; no constituye recomendación, oferta ni análisis de valores."],
    // Erros e fontes curtas
    ["referência on-chain", "on-chain reference", "referencia on-chain"], ["topos históricos", "all-time highs", "máximos históricos"], ["histórico", "history", "histórico"], ["dólar", "dollar", "dólar"],
    ["Coinbase (candles)", "Coinbase (candles)", "Coinbase (velas)"], ["Coinbase (preço)", "Coinbase (price)", "Coinbase (precio)"], ["Sem dados de preço.", "No price data.", "Sin datos de precio."],
    [") em ", ") at ", ") en "], [" em US$ ", " at US$ ", " en US$ "], [" de 9)", " of 9)", " de 9)"], ["” (", "” (", "” ("],
    // Unidades (substituídas dentro de frases montadas)
    ["semanas", "weeks", "semanas"], ["meses", "months", "meses"], ["dias", "days", "días"], ["diário", "daily", "diario"], ["semanal", "weekly", "semanal"], ["mensal", "monthly", "mensual"],
    ["abaixo", "below", "por debajo"], ["acima", "above", "por encima"]
  ];
  // Só quando o texto inteiro do nó for exatamente isto (rótulos das variações)
  var EXATO = { D: ["1D", "D"], S: ["1W", "S"], M: ["1M", "M"], min: ["min ago", "min"] };
  var IDX = { pt: 0, en: 1, es: 2 }, lang = "pt", busy = false;
  var origem = new WeakMap(), cache = { en: new Map(), es: new Map() };
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  var porPt = new Map(); D.forEach(function (r) { if (!porPt.has(r[0])) porPt.set(r[0], r); });
  var chaves = Array.from(porPt.keys()).sort(function (a, b) { return b.length - a.length; });
  var L = "A-Za-zÀ-ÿ";
  var re = new RegExp(chaves.map(function (k) {
    return (new RegExp("^[" + L + "]").test(k) ? "(?<![" + L + "])" : "") + esc(k) + (new RegExp("[" + L + "]$").test(k) ? "(?![" + L + "])" : "");
  }).join("|"), "g");
  function numerosEN(s) {
    return s.replace(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+,\d+/g, function (m) { return m.replace(/\./g, "\u0001").replace(/,/g, ".").replace(/\u0001/g, ","); });
  }
  function traduz(txt) {
    if (lang === "pt" || !/[A-Za-zÀ-ÿ]/.test(txt)) return lang === "en" ? numerosEN(txt) : txt;
    var c = cache[lang], i = IDX[lang];
    if (c.has(txt)) return c.get(txt);
    var t = txt.trim(), r = porPt.get(t), out;
    if (EXATO[t]) out = txt.replace(t, EXATO[t][i - 1]);
    else if (r) out = txt.replace(t, r[i]);
    else out = txt.replace(re, function (m) { return porPt.get(m)[i]; });
    if (lang === "en") out = numerosEN(out);
    c.set(txt, out); return out;
  }
  function nos(raiz, fn) {
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var p = n.parentNode; return p && /^(SCRIPT|STYLE)$/.test(p.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), n;
    while ((n = w.nextNode())) fn(n);
  }
  function aplica(raiz) {
    busy = true;
    nos(raiz, function (n) {
      if (!origem.has(n)) origem.set(n, n.nodeValue);
      var pt = origem.get(n), novo = traduz(pt);
      if (n.nodeValue !== novo) n.nodeValue = novo;
    });
    busy = false; obs.takeRecords();
  }
  var obs = new MutationObserver(function (recs) {
    if (busy) return;
    recs.forEach(function (r) {
      if (r.type === "characterData") origem.set(r.target, r.target.nodeValue);
      r.addedNodes && r.addedNodes.forEach(function (n) { if (n.nodeType === 3) origem.set(n, n.nodeValue); else if (n.nodeType === 1) nos(n, function (t) { origem.set(t, t.nodeValue); }); });
    });
    if (lang === "pt") return;
    var alvos = new Set(); recs.forEach(function (r) { alvos.add(r.type === "characterData" ? r.target.parentNode : r.target); });
    alvos.forEach(function (a) { if (a && a.isConnected) aplica(a); });
  });
  var main = document.querySelector("main");
  obs.observe(main, { subtree: true, childList: true, characterData: true });

  var TIT = { pt: "Painel cripto — leitura de mercado", en: "Crypto dashboard — market reading", es: "Panel cripto — lectura de mercado" };
  var HL = { pt: "pt-BR", en: "en-US", es: "es" };
  function muda(l) {
    lang = l; document.documentElement.lang = HL[l]; document.title = TIT[l];
    aplica(main);
    var bt = document.getElementById("idioma-bt"), op = document.querySelector('#idioma-menu [data-lang="' + l + '"]');
    if (bt && op) { bt.querySelector(".idioma-atual").innerHTML = op.querySelector(".bandeira").outerHTML + "<span>" + op.dataset.curto + "</span>"; }
    document.querySelectorAll("#idioma-menu [data-lang]").forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.lang === l)); });
    var lt = document.getElementById("link-termos"); if (lt) lt.href = "termos.html#" + l;
  }
  // Menu de idioma
  var bt = document.getElementById("idioma-bt"), menu = document.getElementById("idioma-menu");
  if (bt && menu) {
    function abre(on) { menu.hidden = !on; bt.setAttribute("aria-expanded", String(on)); if (on) { var a = menu.querySelector('[aria-checked="true"]') || menu.querySelector("button"); a && a.focus(); } }
    bt.addEventListener("click", function (e) { e.stopPropagation(); abre(menu.hidden); });
    menu.addEventListener("click", function (e) { var b = e.target.closest("[data-lang]"); if (!b) return; muda(b.dataset.lang); abre(false); bt.focus(); });
    document.addEventListener("click", function (e) { if (!menu.hidden && !e.target.closest(".idioma")) abre(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { abre(false); bt.focus(); } });
  }
  window.painelIdioma = muda;
  // Idioma pedido no endereço (?lang=en ou ?lang=es), por exemplo ao voltar da página de termos
  try { var pl = new URLSearchParams(location.search).get("lang"); if (pl === "en" || pl === "es") muda(pl); } catch (e) {}
})();
