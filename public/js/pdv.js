/**
 * pdv.js - Frente de Caixa (Ponto de Venda) do LojistaPro
 */

const PDV = {
  carrinho: [],
  desconto: 0, // em R$
  tipoDesconto: 'VALOR', // 'VALOR' ou 'PORCENTO'
  clienteSelecionado: null,
  formaPagamento: 'DINHEIRO',
  parcelas: 1,
  valorRecebido: 0,

  init() {
    this.renderCategorias();
    this.renderProdutosGrade();
    this.renderCarrinho();
    this.carregarSelectClientes();
    this.bindEvents();
  },

  bindEvents() {
    // Busca e leitor de código de barras
    const inputBusca = document.getElementById('pdv-busca');
    if (inputBusca) {
      inputBusca.addEventListener('input', (e) => {
        this.renderProdutosGrade(e.target.value);
      });

      inputBusca.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.processarEntradaCodigo(inputBusca.value);
        }
      });
    }

    // Atalhos globais do PDV
    window.addEventListener('keydown', (e) => {
      // F2: Focar busca de produtos
      if (e.key === 'F2') {
        e.preventDefault();
        window.app.mudarAba('pdv');
        setTimeout(() => document.getElementById('pdv-busca')?.focus(), 100);
      }
      // F4: Finalizar Venda (se houver itens)
      if (e.key === 'F4') {
        e.preventDefault();
        if (this.carrinho.length > 0) {
          this.abrirModalPagamento();
        } else {
          window.app.mostrarToast('Adicione produtos ao carrinho antes de finalizar (F4)', 'warning');
        }
      }
      // Esc: Fechar modais
      if (e.key === 'Escape') {
        window.app.fecharTodosModais();
      }
    });
  },

  renderCategorias() {
    const container = document.getElementById('pdv-categorias');
    if (!container) return;
    const categorias = ['Todos', ...window.db.data.categorias];

    container.innerHTML = categorias.map((cat, idx) => `
      <button onclick="PDV.filtrarPorCategoria('${cat}')" 
              class="cat-btn px-3 py-1.5 rounded-full text-xs font-semibold transition ${idx === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
        ${cat}
      </button>
    `).join('');
  },

  categoriaAtiva: 'Todos',
  filtrarPorCategoria(categoria) {
    this.categoriaAtiva = categoria;
    document.querySelectorAll('.cat-btn').forEach(btn => {
      if (btn.innerText.trim() === categoria) {
        btn.className = 'cat-btn px-3 py-1.5 rounded-full text-xs font-semibold transition bg-blue-600 text-white';
      } else {
        btn.className = 'cat-btn px-3 py-1.5 rounded-full text-xs font-semibold transition bg-slate-100 text-slate-700 hover:bg-slate-200';
      }
    });

    const busca = document.getElementById('pdv-busca')?.value || '';
    this.renderProdutosGrade(busca);
  },

  renderProdutosGrade(filtro = '') {
    const grid = document.getElementById('pdv-produtos-grid');
    if (!grid) return;

    let produtos = window.db.getProdutos(filtro);
    if (this.categoriaAtiva && this.categoriaAtiva !== 'Todos') {
      produtos = produtos.filter(p => p.categoria === this.categoriaAtiva);
    }

    if (produtos.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full py-12 text-center text-slate-400">
          <svg class="w-12 h-12 mx-auto mb-2 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>
          <p class="font-medium">Nenhum produto encontrado</p>
          <p class="text-xs">Tente buscar por outro termo ou cadastre novos itens</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = produtos.map(p => {
      const semEstoque = (p.estoque || 0) <= 0;
      const estoqueBaixo = !semEstoque && (p.estoque <= (p.estoqueMinimo || 5));
      const badgeEstoque = semEstoque
        ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold">Esgotado</span>`
        : estoqueBaixo
          ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-bold">${p.estoque} un (baixo)</span>`
          : `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-medium">${p.estoque} un</span>`;

      return `
        <div onclick="PDV.adicionarAoCarrinho('${p.id}')" 
             class="product-card bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between ${semEstoque ? 'opacity-60 pointer-events-none' : ''}">
          <div>
            <div class="flex justify-between items-start gap-1 mb-1">
              <span class="text-[11px] font-medium text-slate-500 uppercase tracking-wider">${p.categoria || 'Geral'}</span>
              ${badgeEstoque}
            </div>
            <h4 class="font-semibold text-slate-800 text-sm line-clamp-2 leading-tight">${p.nome}</h4>
            <span class="text-[11px] text-slate-400 font-mono">Cód: ${p.codigo}</span>
          </div>
          <div class="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
            <span class="text-base font-extrabold text-blue-600">${window.app.formatarMoeda(p.precoVenda)}</span>
            <button class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white flex items-center justify-center transition">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  processarEntradaCodigo(codigoOuNome) {
    const termo = codigoOuNome.trim();
    if (!termo) return;

    // Busca exata por código de barras primeiro
    const prodPorCodigo = window.db.getProdutoByCodigo(termo);
    if (prodPorCodigo) {
      this.adicionarAoCarrinho(prodPorCodigo.id);
      const input = document.getElementById('pdv-busca');
      if (input) input.value = '';
      this.renderProdutosGrade();
      return;
    }

    // Busca parcial
    const prods = window.db.getProdutos(termo);
    if (prods.length === 1) {
      this.adicionarAoCarrinho(prods[0].id);
      const input = document.getElementById('pdv-busca');
      if (input) input.value = '';
      this.renderProdutosGrade();
    } else if (prods.length > 1) {
      window.app.mostrarToast(`Vários produtos encontrados. Clique no item desejado.`, 'info');
    } else {
      window.app.mostrarToast(`Nenhum produto com código "${termo}"`, 'error');
    }
  },

  adicionarAoCarrinho(produtoId) {
    const produto = window.db.getProdutoById(produtoId);
    if (!produto) return;

    if (produto.estoque <= 0) {
      window.app.mostrarToast(`Produto "${produto.nome}" está sem estoque!`, 'error');
      return;
    }

    const itemExistente = this.carrinho.find(item => item.id === produtoId);
    if (itemExistente) {
      if (itemExistente.qtd + 1 > produto.estoque) {
        window.app.mostrarToast(`Estoque máximo atingido (${produto.estoque} un)`, 'warning');
        return;
      }
      itemExistente.qtd += 1;
      itemExistente.subtotal = itemExistente.qtd * itemExistente.precoUnit;
    } else {
      this.carrinho.push({
        id: produto.id,
        nome: produto.nome,
        codigo: produto.codigo,
        precoUnit: produto.precoVenda,
        precoCusto: produto.precoCusto,
        qtd: 1,
        subtotal: produto.precoVenda
      });
    }

    window.app.mostrarToast(`"${produto.nome}" adicionado!`, 'success');
    this.renderCarrinho();
  },

  alterarQtdItem(index, novaQtd) {
    novaQtd = parseInt(novaQtd);
    if (isNaN(novaQtd) || novaQtd <= 0) {
      this.removerItem(index);
      return;
    }

    const item = this.carrinho[index];
    const produto = window.db.getProdutoById(item.id);
    if (produto && novaQtd > produto.estoque) {
      window.app.mostrarToast(`Quantidade excede o estoque disponível (${produto.estoque})`, 'warning');
      item.qtd = produto.estoque;
    } else {
      item.qtd = novaQtd;
    }
    item.subtotal = item.qtd * item.precoUnit;
    this.renderCarrinho();
  },

  removerItem(index) {
    this.carrinho.splice(index, 1);
    this.renderCarrinho();
  },

  limparCarrinho() {
    if (this.carrinho.length === 0) return;
    if (confirm('Deseja realmente limpar todos os itens do carrinho?')) {
      this.carrinho = [];
      this.desconto = 0;
      this.clienteSelecionado = null;
      this.renderCarrinho();
      window.app.mostrarToast('Carrinho limpo', 'info');
    }
  },

  calcularTotais() {
    const subtotal = this.carrinho.reduce((acc, item) => acc + item.subtotal, 0);
    const custoTotal = this.carrinho.reduce((acc, item) => acc + (item.precoCusto * item.qtd), 0);

    let descontoReal = 0;
    if (this.tipoDesconto === 'VALOR') {
      descontoReal = Math.min(subtotal, Math.max(0, this.desconto));
    } else {
      descontoReal = Math.min(subtotal, (subtotal * (this.desconto / 100)));
    }

    const total = Math.max(0, subtotal - descontoReal);
    const lucro = Math.max(0, total - custoTotal);

    return { subtotal, descontoReal, total, custoTotal, lucro };
  },

  renderCarrinho() {
    const container = document.getElementById('pdv-carrinho-itens');
    const badgeCount = document.getElementById('pdv-carrinho-badge');
    const elSubtotal = document.getElementById('pdv-subtotal');
    const elDesconto = document.getElementById('pdv-desconto-valor');
    const elTotal = document.getElementById('pdv-total');
    const btnFinalizar = document.getElementById('pdv-btn-finalizar');

    if (!container) return;

    if (badgeCount) badgeCount.innerText = this.carrinho.reduce((acc, i) => acc + i.qtd, 0);

    const { subtotal, descontoReal, total } = this.calcularTotais();

    if (elSubtotal) elSubtotal.innerText = window.app.formatarMoeda(subtotal);
    if (elDesconto) elDesconto.innerText = `- ${window.app.formatarMoeda(descontoReal)}`;
    if (elTotal) elTotal.innerText = window.app.formatarMoeda(total);

    if (btnFinalizar) {
      btnFinalizar.disabled = this.carrinho.length === 0;
    }

    if (this.carrinho.length === 0) {
      container.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center text-slate-400 py-16">
          <div class="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-3 text-slate-300">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
          </div>
          <p class="font-medium text-slate-600">Caixa Livre</p>
          <p class="text-xs text-slate-400">Pressione F2 ou selecione produtos à esquerda</p>
        </div>
      `;
      return;
    }

    container.innerHTML = this.carrinho.map((item, idx) => `
      <div class="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-3 shadow-sm">
        <div class="flex-1 min-w-0">
          <h5 class="text-xs font-bold text-slate-800 truncate">${item.nome}</h5>
          <span class="text-[11px] text-slate-500">${window.app.formatarMoeda(item.precoUnit)} cada</span>
        </div>
        
        <div class="flex items-center gap-1.5">
          <button onclick="PDV.alterarQtdItem(${idx}, ${item.qtd - 1})" class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold">-</button>
          <input type="number" value="${item.qtd}" min="1" onchange="PDV.alterarQtdItem(${idx}, this.value)" 
                 class="w-10 text-center font-bold text-xs bg-slate-50 border border-slate-200 rounded py-0.5">
          <button onclick="PDV.alterarQtdItem(${idx}, ${item.qtd + 1})" class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold">+</button>
        </div>

        <div class="text-right min-w-[70px]">
          <div class="text-xs font-extrabold text-slate-900">${window.app.formatarMoeda(item.subtotal)}</div>
          <button onclick="PDV.removerItem(${idx})" class="text-[10px] text-red-500 hover:text-red-700 font-medium">Remover</button>
        </div>
      </div>
    `).join('');
  },

  aplicarDesconto() {
    const valor = prompt("Informe o valor do desconto em Reais (R$):", this.desconto || "0");
    if (valor !== null) {
      const num = parseFloat(valor.replace(',', '.'));
      if (!isNaN(num) && num >= 0) {
        this.desconto = num;
        this.tipoDesconto = 'VALOR';
        this.renderCarrinho();
        window.app.mostrarToast(`Desconto de ${window.app.formatarMoeda(num)} aplicado!`, 'success');
      } else {
        window.app.mostrarToast("Valor de desconto inválido", "error");
      }
    }
  },

  carregarSelectClientes() {
    const select = document.getElementById('pdv-cliente-select');
    if (!select) return;
    const clientes = window.db.getClientes();
    select.innerHTML = `
      <option value="">Consumidor Final (Sem identificação)</option>
      ${clientes.map(c => `<option value="${c.id}">${c.nome} (${c.telefone || 'S/ Tel'})</option>`).join('')}
    `;
    select.addEventListener('change', (e) => {
      this.clienteSelecionado = e.target.value ? window.db.getClienteById(e.target.value) : null;
    });
  },

  // --- CHECKOUT & MODAL DE PAGAMENTO ---
  abrirModalPagamento() {
    if (this.carrinho.length === 0) return;
    const { total } = this.calcularTotais();
    this.valorRecebido = total;
    this.formaPagamento = 'DINHEIRO';
    this.parcelas = 1;

    document.getElementById('checkout-total-exibicao').innerText = window.app.formatarMoeda(total);
    const inputValorRecebido = document.getElementById('checkout-valor-recebido');
    if (inputValorRecebido) {
      inputValorRecebido.value = total.toFixed(2);
    }

    this.selecionarFormaPagamento('DINHEIRO');
    this.calcularTroco();

    window.app.abrirModal('modal-checkout');
  },

  selecionarFormaPagamento(forma) {
    this.formaPagamento = forma;
    document.querySelectorAll('.btn-forma-pag').forEach(btn => {
      if (btn.dataset.forma === forma) {
        btn.classList.add('border-blue-600', 'bg-blue-50', 'text-blue-700');
        btn.classList.remove('border-slate-200', 'bg-white', 'text-slate-700');
      } else {
        btn.classList.remove('border-blue-600', 'bg-blue-50', 'text-blue-700');
        btn.classList.add('border-slate-200', 'bg-white', 'text-slate-700');
      }
    });

    const secDinheiro = document.getElementById('checkout-sec-dinheiro');
    const secCartao = document.getElementById('checkout-sec-cartao');
    const secPix = document.getElementById('checkout-sec-pix');

    if (secDinheiro) secDinheiro.style.display = (forma === 'DINHEIRO') ? 'block' : 'none';
    if (secCartao) secCartao.style.display = (forma === 'CARTAO_CREDITO') ? 'block' : 'none';
    if (secPix) secPix.style.display = (forma === 'PIX') ? 'block' : 'none';

    if (forma === 'PIX') {
      this.gerarPixVisual();
    }
  },

  calcularTroco() {
    const { total } = this.calcularTotais();
    const inputRecebido = document.getElementById('checkout-valor-recebido');
    const recebido = parseFloat(inputRecebido?.value || 0);
    this.valorRecebido = recebido;

    const troco = Math.max(0, recebido - total);
    const elTroco = document.getElementById('checkout-troco-exibicao');
    if (elTroco) {
      elTroco.innerText = window.app.formatarMoeda(troco);
      if (recebido < total && this.formaPagamento === 'DINHEIRO') {
        elTroco.classList.add('text-red-500');
      } else {
        elTroco.classList.remove('text-red-500');
      }
    }
  },

  gerarPixVisual() {
    const config = window.db.getConfig();
    const chaveEl = document.getElementById('checkout-pix-chave');
    if (chaveEl) {
      chaveEl.innerText = config.chavePix || "Não configurada nas configurações";
    }
    const { total } = this.calcularTotais();
    const copiaCola = `00020126580014BR.GOV.BCB.PIX0114${config.chavePix || '00000000000'}520400005303986540${total.toFixed(2)}5802BR5915${config.nomeLoja.slice(0, 15)}6009SAO PAULO62070503***6304`;
    const inputCopiaCola = document.getElementById('checkout-pix-copiacola');
    if (inputCopiaCola) {
      inputCopiaCola.value = copiaCola;
    }
  },

  copiarPixCopiaCola() {
    const input = document.getElementById('checkout-pix-copiacola');
    if (input) {
      input.select();
      navigator.clipboard.writeText(input.value);
      window.app.mostrarToast('Código PIX Copia-e-Cola copiado!', 'success');
    }
  },

  confirmarVenda() {
    const { subtotal, descontoReal, total, custoTotal, lucro } = this.calcularTotais();

    if (this.formaPagamento === 'DINHEIRO' && this.valorRecebido < total) {
      window.app.mostrarToast(`Valor recebido é menor que o total (${window.app.formatarMoeda(total)})`, 'error');
      return;
    }

    const troco = (this.formaPagamento === 'DINHEIRO') ? Math.max(0, this.valorRecebido - total) : 0;
    const parcelas = (this.formaPagamento === 'CARTAO_CREDITO') ? parseInt(document.getElementById('checkout-parcelas')?.value || 1) : 1;

    const novaVenda = window.db.registrarVenda({
      clienteId: this.clienteSelecionado ? this.clienteSelecionado.id : null,
      clienteNome: this.clienteSelecionado ? this.clienteSelecionado.nome : "Consumidor Final",
      itens: JSON.parse(JSON.stringify(this.carrinho)),
      subtotal,
      desconto: descontoReal,
      total,
      custoTotal,
      lucro,
      formaPagamento: this.formaPagamento,
      parcelas,
      valorRecebido: this.valorRecebido || total,
      troco
    });

    window.app.fecharModal('modal-checkout');
    window.app.mostrarToast(`Venda ${novaVenda.id} registrada com sucesso!`, 'success');

    // Limpa carrinho
    this.carrinho = [];
    this.desconto = 0;
    this.clienteSelecionado = null;
    const selectCli = document.getElementById('pdv-cliente-select');
    if (selectCli) selectCli.value = '';
    this.renderCarrinho();
    this.renderProdutosGrade();

    // Abre comprovante / cupom fiscal térmico
    this.exibirComprovante(novaVenda);
  },

  ultimaVendaExibida: null,

  exibirComprovante(venda) {
    this.ultimaVendaExibida = venda;
    const config = window.db.getConfig();
    const container = document.getElementById('thermal-receipt-container');
    if (!container) return;

    const dataFormatada = new Date(venda.data).toLocaleString('pt-BR');
    const itensHTML = venda.itens.map(item => `
      <div style="display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 3px;">
        <span style="flex: 1;">${item.qtd}x ${item.nome.slice(0, 22)}</span>
        <span>${window.app.formatarMoeda(item.subtotal)}</span>
      </div>
    `).join('');

    const formaFormatada = {
      'DINHEIRO': 'Dinheiro',
      'PIX': 'PIX',
      'CARTAO_CREDITO': `Cartão de Crédito (${venda.parcelas || 1}x)`,
      'CARTAO_DEBITO': 'Cartão de Débito'
    }[venda.formaPagamento] || venda.formaPagamento;

    container.innerHTML = `
      <div class="thermal-receipt">
        <div style="text-align: center; margin-bottom: 8px;">
          <h3 style="font-size: 15px; font-weight: bold; margin: 0;">${config.nomeLoja.toUpperCase()}</h3>
          <div style="font-size: 10px; color: #4b5563;">CNPJ: ${config.cnpj}</div>
          <div style="font-size: 10px; color: #4b5563;">${config.endereco}</div>
          <div style="font-size: 10px; color: #4b5563;">Tel: ${config.telefone}</div>
        </div>

        <div class="dashed-line"></div>
        <div style="text-align: center; font-weight: bold; font-size: 11px;">CUPOM NÃO FISCAL</div>
        <div style="display: flex; justify-content: space-between; font-size: 10px; color: #4b5563;">
          <span>Pedido: #${venda.id}</span>
          <span>${dataFormatada}</span>
        </div>
        <div style="font-size: 10px; color: #4b5563;">Cliente: ${venda.clienteNome}</div>
        <div class="dashed-line"></div>

        <div style="font-weight: bold; font-size: 10px; margin-bottom: 4px; display: flex; justify-content: space-between;">
          <span>QTD/ITEM</span>
          <span>VALOR</span>
        </div>
        ${itensHTML}

        <div class="dashed-line"></div>
        <div style="display: flex; justify-content: space-between; font-size: 11px;">
          <span>Subtotal:</span>
          <span>${window.app.formatarMoeda(venda.subtotal)}</span>
        </div>
        ${venda.desconto > 0 ? `
          <div style="display: flex; justify-content: space-between; font-size: 11px; color: #dc2626;">
            <span>Desconto:</span>
            <span>- ${window.app.formatarMoeda(venda.desconto)}</span>
          </div>
        ` : ''}
        <div class="double-line"></div>
        <div style="display: flex; justify-content: space-between; font-size: 14px; font-weight: bold;">
          <span>TOTAL:</span>
          <span>${window.app.formatarMoeda(venda.total)}</span>
        </div>
        <div class="dashed-line"></div>

        <div style="font-size: 11px;">
          <div style="display: flex; justify-content: space-between;">
            <span>Forma de Pagto:</span>
            <span style="font-weight: bold;">${formaFormatada}</span>
          </div>
          ${venda.formaPagamento === 'DINHEIRO' ? `
            <div style="display: flex; justify-content: space-between;">
              <span>Valor Recebido:</span>
              <span>${window.app.formatarMoeda(venda.valorRecebido)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-weight: bold;">
              <span>Troco:</span>
              <span>${window.app.formatarMoeda(venda.troco)}</span>
            </div>
          ` : ''}
        </div>

        <div class="dashed-line"></div>
        <div style="text-align: center; font-size: 10px; color: #4b5563; margin-top: 6px;">
          ${config.mensagemCupom}
        </div>
      </div>
    `;

    window.app.abrirModal('modal-comprovante');
  },

  imprimirComprovante() {
    window.print();
  },

  async imprimirComprovanteCSharp() {
    const venda = this.ultimaVendaExibida;
    if (!venda) return;
    if (!window.location.protocol.startsWith('http')) {
      window.app.mostrarToast('Inicie o sistema via LojistaPRO.bat ou LojistaPRO.exe para imprimir via C#.', 'warning');
      return;
    }

    const config = window.db.getConfig();
    const dataFormatada = new Date(venda.data).toLocaleString('pt-BR');
    const linhas = [
      '========================================',
      (config.nomeLoja || 'LOJISTAPRO').toUpperCase(),
      `CNPJ: ${config.cnpj || '-'}`,
      config.endereco || '',
      `Tel: ${config.telefone || '-'}`,
      '----------------------------------------',
      'CUPOM NAO FISCAL',
      `Pedido: #${venda.id}`,
      `Data: ${dataFormatada}`,
      `Cliente: ${venda.clienteNome || 'Consumidor Final'}`,
      '----------------------------------------',
      'QTD  ITEM                       SUBTOTAL'
    ];

    (venda.itens || []).forEach(item => {
      const nome = item.nome.slice(0, 22).padEnd(22, ' ');
      const qtd = `${item.qtd}x`.padEnd(4, ' ');
      const sub = window.app.formatarMoeda(item.subtotal).padStart(12, ' ');
      linhas.push(`${qtd} ${nome} ${sub}`);
    });

    linhas.push('----------------------------------------');
    linhas.push(`Subtotal: ${window.app.formatarMoeda(venda.subtotal)}`);
    if (venda.desconto > 0) {
      linhas.push(`Desconto: -${window.app.formatarMoeda(venda.desconto)}`);
    }
    linhas.push(`TOTAL:    ${window.app.formatarMoeda(venda.total)}`);
    linhas.push(`Pagamento: ${venda.formaPagamento}`);
    if (venda.formaPagamento === 'DINHEIRO') {
      linhas.push(`Recebido: ${window.app.formatarMoeda(venda.valorRecebido)}`);
      linhas.push(`Troco:    ${window.app.formatarMoeda(venda.troco)}`);
    }
    linhas.push('----------------------------------------');
    if (config.mensagemCupom) linhas.push(config.mensagemCupom);
    linhas.push('========================================');

    try {
      const res = await fetch('/api/csharp/imprimir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          texto: linhas.join('\n'),
          impressora: config.impressoraPadrao || ''
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erro ao enviar para impressora via C#');
      }
      window.app.mostrarToast(`Cupom enviado via C# para: ${data.impressora}`, 'success');
    } catch (err) {
      window.app.mostrarToast(err.message, 'error');
    }
  }
};
