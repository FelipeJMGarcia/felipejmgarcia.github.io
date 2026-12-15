/* =====================================================================
   fundo.js — fundo dinâmico do site de Felipe J. M. Garcia
   ---------------------------------------------------------------------
   Desenha atrás do conteúdo um streamgraph da composição do gasto
   público: cada faixa é uma função de governo, a espessura é a sua
   participação no total, e os "anos" passam da direita para a esquerda.
   ATENÇÃO: as participações são ilustrativas (passeio aleatório), não dados reais.
   Se a pessoa pediu ao sistema "reduzir movimento", desenha só 1 quadro.
   ===================================================================== */
(function () {
  "use strict";

  // ---------- 1. CONFIGURAÇÃO: mexa aqui ----------
  var CONFIG = {
        corPontos: "#0b1f4b",     // cor principal (azul oxford)
    corDestaque: "#e0115f",   // cor de destaque (magenta)
    opacidade: 0.6            // 0 = invisível ... 1 = forte
  };

  // funções de governo (os rótulos aparecem no site, por isso em inglês)
  var FUNCOES = ["Social security", "Health", "Education", "Social assistance", "Public safety", "Infrastructure"];
  var PESOS   = [0.34, 0.20, 0.18, 0.12, 0.07, 0.09];   // participação inicial (ilustrativa)

  // ---------- 2. PREPARAR O CANVAS ----------
  var canvas = document.createElement("canvas");
  canvas.id = "fundo-dinamico";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.opacity = CONFIG.opacidade;
  document.body.prepend(canvas);

  var ctx = canvas.getContext("2d");
  var L = 0, A = 0;           // largura e altura da tela
  var tempo = 0;              // quadros desenhados
  var semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ajustarTamanho() {
    var r = window.devicePixelRatio || 1;
    L = window.innerWidth;
    A = window.innerHeight;
    canvas.width = L * r;
    canvas.height = A * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
  }

  // ---------- 3. APOIO ----------
  function acaso(a, b) { return a + Math.random() * (b - a); }

  function gauss() {                         // sorteio de uma Normal(0, 1)
    var u = 1 - Math.random(), v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function lerCor(variavelCss, padrao) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(variavelCss).trim();
    return v || padrao;
  }

  function rotulo(texto, x, y, alinhar, cor, opac) {   // texto pequeno no canvas
    ctx.font = "500 12px 'Red Hat Text', system-ui, sans-serif";
    ctx.textAlign = alinhar;
    ctx.globalAlpha = opac;
    ctx.fillStyle = cor;
    ctx.fillText(texto, x, y);
  }

  // participações que mudam devagar: passeio aleatório no log, puxado de volta à média
  function novasParticipacoes(atual) {
    var v = [], soma = 0, i;
    for (i = 0; i < atual.length; i++) {
      var lg = Math.log(atual[i]);
      lg += 0.02 * (Math.log(PESOS[i]) - lg) + 0.02 * gauss();
      v.push(Math.exp(lg));
      soma += v[i];
    }
    for (i = 0; i < v.length; i++) v[i] /= soma;      // somam 1
    return v;
  }

  // =====================================================================
  // COMPOSIÇÃO DO GASTO (streamgraph)
  // Cada coluna é um "ano"; cada camada, uma função de governo. A espessura
  // é a participação no total. O gráfico anda para a esquerda.
  // =====================================================================
  var composicao = {
    passo: 14, colunas: [], desloc: 0, destaque: 2,

    iniciar: function () {
      this.colunas = [];
      var k = Math.ceil(L / this.passo) + 3, parts = PESOS.slice();
      for (var i = 0; i < k; i++) {
        parts = novasParticipacoes(parts);
        this.colunas.push({ parts: parts, total: 1 + 0.12 * Math.sin(i * 0.05) });
      }
      this.ano = k;                              // contador de colunas ("anos")
    },

    desenhar: function (cor) {
      this.desloc += 0.35;
      while (this.desloc >= this.passo) {         // nova coluna entra pela direita
        this.desloc -= this.passo;
        var ult = this.colunas[this.colunas.length - 1];
        this.colunas.shift();
        this.ano++;
        this.colunas.push({ parts: novasParticipacoes(ult.parts), total: 1 + 0.12 * Math.sin(this.ano * 0.05) });
      }
      var n = this.colunas.length, altura = A * 0.5, f, i;
      // para cada função, calcula a borda de cima e de baixo em cada coluna
      var bordas = [];                             // bordas[f] = [[x, yCima, yBaixo], ...]
      for (f = 0; f < FUNCOES.length; f++) bordas.push([]);
      for (i = 0; i < n; i++) {
        var col = this.colunas[i], esp = altura * col.total;
        var y = A * 0.5 - esp / 2;                 // centralizado: forma de "rio"
        var x = i * this.passo - this.desloc;
        for (f = 0; f < FUNCOES.length; f++) {
          var h = esp * col.parts[f];
          bordas[f].push([x, y, y + h]);
          y += h;
        }
      }
      for (f = 0; f < FUNCOES.length; f++) {
        var b = bordas[f], ehDestaque = f === this.destaque;
        ctx.beginPath();
        ctx.moveTo(b[0][0], b[0][1]);
        for (i = 1; i < n; i++) ctx.lineTo(b[i][0], b[i][1]);
        for (i = n - 1; i >= 0; i--) ctx.lineTo(b[i][0], b[i][2]);
        ctx.closePath();
        ctx.globalAlpha = ehDestaque ? 0.45 : 0.07 + 0.05 * (f % 3);
        ctx.fillStyle = ehDestaque ? cor.destaque : cor.pontos;
        ctx.fill();
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = cor.pontos;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        if (L >= 900) {                            // nome de cada função na borda direita
          var u = b[n - 3];
          rotulo(FUNCOES[f], L - 14, (u[1] + u[2]) / 2 + 4, "right",
                 ehDestaque ? cor.destaque : cor.pontos, ehDestaque ? 0.95 : 0.6);
        }
      }
    }
  };

  // ---------- 4. LAÇO DE ANIMAÇÃO ----------
  var atual = null, larguraAnterior = 0;

  function quadro() {
    ctx.clearRect(0, 0, L, A);
    if (!atual) return;
    tempo++;
    atual.desenhar({
      pontos: lerCor("--fundo-pontos", CONFIG.corPontos),
      destaque: lerCor("--fundo-destaque", CONFIG.corDestaque)
    });
  }

  function animar() { quadro(); requestAnimationFrame(animar); }

  function trocar(nome) {
    atual = nome === "nenhum" ? null : composicao;   // fundoDinamico.trocar("nenhum") desliga
    if (atual) atual.iniciar();
    if (semMovimento) { tempo += 600; quadro(); }
  }

  ajustarTamanho();
  larguraAnterior = L;

  window.addEventListener("resize", function () {
    ajustarTamanho();
    if (Math.abs(L - larguraAnterior) > 40 && atual) { atual.iniciar(); larguraAnterior = L; }
    if (semMovimento) quadro();
  });

  trocar("composicao");
  if (!semMovimento) animar();

  window.fundoDinamico = { trocar: trocar, redesenhar: quadro };
})();
