/**
 * app.js - Orquestrador Principal do LojistaPro
 */

const App = {
  abaAtiva: 'dashboard',

  init() {
    this.atualizarTituloLoja();
    this.mudarAba('dashboard');

    // Inicializa os módulos
    PDV.init();
    Produtos.init();
    Clientes.init();
    Vendas.init();
    Configuracoes.init();
    Dashboard.init();

    this.verificarModuloCSharp();
    this.bindGlobalEvents();
  },

  async verificarModuloCSharp() {
    const badge = document.getElementById('badge-csharp-status');
    const badgeBackend = document.getElementById('badge-backend-status');
    if (!window.location.protocol.startsWith('http')) {
      if (badge) badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-slate-300"></span> Offline`;
      if (badgeBackend) badgeBackend.innerText = 'Local (Arquivo)';
      return;
    }

    try {
      const resStatus = await fetch('/api/status');
      if (resStatus.ok && badgeBackend) {
        const statusData = await resStatus.json();
        badgeBackend.className = 'text-blue-600 font-bold text-[11px]';
        badgeBackend.innerText = statusData.backend || 'Online';
      }
    } catch (_) {
      if (badgeBackend) badgeBackend.innerText = 'Offline';
    }

    if (!badge) return;
    try {
      const res = await fetch('/api/csharp/status');
      if (res.ok) {
        const data = await res.json();
        if (data && data.ativo) {
          badge.className = 'text-emerald-600 flex items-center gap-1 text-[11px]';
          badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-500"></span> Ativo`;
          return;
        }
      }
      throw new Error('Inativo');
    } catch (e) {
      badge.className = 'text-amber-600 flex items-center gap-1 text-[11px]';
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500"></span> Inativo`;
    }
  },

  bindGlobalEvents() {
    // Links de navegação
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = link.dataset.tab;
        if (tab) this.mudarAba(tab);
      });
    });
  },

  mudarAba(nomeAba) {
    this.abaAtiva = nomeAba;

    // Atualiza links visuais
    document.querySelectorAll('.nav-link').forEach(link => {
      if (link.dataset.tab === nomeAba) {
        link.className = 'nav-link flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition bg-blue-600 text-white shadow-sm';
      } else {
        link.className = 'nav-link flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-medium text-sm transition text-slate-600 hover:bg-slate-100 hover:text-slate-900';
      }
    });

    // Alterna visibilidade dos painéis
    document.querySelectorAll('.tab-content').forEach(tab => {
      tab.style.display = 'none';
    });

    const abaSelecionada = document.getElementById(`tab-${nomeAba}`);
    if (abaSelecionada) {
      abaSelecionada.style.display = 'block';
      abaSelecionada.classList.add('fade-in');
    }

    // Refresh específico ao abrir abas
    if (nomeAba === 'dashboard') {
      Dashboard.render();
    } else if (nomeAba === 'pdv') {
      PDV.renderProdutosGrade();
      PDV.renderCarrinho();
      setTimeout(() => document.getElementById('pdv-busca')?.focus(), 150);
    } else if (nomeAba === 'produtos') {
      Produtos.renderLista();
    } else if (nomeAba === 'clientes') {
      Clientes.renderLista();
    } else if (nomeAba === 'vendas') {
      Vendas.renderLista();
    }
  },

  atualizarTituloLoja() {
    const config = window.db.getConfig();
    const el = document.getElementById('header-nome-loja');
    if (el) el.innerText = config.nomeLoja;
    document.title = `${config.nomeLoja} | LojistaPro`;
  },

  // Gerenciador de Modais
  abrirModal(idModal) {
    const modal = document.getElementById(idModal);
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  },

  fecharModal(idModal) {
    const modal = document.getElementById(idModal);
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  },

  fecharTodosModais() {
    document.querySelectorAll('.modal-container').forEach(modal => {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    });
  },

  // Toast Notifications
  mostrarToast(mensagem, tipo = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const cores = {
      success: 'bg-emerald-600',
      error: 'bg-red-600',
      warning: 'bg-amber-600',
      info: 'bg-blue-600'
    };

    const icones = {
      success: `<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>`,
      error: `<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>`,
      warning: `<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`,
      info: `<svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
    };

    toast.className = `toast ${cores[tipo] || 'bg-slate-800'}`;
    toast.innerHTML = `
      ${icones[tipo] || ''}
      <span>${mensagem}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  },

  formatarMoeda(valor) {
    const num = parseFloat(valor) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
};

window.app = App;
document.addEventListener('DOMContentLoaded', () => App.init());
