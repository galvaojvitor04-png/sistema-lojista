/**
 * vendas.js - Histórico de Vendas e Fechamento de Caixa
 */

const Vendas = {
  filtroPeriodo: 'TODOS',
  filtroForma: 'TODAS',

  init() {
    this.renderLista();
    this.bindEvents();
  },

  bindEvents() {
    const selPeriodo = document.getElementById('vendas-filtro-periodo');
    if (selPeriodo) {
      selPeriodo.addEventListener('change', (e) => {
        this.filtroPeriodo = e.target.value;
        this.renderLista();
      });
    }

    const selForma = document.getElementById('vendas-filtro-forma');
    if (selForma) {
      selForma.addEventListener('change', (e) => {
        this.filtroForma = e.target.value;
        this.renderLista();
      });
    }
  },

  renderLista() {
    const tbody = document.getElementById('vendas-tabela-corpo');
    if (!tbody) return;

    let vendas = window.db.getVendas();

    // Filtro por período
    const agora = new Date();
    if (this.filtroPeriodo === 'HOJE') {
      const hojeStr = agora.toISOString().slice(0, 10);
      vendas = vendas.filter(v => v.data.slice(0, 10) === hojeStr);
    } else if (this.filtroPeriodo === '7DIAS') {
      const limite = new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000);
      vendas = vendas.filter(v => new Date(v.data) >= limite);
    } else if (this.filtroPeriodo === '30DIAS') {
      const limite = new Date(agora.getTime() - 30 * 24 * 60 * 60 * 1000);
      vendas = vendas.filter(v => new Date(v.data) >= limite);
    }

    // Filtro por forma de pagamento
    if (this.filtroForma !== 'TODAS') {
      vendas = vendas.filter(v => v.formaPagamento === this.filtroForma);
    }

    const badgeTotal = document.getElementById('vendas-total-badge');
    if (badgeTotal) badgeTotal.innerText = `${vendas.length} venda(s)`;

    if (vendas.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="py-12 text-center text-slate-400">
            Nenhuma venda registrada com os filtros selecionados.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = vendas.map(v => {
      const dataFormatada = new Date(v.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      const qtdItens = (v.itens || []).reduce((acc, i) => acc + i.qtd, 0);

      const statusBadge = v.status === 'CANCELADA'
        ? `<span class="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-700">Cancelada</span>`
        : `<span class="px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">Concluída</span>`;

      const formaBadge = {
        'DINHEIRO': '<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-green-50 text-green-700">Dinheiro</span>',
        'PIX': '<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-teal-50 text-teal-700">PIX</span>',
        'CARTAO_CREDITO': `<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-50 text-purple-700">Crédito (${v.parcelas || 1}x)</span>`,
        'CARTAO_DEBITO': '<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700">Débito</span>'
      }[v.formaPagamento] || `<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700">${v.formaPagamento}</span>`;

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100 ${v.status === 'CANCELADA' ? 'opacity-60 bg-red-50/20' : ''}">
          <td class="py-3 px-4 font-mono font-bold text-xs text-blue-700">#${v.id}</td>
          <td class="py-3 px-4 text-xs text-slate-600">${dataFormatada}</td>
          <td class="py-3 px-4">
            <span class="text-sm font-semibold text-slate-800">${v.clienteNome || 'Consumidor Final'}</span>
            <span class="block text-xs text-slate-400">${qtdItens} item(ns)</span>
          </td>
          <td class="py-3 px-4">${formaBadge}</td>
          <td class="py-3 px-4 font-extrabold text-slate-900 text-sm">
            ${window.app.formatarMoeda(v.total)}
            ${v.desconto > 0 ? `<span class="block text-[10px] text-red-500 font-normal">Desc: -${window.app.formatarMoeda(v.desconto)}</span>` : ''}
          </td>
          <td class="py-3 px-4">${statusBadge}</td>
          <td class="py-3 px-4 text-right space-x-1">
            <button onclick="Vendas.visualizarVenda('${v.id}')" 
                    class="p-1.5 rounded hover:bg-slate-100 text-slate-600 transition" title="Ver Detalhes">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
            </button>
            <button onclick="Vendas.reimprimir('${v.id}')" 
                    class="p-1.5 rounded hover:bg-blue-50 text-blue-600 transition" title="Reimprimir Cupom">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>
            </button>
            ${v.status !== 'CANCELADA' ? `
              <button onclick="Vendas.cancelar('${v.id}')" 
                      class="p-1.5 rounded hover:bg-red-50 text-red-600 transition" title="Cancelar Venda / Devolver Estoque">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            ` : ''}
          </td>
        </tr>
      `;
    }).join('');
  },

  visualizarVenda(id) {
    const v = window.db.getVendaById(id);
    if (!v) return;

    const itensDesc = v.itens.map(i => `• ${i.qtd}x ${i.nome} - ${window.app.formatarMoeda(i.subtotal)}`).join('\n');
    alert(`DETALHES DA VENDA #${v.id}\nData: ${new Date(v.data).toLocaleString('pt-BR')}\nCliente: ${v.clienteNome}\nStatus: ${v.status}\nForma: ${v.formaPagamento}\n\nITENS:\n${itensDesc}\n\nTOTAL: ${window.app.formatarMoeda(v.total)}\nLucro Líquido: ${window.app.formatarMoeda(v.lucro || 0)}`);
  },

  reimprimir(id) {
    const v = window.db.getVendaById(id);
    if (!v) return;
    PDV.exibirComprovante(v);
  },

  cancelar(id) {
    const v = window.db.getVendaById(id);
    if (!v) return;
    if (confirm(`ATENÇÃO: Deseja realmente estornar a venda #${v.id} no valor de ${window.app.formatarMoeda(v.total)}?\n\nOs produtos serão devolvidos ao estoque automaticamente.`)) {
      const motivo = prompt("Motivo do estorno:", "Desistência do cliente");
      window.db.cancelarVenda(id, motivo || "Estorno");
      window.app.mostrarToast(`Venda #${v.id} cancelada e estoque estornado!`, 'info');
      this.renderLista();
      Produtos.renderLista();
      Dashboard.render();
    }
  },

  abrirFechamentoCaixa() {
    const hojeStr = new Date().toISOString().slice(0, 10);
    const vendasHoje = window.db.getVendas().filter(v => v.data.slice(0, 10) === hojeStr && v.status !== 'CANCELADA');

    let totalDinheiro = 0;
    let totalPix = 0;
    let totalCartaoCred = 0;
    let totalCartaoDeb = 0;
    let totalGeral = 0;
    let lucroHoje = 0;

    vendasHoje.forEach(v => {
      totalGeral += v.total;
      lucroHoje += (v.lucro || 0);
      if (v.formaPagamento === 'DINHEIRO') totalDinheiro += v.total;
      else if (v.formaPagamento === 'PIX') totalPix += v.total;
      else if (v.formaPagamento === 'CARTAO_CREDITO') totalCartaoCred += v.total;
      else if (v.formaPagamento === 'CARTAO_DEBITO') totalCartaoDeb += v.total;
    });

    const elDinheiro = document.getElementById('fechamento-dinheiro');
    const elPix = document.getElementById('fechamento-pix');
    const elCred = document.getElementById('fechamento-credito');
    const elDeb = document.getElementById('fechamento-debito');
    const elTotal = document.getElementById('fechamento-total');
    const elQtd = document.getElementById('fechamento-qtd-vendas');
    const elLucro = document.getElementById('fechamento-lucro');

    if (elDinheiro) elDinheiro.innerText = window.app.formatarMoeda(totalDinheiro);
    if (elPix) elPix.innerText = window.app.formatarMoeda(totalPix);
    if (elCred) elCred.innerText = window.app.formatarMoeda(totalCartaoCred);
    if (elDeb) elDeb.innerText = window.app.formatarMoeda(totalCartaoDeb);
    if (elTotal) elTotal.innerText = window.app.formatarMoeda(totalGeral);
    if (elQtd) elQtd.innerText = `${vendasHoje.length} vendas`;
    if (elLucro) elLucro.innerText = window.app.formatarMoeda(lucroHoje);

    window.app.abrirModal('modal-fechamento');
  }
};
