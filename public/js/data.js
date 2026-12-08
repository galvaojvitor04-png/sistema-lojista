/**
 * data.js - Camada de Dados, Persistência e Sincronização do LojistaPro
 */

const STORAGE_KEY = 'lojistapro_database_v1';

// Dados de demonstração realistas para inicialização imediata
const INITIAL_DATA = {
  config: {
    nomeLoja: "Moda & Estilo Boutique",
    cnpj: "12.345.678/0001-99",
    telefone: "(11) 98765-4321",
    endereco: "Av. Paulista, 1500 - Sala 42, São Paulo - SP",
    chavePix: "contato@lojistapro.com.br",
    tipoPix: "EMAIL",
    mensagemCupom: "Obrigado pela preferência! Trocas em até 30 dias com esta nota.",
    moeda: "BRL"
  },
  categorias: [
    "Roupas",
    "Calçados",
    "Acessórios",
    "Eletrônicos",
    "Cosméticos"
  ],
  produtos: [
    {
      id: "prod-1",
      codigo: "78910001",
      nome: "Camiseta Algodão Egípcio Slim",
      categoria: "Roupas",
      precoCusto: 28.00,
      precoVenda: 79.90,
      estoque: 24,
      estoqueMinimo: 5,
      unidade: "UN",
      ativo: true
    },
    {
      id: "prod-2",
      codigo: "78910002",
      nome: "Calça Jeans Masculina Slim Fit",
      categoria: "Roupas",
      precoCusto: 65.00,
      precoVenda: 169.90,
      estoque: 14,
      estoqueMinimo: 5,
      unidade: "UN",
      ativo: true
    },
    {
      id: "prod-3",
      codigo: "78910003",
      nome: "Vestido Midi Floral Primavera",
      categoria: "Roupas",
      precoCusto: 48.00,
      precoVenda: 139.90,
      estoque: 3, // Estoque baixo!
      estoqueMinimo: 5,
      unidade: "UN",
      ativo: true
    },
    {
      id: "prod-4",
      codigo: "78910004",
      nome: "Tênis Casual Branco Urban",
      categoria: "Calçados",
      precoCusto: 85.00,
      precoVenda: 219.90,
      estoque: 8,
      estoqueMinimo: 4,
      unidade: "PAR",
      ativo: true
    },
    {
      id: "prod-5",
      codigo: "78910005",
      nome: "Sandália Rasteira Confort Couro",
      categoria: "Calçados",
      precoCusto: 35.00,
      precoVenda: 89.90,
      estoque: 12,
      estoqueMinimo: 3,
      unidade: "PAR",
      ativo: true
    },
    {
      id: "prod-6",
      codigo: "78910006",
      nome: "Cinto de Couro Legítimo Fivela Prata",
      categoria: "Acessórios",
      precoCusto: 19.50,
      precoVenda: 59.90,
      estoque: 18,
      estoqueMinimo: 5,
      unidade: "UN",
      ativo: true
    },
    {
      id: "prod-7",
      codigo: "78910007",
      nome: "Bolsa Feminina Transversal Casual",
      categoria: "Acessórios",
      precoCusto: 55.00,
      precoVenda: 149.00,
      estoque: 2, // Estoque crítico!
      estoqueMinimo: 4,
      unidade: "UN",
      ativo: true
    },
    {
      id: "prod-8",
      codigo: "78910008",
      nome: "Fone de Ouvido Bluetooth TWS Pro",
      categoria: "Eletrônicos",
      precoCusto: 42.00,
      precoVenda: 119.90,
      estoque: 16,
      estoqueMinimo: 5,
      unidade: "UN",
      ativo: true
    },
    {
      id: "prod-9",
      codigo: "78910009",
      nome: "Smartwatch Fitness Tracker IP68",
      categoria: "Eletrônicos",
      precoCusto: 89.00,
      precoVenda: 239.00,
      estoque: 5,
      estoqueMinimo: 5,
      unidade: "UN",
      ativo: true
    },
    {
      id: "prod-10",
      codigo: "78910010",
      nome: "Perfume Eau de Parfum Floral 100ml",
      categoria: "Cosméticos",
      precoCusto: 60.00,
      precoVenda: 159.90,
      estoque: 9,
      estoqueMinimo: 3,
      unidade: "UN",
      ativo: true
    }
  ],
  clientes: [
    {
      id: "cli-1",
      nome: "Mariana Silva Ribeiro",
      cpf: "234.567.890-12",
      telefone: "11998877665",
      email: "mariana.silva@email.com",
      cidade: "São Paulo - SP",
      totalGasto: 489.70,
      compras: 3,
      cadastradoEm: "2026-10-15T14:20:00.000Z"
    },
    {
      id: "cli-2",
      nome: "Carlos Eduardo Santos",
      cpf: "345.678.901-23",
      telefone: "11987654321",
      email: "carlos.santos@email.com",
      cidade: "Guarulhos - SP",
      totalGasto: 389.80,
      compras: 2,
      cadastradoEm: "2026-11-01T10:10:00.000Z"
    },
    {
      id: "cli-3",
      nome: "Beatriz Almeida Oliveira",
      cpf: "456.789.012-34",
      telefone: "11976543210",
      email: "beatriz.oliveira@email.com",
      cidade: "Campinas - SP",
      totalGasto: 719.70,
      compras: 4,
      cadastradoEm: "2026-11-10T16:45:00.000Z"
    }
  ],
  vendas: [
    {
      id: "VENDA-1001",
      data: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      clienteId: "cli-1",
      clienteNome: "Mariana Silva Ribeiro",
      itens: [
        { id: "prod-1", nome: "Camiseta Algodão Egípcio Slim", precoUnit: 79.90, precoCusto: 28.00, qtd: 2, subtotal: 159.80 },
        { id: "prod-6", nome: "Cinto de Couro Legítimo Fivela Prata", precoUnit: 59.90, precoCusto: 19.50, qtd: 1, subtotal: 59.90 }
      ],
      subtotal: 219.70,
      desconto: 10.00,
      total: 209.70,
      custoTotal: 75.50,
      lucro: 134.20,
      formaPagamento: "PIX",
      valorRecebido: 209.70,
      troco: 0.00,
      status: "CONCLUIDA"
    },
    {
      id: "VENDA-1002",
      data: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      clienteId: "cli-2",
      clienteNome: "Carlos Eduardo Santos",
      itens: [
        { id: "prod-4", nome: "Tênis Casual Branco Urban", precoUnit: 219.90, precoCusto: 85.00, qtd: 1, subtotal: 219.90 },
        { id: "prod-2", nome: "Calça Jeans Masculina Slim Fit", precoUnit: 169.90, precoCusto: 65.00, qtd: 1, subtotal: 169.90 }
      ],
      subtotal: 389.80,
      desconto: 0.00,
      total: 389.80,
      custoTotal: 150.00,
      lucro: 239.80,
      formaPagamento: "CARTAO_CREDITO",
      parcelas: 3,
      valorRecebido: 389.80,
      troco: 0.00,
      status: "CONCLUIDA"
    },
    {
      id: "VENDA-1003",
      data: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      clienteId: null,
      clienteNome: "Consumidor Final",
      itens: [
        { id: "prod-8", nome: "Fone de Ouvido Bluetooth TWS Pro", precoUnit: 119.90, precoCusto: 42.00, qtd: 1, subtotal: 119.90 }
      ],
      subtotal: 119.90,
      desconto: 0.00,
      total: 119.90,
      custoTotal: 42.00,
      lucro: 77.90,
      formaPagamento: "CARTAO_DEBITO",
      valorRecebido: 119.90,
      troco: 0.00,
      status: "CONCLUIDA"
    },
    {
      id: "VENDA-1004",
      data: new Date().toISOString(),
      clienteId: "cli-3",
      clienteNome: "Beatriz Almeida Oliveira",
      itens: [
        { id: "prod-3", nome: "Vestido Midi Floral Primavera", precoUnit: 139.90, precoCusto: 48.00, qtd: 1, subtotal: 139.90 },
        { id: "prod-10", nome: "Perfume Eau de Parfum Floral 100ml", precoUnit: 159.90, precoCusto: 60.00, qtd: 1, subtotal: 159.90 }
      ],
      subtotal: 299.80,
      desconto: 15.00,
      total: 284.80,
      custoTotal: 108.00,
      lucro: 176.80,
      formaPagamento: "DINHEIRO",
      valorRecebido: 300.00,
      troco: 15.20,
      status: "CONCLUIDA"
    }
  ],
  ajustesEstoque: [
    {
      id: "aj-1",
      data: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      produtoId: "prod-1",
      produtoNome: "Camiseta Algodão Egípcio Slim",
      tipo: "ENTRADA",
      quantidade: 10,
      motivo: "Reposição de estoque fornecedor"
    }
  ]
};

class DBManager {
  constructor() {
    this.data = null;
    this.init();
  }

  init() {
    try {
      const local = localStorage.getItem(STORAGE_KEY);
      if (local) {
        this.data = JSON.parse(local);
      } else {
        this.data = JSON.parse(JSON.stringify(INITIAL_DATA));
        this.save();
      }
    } catch (e) {
      console.warn("Erro ao ler localStorage, utilizando dados padrão:", e);
      this.data = JSON.parse(JSON.stringify(INITIAL_DATA));
    }

    // Tenta sincronizar com o backend se disponível
    this.syncWithBackend();
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.error("Erro ao salvar no localStorage:", e);
    }

    // Tenta persistir no servidor Node se estiver rodando
    if (window.location.protocol.startsWith('http')) {
      fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.data)
      }).catch(() => {
        // Modo offline / sem servidor - continua funcionando via localStorage
      });
    }
  }

  async syncWithBackend() {
    if (!window.location.protocol.startsWith('http')) return;
    try {
      const res = await fetch('/api/db');
      if (res.ok) {
        const serverData = await res.json();
        if (serverData && serverData.produtos) {
          this.data = serverData;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
          if (window.app && window.app.refreshCurrentTab) {
            window.app.refreshCurrentTab();
          }
        }
      }
    } catch (err) {
      // Ignora erro de conexão com backend
    }
  }

  // --- MÉTODOS DE PRODUTOS ---
  getProdutos(filtro = '') {
    const list = this.data.produtos || [];
    if (!filtro) return list;
    const term = filtro.toLowerCase().trim();
    return list.filter(p =>
      p.nome.toLowerCase().includes(term) ||
      p.codigo.toLowerCase().includes(term) ||
      (p.categoria && p.categoria.toLowerCase().includes(term))
    );
  }

  getProdutoById(id) {
    return (this.data.produtos || []).find(p => p.id === id);
  }

  getProdutoByCodigo(codigo) {
    return (this.data.produtos || []).find(p => p.codigo.trim() === codigo.trim());
  }

  salvarProduto(produto) {
    if (!this.data.produtos) this.data.produtos = [];
    if (produto.id) {
      const index = this.data.produtos.findIndex(p => p.id === produto.id);
      if (index !== -1) {
        this.data.produtos[index] = { ...this.data.produtos[index], ...produto };
      }
    } else {
      produto.id = 'prod-' + Date.now();
      if (!produto.codigo) {
        produto.codigo = Math.floor(10000000 + Math.random() * 90000000).toString();
      }
      this.data.produtos.unshift(produto);
    }
    this.save();
    return produto;
  }

  removerProduto(id) {
    this.data.produtos = (this.data.produtos || []).filter(p => p.id !== id);
    this.save();
  }

  ajustarEstoque(produtoId, delta, motivo = "Ajuste Manual") {
    const prod = this.getProdutoById(produtoId);
    if (!prod) return false;
    prod.estoque = Math.max(0, (prod.estoque || 0) + delta);

    if (!this.data.ajustesEstoque) this.data.ajustesEstoque = [];
    this.data.ajustesEstoque.unshift({
      id: 'aj-' + Date.now(),
      data: new Date().toISOString(),
      produtoId: prod.id,
      produtoNome: prod.nome,
      tipo: delta >= 0 ? 'ENTRADA' : 'SAIDA',
      quantidade: Math.abs(delta),
      motivo: motivo
    });

    this.save();
    return true;
  }

  // --- MÉTODOS DE CLIENTES ---
  getClientes(filtro = '') {
    const list = this.data.clientes || [];
    if (!filtro) return list;
    const term = filtro.toLowerCase().trim();
    return list.filter(c =>
      c.nome.toLowerCase().includes(term) ||
      (c.cpf && c.cpf.includes(term)) ||
      (c.telefone && c.telefone.includes(term))
    );
  }

  getClienteById(id) {
    return (this.data.clientes || []).find(c => c.id === id);
  }

  salvarCliente(cliente) {
    if (!this.data.clientes) this.data.clientes = [];
    if (cliente.id) {
      const index = this.data.clientes.findIndex(c => c.id === cliente.id);
      if (index !== -1) {
        this.data.clientes[index] = { ...this.data.clientes[index], ...cliente };
      }
    } else {
      cliente.id = 'cli-' + Date.now();
      cliente.totalGasto = 0;
      cliente.compras = 0;
      cliente.cadastradoEm = new Date().toISOString();
      this.data.clientes.unshift(cliente);
    }
    this.save();
    return cliente;
  }

  removerCliente(id) {
    this.data.clientes = (this.data.clientes || []).filter(c => c.id !== id);
    this.save();
  }

  // --- MÉTODOS DE VENDAS ---
  getVendas() {
    return this.data.vendas || [];
  }

  getVendaById(id) {
    return (this.data.vendas || []).find(v => v.id === id);
  }

  registrarVenda(vendaData) {
    if (!this.data.vendas) this.data.vendas = [];

    const vendaId = 'VENDA-' + (1000 + this.data.vendas.length + 1);
    const novaVenda = {
      id: vendaId,
      data: new Date().toISOString(),
      ...vendaData,
      status: 'CONCLUIDA'
    };

    // Baixa de estoque automática
    novaVenda.itens.forEach(item => {
      const prod = this.getProdutoById(item.id);
      if (prod) {
        prod.estoque = Math.max(0, (prod.estoque || 0) - item.qtd);
      }
    });

    // Atualiza histórico do cliente se houver
    if (novaVenda.clienteId) {
      const cliente = this.getClienteById(novaVenda.clienteId);
      if (cliente) {
        cliente.totalGasto = (cliente.totalGasto || 0) + novaVenda.total;
        cliente.compras = (cliente.compras || 0) + 1;
        cliente.ultimaCompra = novaVenda.data;
      }
    }

    this.data.vendas.unshift(novaVenda);
    this.save();
    return novaVenda;
  }

  cancelarVenda(vendaId, motivo = "Cancelamento pelo operador") {
    const venda = this.getVendaById(vendaId);
    if (!venda || venda.status === 'CANCELADA') return false;

    venda.status = 'CANCELADA';
    venda.canceladoEm = new Date().toISOString();
    venda.motivoCancelamento = motivo;

    // Devolve produtos ao estoque
    venda.itens.forEach(item => {
      const prod = this.getProdutoById(item.id);
      if (prod) {
        prod.estoque = (prod.estoque || 0) + item.qtd;
      }
    });

    // Abate do cliente
    if (venda.clienteId) {
      const cliente = this.getClienteById(venda.clienteId);
      if (cliente) {
        cliente.totalGasto = Math.max(0, (cliente.totalGasto || 0) - venda.total);
        cliente.compras = Math.max(0, (cliente.compras || 0) - 1);
      }
    }

    this.save();
    return true;
  }

  // --- CONFIGURAÇÃO ---
  getConfig() {
    return this.data.config || INITIAL_DATA.config;
  }

  salvarConfig(novasConfigs) {
    this.data.config = { ...this.getConfig(), ...novasConfigs };
    this.save();
    return this.data.config;
  }

  // --- BACKUP & RESTAURAÇÃO ---
  exportarJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.data, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `backup_lojistapro_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  restaurarDados(dadosJSON) {
    if (!dadosJSON || !dadosJSON.produtos || !Array.isArray(dadosJSON.produtos)) {
      throw new Error("Arquivo de backup inválido.");
    }
    this.data = dadosJSON;
    this.save();
  }

  resetarDemo() {
    this.data = JSON.parse(JSON.stringify(INITIAL_DATA));
    this.save();
  }
}

// Instância global de dados
window.db = new DBManager();
