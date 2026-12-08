/**
 * produtos.js - Gestão de Produtos, Estoque e Categorias
 */

const Produtos = {
  filtroAtual: '',
  categoriaFiltro: 'Todas',
  editandoId: null,

  init() {
    this.carregarSelectCategorias();
    this.renderLista();
    this.bindEvents();
  },

  bindEvents() {
    const inputBusca = document.getElementById('prod-busca');
    if (inputBusca) {
      inputBusca.addEventListener('input', (e) => {
        this.filtroAtual = e.target.value;
        this.renderLista();
      });
    }

    const selectCat = document.getElementById('prod-categoria-filtro');
    if (selectCat) {
      selectCat.addEventListener('change', (e) => {
        this.categoriaFiltro = e.target.value;
        this.renderLista();
      });
    }

    // Cálculo dinâmico de margem de lucro no formulário
    const inputCusto = document.getElementById('form-prod-custo');
    const inputVenda = document.getElementById('form-prod-venda');
    if (inputCusto && inputVenda) {
      const calcMargem = () => {
        const custo = parseFloat(inputCusto.value) || 0;
        const venda = parseFloat(inputVenda.value) || 0;
        const badgeMargem = document.getElementById('form-prod-margem-badge');
        if (badgeMargem) {
          if (venda > 0) {
            const margem = ((venda - custo) / venda) * 100;
            const lucroR = venda - custo;
            badgeMargem.innerText = `Margem: ${margem.toFixed(1)}% (Lucro: ${window.app.formatarMoeda(lucroR)})`;
            badgeMargem.className = margem >= 30 ? "text-xs font-semibold text-emerald-600" : "text-xs font-semibold text-amber-600";
          } else {
            badgeMargem.innerText = "Informe custo e venda";
            badgeMargem.className = "text-xs text-slate-400";
          }
        }
      };
      inputCusto.addEventListener('input', calcMargem);
      inputVenda.addEventListener('input', calcMargem);
    }
  },

  carregarSelectCategorias() {
    const selects = ['prod-categoria-filtro', 'form-prod-categoria'];
    const cats = window.db.data.categorias || [];

    selects.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (id === 'prod-categoria-filtro') {
        el.innerHTML = `<option value="Todas">Todas as Categorias</option>` +
          cats.map(c => `<option value="${c}">${c}</option>`).join('');
      } else {
        el.innerHTML = cats.map(c => `<option value="${c}">${c}</option>`).join('');
      }
    });
  },

  renderLista() {
    const tbody = document.getElementById('produtos-tabela-corpo');
    if (!tbody) return;

    let lista = window.db.getProdutos(this.filtroAtual);
    if (this.categoriaFiltro && this.categoriaFiltro !== 'Todas') {
      lista = lista.filter(p => p.categoria === this.categoriaFiltro);
    }

    const badgeTotal = document.getElementById('prod-total-badge');
    if (badgeTotal) badgeTotal.innerText = `${lista.length} produto(s)`;

    if (lista.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="py-12 text-center text-slate-400">
            Nenhum produto cadastrado ou encontrado com os filtros atuais.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = lista.map(p => {
      const semEstoque = (p.estoque || 0) <= 0;
      const estoqueBaixo = !semEstoque && (p.estoque <= (p.estoqueMinimo || 5));
      const statusBadge = semEstoque
        ? `<span class="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-700">Esgotado</span>`
        : estoqueBaixo
          ? `<span class="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800">Baixo (${p.estoque})</span>`
          : `<span class="px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">${p.estoque} un</span>`;

      const margem = p.precoVenda > 0 ? (((p.precoVenda - p.precoCusto) / p.precoVenda) * 100).toFixed(0) : 0;

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-3 px-4 font-mono text-xs text-slate-500 font-semibold">${p.codigo}</td>
          <td class="py-3 px-4 font-medium text-slate-900 text-sm">
            ${p.nome}
            <span class="block text-xs text-slate-400 font-normal">${p.categoria}</span>
          </td>
          <td class="py-3 px-4 text-xs text-slate-600">${window.app.formatarMoeda(p.precoCusto)}</td>
          <td class="py-3 px-4 font-bold text-slate-900 text-sm">
            ${window.app.formatarMoeda(p.precoVenda)}
            <span class="block text-[10px] text-emerald-600 font-medium">+${margem}% margem</span>
          </td>
          <td class="py-3 px-4">${statusBadge}</td>
          <td class="py-3 px-4 text-center">
            <button onclick="Produtos.abrirAjusteEstoque('${p.id}')" 
                    title="Ajustar estoque rapidamente"
                    class="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded font-medium transition">
              +/- Ajustar
            </button>
          </td>
          <td class="py-3 px-4 text-right space-x-1">
            <button onclick="Produtos.abrirModalEditar('${p.id}')" 
                    class="p-1.5 rounded hover:bg-blue-50 text-blue-600 transition" title="Editar">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
            </button>
            <button onclick="Produtos.excluir('${p.id}')" 
                    class="p-1.5 rounded hover:bg-red-50 text-red-600 transition" title="Excluir">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </td>
        </tr>
      `;
    }).join('');
  },

  abrirModalNovo() {
    this.editandoId = null;
    document.getElementById('modal-produto-titulo').innerText = 'Cadastrar Novo Produto';
    document.getElementById('form-produto').reset();
    document.getElementById('form-prod-codigo').value = Math.floor(10000000 + Math.random() * 90000000).toString();
    document.getElementById('form-prod-margem-badge').innerText = '';
    window.app.abrirModal('modal-produto');
  },

  abrirModalEditar(id) {
    const prod = window.db.getProdutoById(id);
    if (!prod) return;

    this.editandoId = id;
    document.getElementById('modal-produto-titulo').innerText = 'Editar Produto';
    document.getElementById('form-prod-codigo').value = prod.codigo;
    document.getElementById('form-prod-nome').value = prod.nome;
    document.getElementById('form-prod-categoria').value = prod.categoria || 'Roupas';
    document.getElementById('form-prod-custo').value = prod.precoCusto;
    document.getElementById('form-prod-venda').value = prod.precoVenda;
    document.getElementById('form-prod-estoque').value = prod.estoque;
    document.getElementById('form-prod-minimo').value = prod.estoqueMinimo || 5;
    document.getElementById('form-prod-unidade').value = prod.unidade || 'UN';

    // Dispara cálculo de margem
    document.getElementById('form-prod-venda').dispatchEvent(new Event('input'));

    window.app.abrirModal('modal-produto');
  },

  salvarFormulario(e) {
    e.preventDefault();
    const codigo = document.getElementById('form-prod-codigo').value.trim();
    const nome = document.getElementById('form-prod-nome').value.trim();
    const categoria = document.getElementById('form-prod-categoria').value;
    const precoCusto = parseFloat(document.getElementById('form-prod-custo').value) || 0;
    const precoVenda = parseFloat(document.getElementById('form-prod-venda').value) || 0;
    const estoque = parseInt(document.getElementById('form-prod-estoque').value) || 0;
    const estoqueMinimo = parseInt(document.getElementById('form-prod-minimo').value) || 0;
    const unidade = document.getElementById('form-prod-unidade').value || 'UN';

    if (!nome) {
      window.app.mostrarToast('O nome do produto é obrigatório', 'error');
      return;
    }

    if (precoVenda <= 0) {
      window.app.mostrarToast('O preço de venda deve ser maior que zero', 'error');
      return;
    }

    window.db.salvarProduto({
      id: this.editandoId,
      codigo,
      nome,
      categoria,
      precoCusto,
      precoVenda,
      estoque,
      estoqueMinimo,
      unidade,
      ativo: true
    });

    window.app.fecharModal('modal-produto');
    window.app.mostrarToast(this.editandoId ? 'Produto atualizado com sucesso!' : 'Produto cadastrado com sucesso!', 'success');
    this.renderLista();
    PDV.renderProdutosGrade();
    Dashboard.render();
  },

  gerarCodigoBarrasAleatorio() {
    const input = document.getElementById('form-prod-codigo');
    if (input) {
      input.value = Math.floor(10000000 + Math.random() * 90000000).toString();
      window.app.mostrarToast('Novo código gerado!', 'info');
    }
  },

  excluir(id) {
    const prod = window.db.getProdutoById(id);
    if (!prod) return;
    if (confirm(`Tem certeza que deseja excluir o produto "${prod.nome}"?`)) {
      window.db.removerProduto(id);
      window.app.mostrarToast('Produto removido', 'info');
      this.renderLista();
      PDV.renderProdutosGrade();
      Dashboard.render();
    }
  },

  // Ajuste rápido de estoque
  abrirAjusteEstoque(id) {
    const prod = window.db.getProdutoById(id);
    if (!prod) return;

    const deltaStr = prompt(
      `Ajuste de Estoque para: ${prod.nome}\nEstoque Atual: ${prod.estoque} ${prod.unidade || 'UN'}\n\nDigite a quantidade a ADICIONAR (ex: 10) ou SUBTRAIR (ex: -5):`,
      "0"
    );
    if (deltaStr !== null) {
      const delta = parseInt(deltaStr);
      if (!isNaN(delta) && delta !== 0) {
        const motivo = prompt("Motivo do ajuste (ex: Reposição, Quebra, Inventário):", delta > 0 ? "Reposição de Estoque" : "Ajuste de Inventário");
        window.db.ajustarEstoque(id, delta, motivo || "Ajuste Manual");
        window.app.mostrarToast(`Estoque de "${prod.nome}" ajustado para ${prod.estoque} un`, 'success');
        this.renderLista();
        PDV.renderProdutosGrade();
        Dashboard.render();
      }
    }
  }
};
