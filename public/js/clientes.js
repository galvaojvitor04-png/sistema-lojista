/**
 * clientes.js - Gestão e CRM de Clientes
 */

const Clientes = {
  filtroAtual: '',
  editandoId: null,

  init() {
    this.renderLista();
    this.bindEvents();
  },

  bindEvents() {
    const inputBusca = document.getElementById('cli-busca');
    if (inputBusca) {
      inputBusca.addEventListener('input', (e) => {
        this.filtroAtual = e.target.value;
        this.renderLista();
      });
    }
  },

  renderLista() {
    const tbody = document.getElementById('clientes-tabela-corpo');
    if (!tbody) return;

    const lista = window.db.getClientes(this.filtroAtual);
    const badgeTotal = document.getElementById('cli-total-badge');
    if (badgeTotal) badgeTotal.innerText = `${lista.length} cliente(s)`;

    if (lista.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="py-12 text-center text-slate-400">
            Nenhum cliente cadastrado ou localizado.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = lista.map(c => {
      const telefoneLimpo = (c.telefone || '').replace(/\D/g, '');
      const whatsAppLink = telefoneLimpo
        ? `https://wa.me/55${telefoneLimpo}?text=Ol%C3%A1%20${encodeURIComponent(c.nome)}%2C%20tudo%20bem%3F%20Falamos%20da%20loja%20${encodeURIComponent(window.db.getConfig().nomeLoja)}!`
        : null;

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-3 px-4">
            <div class="font-bold text-slate-900 text-sm">${c.nome}</div>
            <div class="text-xs text-slate-400 font-mono">${c.cpf || 'Sem CPF'}</div>
          </td>
          <td class="py-3 px-4">
            <div class="text-xs text-slate-800">${c.telefone || '-'}</div>
            <div class="text-xs text-slate-400">${c.email || '-'}</div>
          </td>
          <td class="py-3 px-4 text-xs text-slate-600">${c.cidade || 'Não informada'}</td>
          <td class="py-3 px-4 text-center">
            <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">${c.compras || 0} compras</span>
          </td>
          <td class="py-3 px-4 font-bold text-slate-900 text-sm text-right">
            ${window.app.formatarMoeda(c.totalGasto || 0)}
          </td>
          <td class="py-3 px-4 text-right space-x-1">
            ${whatsAppLink ? `
              <a href="${whatsAppLink}" target="_blank" 
                 class="inline-block p-1.5 rounded hover:bg-emerald-50 text-emerald-600 transition" title="Falar no WhatsApp">
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
              </a>
            ` : ''}
            <button onclick="Clientes.abrirModalEditar('${c.id}')" 
                    class="p-1.5 rounded hover:bg-blue-50 text-blue-600 transition" title="Editar">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
            </button>
            <button onclick="Clientes.excluir('${c.id}')" 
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
    document.getElementById('modal-cliente-titulo').innerText = 'Novo Cliente';
    document.getElementById('form-cliente').reset();
    window.app.abrirModal('modal-cliente');
  },

  abrirModalEditar(id) {
    const c = window.db.getClienteById(id);
    if (!c) return;

    this.editandoId = id;
    document.getElementById('modal-cliente-titulo').innerText = 'Editar Cliente';
    document.getElementById('form-cli-nome').value = c.nome || '';
    document.getElementById('form-cli-cpf').value = c.cpf || '';
    document.getElementById('form-cli-telefone').value = c.telefone || '';
    document.getElementById('form-cli-email').value = c.email || '';
    document.getElementById('form-cli-cidade').value = c.cidade || '';
    window.app.abrirModal('modal-cliente');
  },

  salvarFormulario(e) {
    e.preventDefault();
    const nome = document.getElementById('form-cli-nome').value.trim();
    const cpf = document.getElementById('form-cli-cpf').value.trim();
    const telefone = document.getElementById('form-cli-telefone').value.trim();
    const email = document.getElementById('form-cli-email').value.trim();
    const cidade = document.getElementById('form-cli-cidade').value.trim();

    if (!nome) {
      window.app.mostrarToast('O nome do cliente é obrigatório', 'error');
      return;
    }

    window.db.salvarCliente({
      id: this.editandoId,
      nome,
      cpf,
      telefone,
      email,
      cidade
    });

    window.app.fecharModal('modal-cliente');
    window.app.mostrarToast(this.editandoId ? 'Cliente atualizado com sucesso!' : 'Cliente cadastrado com sucesso!', 'success');
    this.renderLista();
    PDV.carregarSelectClientes();
  },

  excluir(id) {
    const c = window.db.getClienteById(id);
    if (!c) return;
    if (confirm(`Deseja remover o cliente "${c.nome}"?`)) {
      window.db.removerCliente(id);
      window.app.mostrarToast('Cliente removido', 'info');
      this.renderLista();
      PDV.carregarSelectClientes();
    }
  }
};
