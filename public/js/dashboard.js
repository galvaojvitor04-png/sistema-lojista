/**
 * dashboard.js - Indicadores e Métricas Gerenciais para o Lojista
 */

const Dashboard = {
  chartVendas: null,
  chartPagamentos: null,

  init() {
    this.render();
  },

  render() {
    this.atualizarKPIs();
    this.renderEstoqueAlerta();
    this.renderTopProdutos();
    this.renderGraficos();
  },

  atualizarKPIs() {
    const agora = new Date();
    const hojeStr = agora.toISOString().slice(0, 10);
    const mesAtual = agora.getMonth();
    const anoAtual = agora.getFullYear();

    const vendas = (window.db.getVendas() || []).filter(v => v.status !== 'CANCELADA');
    const produtos = window.db.getProdutos() || [];

    // Faturamento Hoje
    const vendasHoje = vendas.filter(v => v.data.slice(0, 10) === hojeStr);
    const faturamentoHoje = vendasHoje.reduce((acc, v) => acc + v.total, 0);
    const lucroHoje = vendasHoje.reduce((acc, v) => acc + (v.lucro || 0), 0);

    // Faturamento do Mês
    const vendasMes = vendas.filter(v => {
      const d = new Date(v.data);
      return d.getMonth() === mesAtual && d.getFullYear() === anoAtual;
    });
    const faturamentoMes = vendasMes.reduce((acc, v) => acc + v.total, 0);
    const lucroMes = vendasMes.reduce((acc, v) => acc + (v.lucro || 0), 0);

    // Ticket Médio
    const ticketMedio = vendas.length > 0 ? (vendas.reduce((acc, v) => acc + v.total, 0) / vendas.length) : 0;

    // Alertas de Estoque Crítico
    const produtosBaixoEstoque = produtos.filter(p => (p.estoque || 0) <= (p.estoqueMinimo || 5));

    // Elementos do DOM
    const elFatHoje = document.getElementById('kpi-faturamento-hoje');
    const elLucroHoje = document.getElementById('kpi-lucro-hoje');
    const elFatMes = document.getElementById('kpi-faturamento-mes');
    const elLucroMes = document.getElementById('kpi-lucro-mes');
    const elTicketMedio = document.getElementById('kpi-ticket-medio');
    const elEstoqueBaixoCount = document.getElementById('kpi-estoque-baixo-count');

    if (elFatHoje) elFatHoje.innerText = window.app.formatarMoeda(faturamentoHoje);
    if (elLucroHoje) elLucroHoje.innerText = `Lucro: ${window.app.formatarMoeda(lucroHoje)}`;
    if (elFatMes) elFatMes.innerText = window.app.formatarMoeda(faturamentoMes);
    if (elLucroMes) elLucroMes.innerText = `Lucro est.: ${window.app.formatarMoeda(lucroMes)}`;
    if (elTicketMedio) elTicketMedio.innerText = window.app.formatarMoeda(ticketMedio);
    if (elEstoqueBaixoCount) elEstoqueBaixoCount.innerText = `${produtosBaixoEstoque.length} itens`;
  },

  renderEstoqueAlerta() {
    const container = document.getElementById('dashboard-alerta-estoque-lista');
    if (!container) return;

    const produtos = window.db.getProdutos() || [];
    const criticos = produtos.filter(p => (p.estoque || 0) <= (p.estoqueMinimo || 5));

    if (criticos.length === 0) {
      container.innerHTML = `
        <div class="p-4 bg-emerald-50 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
          <svg class="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
          Parabéns! Todos os produtos estão com níveis saudáveis de estoque.
        </div>
      `;
      return;
    }

    container.innerHTML = criticos.slice(0, 5).map(p => `
      <div class="flex items-center justify-between p-2.5 bg-amber-50/60 border border-amber-200/60 rounded-lg text-xs">
        <div>
          <span class="font-bold text-slate-800">${p.nome}</span>
          <span class="block text-[11px] text-slate-500 font-mono">Cód: ${p.codigo}</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="font-bold ${p.estoque === 0 ? 'text-red-600' : 'text-amber-700'}">
            ${p.estoque} ${p.unidade || 'un'} (Mín: ${p.estoqueMinimo})
          </span>
          <button onclick="Produtos.abrirAjusteEstoque('${p.id}')" class="px-2 py-0.5 bg-amber-200/60 hover:bg-amber-300 text-amber-900 rounded font-semibold text-[10px]">
            Repor
          </button>
        </div>
      </div>
    `).join('');
  },

  renderTopProdutos() {
    const container = document.getElementById('dashboard-top-produtos');
    if (!container) return;

    const vendas = (window.db.getVendas() || []).filter(v => v.status !== 'CANCELADA');
    const contagem = {};

    vendas.forEach(v => {
      (v.itens || []).forEach(item => {
        if (!contagem[item.id]) {
          contagem[item.id] = { nome: item.nome, qtd: 0, total: 0 };
        }
        contagem[item.id].qtd += item.qtd;
        contagem[item.id].total += item.subtotal;
      });
    });

    const ranking = Object.values(contagem).sort((a, b) => b.qtd - a.qtd).slice(0, 5);

    if (ranking.length === 0) {
      container.innerHTML = `<p class="text-xs text-slate-400 py-4 text-center">Nenhuma venda registrada ainda</p>`;
      return;
    }

    container.innerHTML = ranking.map((item, idx) => `
      <div class="flex items-center justify-between py-2 border-b border-slate-100 last:border-0 text-xs">
        <div class="flex items-center gap-2">
          <span class="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-extrabold flex items-center justify-center text-[10px]">${idx + 1}</span>
          <span class="font-medium text-slate-800">${item.nome}</span>
        </div>
        <div class="text-right">
          <span class="font-bold text-slate-900">${item.qtd} un</span>
          <span class="block text-[10px] text-slate-400">${window.app.formatarMoeda(item.total)}</span>
        </div>
      </div>
    `).join('');
  },

  renderGraficos() {
    if (typeof Chart === 'undefined') return;

    const vendas = (window.db.getVendas() || []).filter(v => v.status !== 'CANCELADA');

    // 1. Gráfico de Vendas dos últimos 7 dias
    const ctxVendas = document.getElementById('chart-vendas-dias')?.getContext('2d');
    if (ctxVendas) {
      const diasLabels = [];
      const diasValores = [];

      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
        const dataStr = d.toISOString().slice(0, 10);
        const labelFormatada = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' });
        diasLabels.push(labelFormatada);

        const totalDia = vendas
          .filter(v => v.data.slice(0, 10) === dataStr)
          .reduce((acc, v) => acc + v.total, 0);

        diasValores.push(totalDia);
      }

      if (this.chartVendas) this.chartVendas.destroy();
      this.chartVendas = new Chart(ctxVendas, {
        type: 'bar',
        data: {
          labels: diasLabels,
          datasets: [{
            label: 'Vendas (R$)',
            data: diasValores,
            backgroundColor: '#3b82f6',
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: (val) => 'R$ ' + val
              }
            }
          }
        }
      });
    }

    // 2. Gráfico Formas de Pagamento
    const ctxPag = document.getElementById('chart-formas-pagamento')?.getContext('2d');
    if (ctxPag) {
      const formas = { 'DINHEIRO': 0, 'PIX': 0, 'CARTAO_CREDITO': 0, 'CARTAO_DEBITO': 0 };
      vendas.forEach(v => {
        if (formas[v.formaPagamento] !== undefined) {
          formas[v.formaPagamento] += v.total;
        }
      });

      if (this.chartPagamentos) this.chartPagamentos.destroy();
      this.chartPagamentos = new Chart(ctxPag, {
        type: 'doughnut',
        data: {
          labels: ['Dinheiro', 'PIX', 'Cartão Crédito', 'Cartão Débito'],
          datasets: [{
            data: [formas.DINHEIRO, formas.PIX, formas.CARTAO_CREDITO, formas.CARTAO_DEBITO],
            backgroundColor: ['#22c55e', '#14b8a6', '#a855f7', '#3b82f6'],
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } }
          }
        }
      });
    }
  }
};
