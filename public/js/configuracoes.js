/**
 * configuracoes.js - Dados da Loja, Chave PIX e Backup do Sistema
 */

const Configuracoes = {
  init() {
    this.carregarFormulario();
    this.carregarIntegracaoCSharp();
  },

  async carregarIntegracaoCSharp() {
    const badge = document.getElementById('cfg-csharp-status');
    const select = document.getElementById('cfg-impressora-windows');
    if (!window.location.protocol.startsWith('http')) {
      if (badge) badge.innerText = 'Requer Servidor';
      return;
    }

    try {
      const res = await fetch('/api/csharp/status');
      if (!res.ok) throw new Error('Indisponível');
      const info = await res.json();

      if (badge) {
        badge.innerText = 'Ativo (.NET)';
        badge.className = 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700';
      }

      if (select && Array.isArray(info.impressoras)) {
        const config = window.db.getConfig();
        select.innerHTML = `<option value="">Padrão do Windows</option>` +
          info.impressoras.map(imp => `<option value="${imp}">${imp}</option>`).join('');
        if (config.impressoraPadrao) {
          select.value = config.impressoraPadrao;
        }
      }
    } catch (e) {
      if (badge) {
        badge.innerText = 'Offline';
        badge.className = 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700';
      }
    }
  },

  salvarImpressora() {
    const select = document.getElementById('cfg-impressora-windows');
    if (!select) return;
    window.db.salvarConfig({ impressoraPadrao: select.value });
    window.app.mostrarToast('Impressora padrão atualizada!', 'success');
  },

  async exportarCSVViaCSharp() {
    if (!window.location.protocol.startsWith('http')) {
      window.app.mostrarToast('Inicie o sistema via LojistaPRO.bat ou LojistaPRO.exe para usar o módulo C#.', 'warning');
      return;
    }

    try {
      // Garante que os dados mais recentes estejam salvos no servidor antes do C# ler
      window.db.save();
      const res = await fetch('/api/csharp/exportar-csv', { method: 'POST' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Erro ao gerar relatório via C#');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `relatorio_vendas_csharp_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      window.app.mostrarToast('Relatório CSV gerado pelo módulo C#!', 'success');
    } catch (err) {
      window.app.mostrarToast(err.message, 'error');
    }
  },

  carregarFormulario() {
    const config = window.db.getConfig();
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val || '';
    };

    setVal('cfg-nome-loja', config.nomeLoja);
    setVal('cfg-cnpj', config.cnpj);
    setVal('cfg-telefone', config.telefone);
    setVal('cfg-endereco', config.endereco);
    setVal('cfg-chave-pix', config.chavePix);
    setVal('cfg-mensagem-cupom', config.mensagemCupom);
  },

  salvar(e) {
    e.preventDefault();
    const getVal = (id) => document.getElementById(id)?.value.trim() || '';

    const nomeLoja = getVal('cfg-nome-loja');
    if (!nomeLoja) {
      window.app.mostrarToast('Nome da loja é obrigatório', 'error');
      return;
    }

    window.db.salvarConfig({
      nomeLoja,
      cnpj: getVal('cfg-cnpj'),
      telefone: getVal('cfg-telefone'),
      endereco: getVal('cfg-endereco'),
      chavePix: getVal('cfg-chave-pix'),
      mensagemCupom: getVal('cfg-mensagem-cupom')
    });

    window.app.atualizarTituloLoja();
    window.app.mostrarToast('Configurações salvas com sucesso!', 'success');
  },

  exportarBackup() {
    window.db.exportarJSON();
    window.app.mostrarToast('Backup baixado com sucesso!', 'success');
  },

  restaurarBackup(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const dados = JSON.parse(e.target.result);
        window.db.restaurarDados(dados);
        window.app.mostrarToast('Dados restaurados com sucesso!', 'success');
        setTimeout(() => window.location.reload(), 1000);
      } catch (err) {
        window.app.mostrarToast('Arquivo de backup inválido!', 'error');
      }
    };
    reader.readAsText(file);
  },

  resetarDemo() {
    if (confirm('ATENÇÃO: Deseja restaurar os dados de demonstração originais? Todas as alterações não exportadas serão perdidas.')) {
      window.db.resetarDemo();
      window.app.mostrarToast('Dados restaurados para o padrão de demonstração!', 'info');
      setTimeout(() => window.location.reload(), 1000);
    }
  }
};
